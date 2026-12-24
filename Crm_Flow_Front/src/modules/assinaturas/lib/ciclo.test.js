import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  acoesDaAssinatura,
  descreverEvento,
  estadoDaCobranca,
  lerFiltroDeAssinaturas,
  somarDias,
  textoDoAjuste,
  textoDoMomento,
  textoDoPeriodo,
} from './ciclo.js';

/** O espaço do `Intl` em moeda é o que não quebra. */
const comEspaco = (texto) => texto.replaceAll('\u00a0', ' ');

test('período: o fim da API é o primeiro dia do próximo', () => {
  assert.equal(textoDoPeriodo('2027-04-10', '2027-05-10'), 'De 10/04/2027 a 09/05/2027');
  assert.equal(textoDoPeriodo('2027-04-10', '2027-04-11'), '10/04/2027');
  // Encerramento no mesmo dia em que o período começou.
  assert.equal(textoDoPeriodo('2027-04-10', '2027-04-10'), '10/04/2027');
  assert.equal(somarDias('2028-02-28', 1), '2028-02-29');
  assert.equal(somarDias('2027-01-01', -1), '2026-12-31');
});

test('próximo passo de cada situação', () => {
  const periodo = { inicio: '2027-04-10', renovaEm: '2027-05-10' };

  for (const [assinatura, texto] of [
    [{ situacao: 'trial', trialAte: '2027-04-20' }, 'Teste até 20/04/2027'],
    [{ situacao: 'ativa', periodo }, 'Renova em 10/05/2027'],
    [{ situacao: 'ativa', periodo, pausa: { em: '2027-05-10' } }, 'Pausa em 10/05/2027'],
    [{ situacao: 'pausada', pausa: { em: null, voltaEm: null } }, 'Sem data de volta'],
    [{ situacao: 'pausada', pausa: { voltaEm: '2027-08-01' } }, 'Volta em 01/08/2027'],
    [
      { situacao: 'cancelamento_agendado', periodo, cancelamento: { em: '2027-05-10' } },
      'Cancela em 10/05/2027',
    ],
    [{ situacao: 'inadimplente', periodo }, 'Renova em 10/05/2027'],
    [{ situacao: 'inadimplente', pausa: { em: null, voltaEm: null } }, 'Sem data de volta'],
    [
      { situacao: 'suspensa', periodo, cancelamento: { em: '2027-05-10' } },
      'Cancela em 10/05/2027',
    ],
    [{ situacao: 'suspensa', periodo }, 'Cobrança parada'],
    [{ situacao: 'cancelada', canceladaEm: '2027-04-12' }, 'Cancelada em 12/04/2027'],
  ]) {
    assert.equal(textoDoMomento(assinatura), texto);
  }
});

const DESFAZER = ['desfazer', 'desfazerPausa', 'operarCobranca'];

test('ações: o que cada situação permite, e nada sem permissão', () => {
  const permitidas = (assinatura, pode = true) =>
    Object.entries(acoesDaAssinatura(assinatura, pode))
      .filter(([, sim]) => sim)
      .map(([acao]) => acao);

  assert.deepEqual(permitidas({ situacao: 'ativa', cupom: { id: 'k' } }), [
    'trocar',
    'cupom',
    'tirarCupom',
    'pausar',
    'cancelar',
    ...DESFAZER,
  ]);

  assert.deepEqual(permitidas({ situacao: 'ativa', troca: {}, pausa: {} }), [
    'cupom',
    'cancelar',
    ...DESFAZER,
  ]);

  const cancelamento = { em: '2027-05-10' };

  assert.deepEqual(permitidas({ situacao: 'trial' }), ['trocar', 'cupom', 'cancelar', ...DESFAZER]);

  assert.deepEqual(permitidas({ situacao: 'cancelamento_agendado', cancelamento }), [
    'cancelar',
    ...DESFAZER,
  ]);

  assert.deepEqual(permitidas({ situacao: 'inadimplente' }), [
    'trocar',
    'cupom',
    'cancelar',
    ...DESFAZER,
  ]);

  // O selo esconde o cancelamento agendado, mas não o botão de desfazer.
  assert.deepEqual(permitidas({ situacao: 'inadimplente', cancelamento }), [
    'cancelar',
    ...DESFAZER,
  ]);

  assert.deepEqual(permitidas({ situacao: 'suspensa', pausa: {} }), [
    'cupom',
    'cancelar',
    'desfazer',
    'operarCobranca',
  ]);

  assert.deepEqual(
    permitidas({ situacao: 'cancelada', cupom: {}, cancelamento, canceladaEm: '2027-05-10' }),
    ['operarCobranca'],
  );

  assert.deepEqual(permitidas({ situacao: 'ativa' }, false), []);
});

