import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  acoesDaAssinatura,
  descreverEvento,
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
    [{ situacao: 'cancelada', canceladaEm: '2027-04-12' }, 'Cancelada em 12/04/2027'],
  ]) {
    assert.equal(textoDoMomento(assinatura), texto);
  }
});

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
    'desfazer',
  ]);

  assert.deepEqual(permitidas({ situacao: 'ativa', troca: {}, pausa: {} }), [
    'cupom',
    'cancelar',
    'desfazer',
  ]);

  assert.deepEqual(permitidas({ situacao: 'trial' }), ['trocar', 'cupom', 'cancelar', 'desfazer']);
  assert.deepEqual(permitidas({ situacao: 'cancelamento_agendado' }), ['cancelar', 'desfazer']);
  assert.deepEqual(permitidas({ situacao: 'cancelada', cupom: {} }), []);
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

  assert.deepEqual(descreverEvento({ tipo: 'outro' }), { titulo: 'outro', detalhe: '' });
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