test('ajuste: a pagar, crédito ou nada', () => {
  assert.equal(comEspaco(textoDoAjuste(5000)), 'R$ 50,00 a somar na próxima cobrança');

  assert.match(comEspaco(textoDoAjuste(-5000)), /^R\$ 50,00 de crédito/);
  assert.equal(textoDoAjuste(0), null);
});

test('histórico: junta o que cada evento traz; tipo novo aparece como veio', () => {
  const { titulo, detalhe } = descreverEvento({
    tipo: 'troca_feita',
    dados: {
      plano: 'Pro',
      ciclo: 'mensal',
      addons: [{ nome: 'Canal', quantidade: 2 }],
      antes: { plano: 'Básico' },
      rateioCentavos: -100,
    },
  });

  assert.equal(titulo, 'Troca feita');

  assert.equal(
    comEspaco(detalhe),
    'De Básico para Pro · mensal · Add-ons: Canal (2) · Crédito de R$ 1,00',
  );

  assert.deepEqual(descreverEvento({ tipo: 'cancelada', dados: { motivo: 'Fechou' } }), {
    titulo: 'Cancelada',
    detalhe: 'Motivo: Fechou',
  });

  assert.deepEqual(
    descreverEvento({ tipo: 'aviso_enviado', dados: { atraso: 3, destinatarios: 1 } }),
    { titulo: 'Aviso de cobrança enviado', detalhe: '3 dias de atraso · 1 destinatário' },
  );

  assert.equal(
    descreverEvento({ tipo: 'aviso_enviado', dados: { atraso: 0, destinatarios: 2 } }).detalhe,
    'No dia do vencimento · 2 destinatários',
  );

  for (const tipo of [
    'paga',
    'inadimplente',
    'suspensa',
    'regularizada',
    'reativada',
    'pagamento_desfeito',
    'reembolsada',
    'desconto_dado',
    'desconto_desfeito',
    'vencimento_adiado',
  ]) {
    assert.notEqual(descreverEvento({ tipo }).titulo, tipo);
  }

  assert.deepEqual(descreverEvento({ tipo: 'outro' }), { titulo: 'outro', detalhe: '' });
});

test('evento das operações na cobrança (M9.6): valores, dias e motivo', () => {
  const detalhe = (tipo, dados) =>
    comEspaco(
      descreverEvento({ tipo, dados: { motivo: 'Erro', cobrancaId: 'b1', ...dados } }).detalhe,
    );
  const forma = 'pix';

  assert.equal(
    detalhe('paga', { valorCentavos: 100, vencimento: '2027-04-01', pagoEm: '2027-04-02', forma }),
    'R$ 1,00 · Vencimento 01/04/2027 · Pago em 02/04/2027 · Pix · Motivo: Erro',
  );

  assert.equal(
    detalhe('pagamento_desfeito', { valorCentavos: 100, pagoEm: '2027-04-02', forma }),
    'R$ 1,00 · Pago em 02/04/2027 · Pix · Motivo: Erro',
  );

  assert.equal(
    detalhe('reembolsada', { valorCentavos: 100, devolvidoEm: '2027-04-03', forma }),
    'R$ 1,00 · Devolvido em 03/04/2027 · Pix · Motivo: Erro',
  );

  assert.equal(
    detalhe('desconto_dado', { descontoCentavos: 500, antesCentavos: 200, percentual: 12.5 }),
    'R$ 5,00 (12,5%), no lugar de R$ 2,00 · Motivo: Erro',
  );

  assert.equal(
    detalhe('desconto_dado', { descontoCentavos: 500, antesCentavos: 0 }),
    'R$ 5,00 · Motivo: Erro',
  );

  assert.equal(detalhe('desconto_desfeito', { descontoCentavos: 500 }), 'R$ 5,00 · Motivo: Erro');

  assert.equal(
    detalhe('vencimento_adiado', { de: '2027-04-01', para: '2027-04-20' }),
    'De 01/04/2027 para 20/04/2027 · Motivo: Erro',
  );

  assert.equal(
    detalhe('cancelamento_agendado', { em: null }),
    'Vale no fim do teste · Motivo: Erro',
  );

  assert.match(detalhe('pausada', { voltaEm: null }), /^Sem data de volta/);
});

test('cobrança: quitada com desconto não é "sem valor a cobrar"', () => {
  assert.equal(
    estadoDaCobranca({ estado: 'quitada', descontoCentavos: 0 }).rotulo,
    'Sem valor a cobrar',
  );

  assert.equal(
    estadoDaCobranca({ estado: 'quitada', descontoCentavos: 1 }).rotulo,
    'Quitada com desconto',
  );

  assert.equal(estadoDaCobranca({ estado: 'nova' }).rotulo, 'nova');
});

test('filtro da URL: situação desconhecida cai fora', () => {
  assert.deepEqual(
    lerFiltroDeAssinaturas(new URLSearchParams('busca=ana&situacao=x&planoId=p1&pagina=2')),
    { busca: 'ana', situacao: '', planoId: 'p1', pagina: 2, tamanho: 25 },
  );

  assert.equal(
    lerFiltroDeAssinaturas(new URLSearchParams('situacao=cancelamento_agendado')).situacao,
    'cancelamento_agendado',
  );
});

test('histórico do Asaas: cartão recusado, contestação e sobra devolvida', () => {
  const de = (tipo, dados) => {
    const { titulo, detalhe } = descreverEvento({ tipo, dados });

    return [titulo, comEspaco(detalhe)];
  };

  assert.deepEqual(de('cartao_recusado', { cobrancaId: 'b1', tentativa: 2, final: '8829' }), [
    'Cartão recusado',
    'Cartão final 8829 · Tentativa 2',
  ]);

  assert.deepEqual(de('contestada', { cobrancaId: null, valorCentavos: 30000 }), [
    'O cliente contestou a compra no cartão',
    'R$ 300,00',
  ]);

  assert.deepEqual(de('sobra_devolvida', {}), ['Pagamento sem cobrança devolvido', '']);

  assert.deepEqual(de('pix_automatico_ativado', { autorizacaoId: 'x' }), [
    'Pix Automático ativado',
    '',
  ]);

  assert.deepEqual(de('pix_automatico_encerrado', { autorizacaoId: 'x', por: 'cliente' }), [
    'Pix Automático encerrado',
    'Pelo cliente, no banco',
  ]);

  assert.deepEqual(de('debito_falhou', { cobrancaId: null, motivo: 'BALANCE_ERROR' }), [
    'Débito do Pix Automático não realizado',
    'Código do banco: BALANCE_ERROR',
  ]);

  assert.equal(de('debito_falhou', { cobrancaId: 'b1', motivo: null })[1], '');

  assert.deepEqual(de('nota_emitida', { notaId: 'n1', numero: '1021', valorCentavos: 30000 }), [
    'Nota fiscal emitida',
    'Nº 1021 · R$ 300,00',
  ]);

  assert.deepEqual(de('nota_cancelada', { notaId: 'n1', numero: null, valorCentavos: 30000 }), [
    'Nota fiscal cancelada',
    'R$ 300,00',
  ]);
});
