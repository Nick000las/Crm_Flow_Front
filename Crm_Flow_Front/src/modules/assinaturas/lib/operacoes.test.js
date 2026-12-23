import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  adiavelDesde,
  aPagarDe,
  avisoDaOperacao,
  lerAdiamento,
  lerDesconto,
  lerMotivo,
  lerReembolso,
  operacoesDaCobranca,
  previaDoDesconto,
  quitaACobranca,
  saldoAReembolsar,
} from './operacoes.js';

const HOJE = '2027-04-12';
const ABERTA = {
  id: 'b1',
  estado: 'aberta',
  vencimento: '2027-04-01',
  vencimentoOriginal: null,
  adiavelAte: '2027-05-31',
  valorCentavos: 30000,
  descontoCentavos: 0,
  aPagarCentavos: 30000,
  reembolsadoCentavos: 0,
};
const PAGA = {
  ...ABERTA,
  estado: 'paga',
  adiavelAte: null,
  descontoCentavos: 5000,
  aPagarCentavos: 25000,
  pagamento: { pagoEm: '2027-04-05', forma: 'pix' },
};
const motivo = ' Combinado ';

test('o que cabe em cada estado', () => {
  assert.deepEqual(operacoesDaCobranca(ABERTA, HOJE), ['desconto', 'adiamento']);

  assert.deepEqual(operacoesDaCobranca({ ...ABERTA, descontoCentavos: 1 }, HOJE), [
    'desconto',
    'desfazerDesconto',
    'adiamento',
  ]);

  assert.deepEqual(operacoesDaCobranca({ ...ABERTA, adiavelAte: HOJE }, HOJE).at(-1), 'adiamento');

  assert.deepEqual(operacoesDaCobranca({ ...ABERTA, adiavelAte: '2027-04-11' }, HOJE), [
    'desconto',
  ]);

  assert.deepEqual(operacoesDaCobranca(PAGA, HOJE), ['reembolso', 'desfazerPagamento']);
  assert.deepEqual(operacoesDaCobranca({ ...PAGA, reembolsadoCentavos: 1 }, HOJE), ['reembolso']);
  assert.deepEqual(operacoesDaCobranca({ ...PAGA, reembolsadoCentavos: 25000 }, HOJE), []);
  assert.deepEqual(operacoesDaCobranca({ ...PAGA, estado: 'quitada' }, HOJE), []);
});

test('o que se deve é com o desconto; a prévia não traz o campo', () => {
  assert.equal(aPagarDe(PAGA), 25000);
  assert.equal(aPagarDe({ valorCentavos: 100 }), 100);
  assert.equal(saldoAReembolsar({ ...PAGA, reembolsadoCentavos: 5000 }), 20000);
});

test('motivo: de 3 a 500, sem as pontas', () => {
  assert.deepEqual(lerMotivo({ motivo }), { corpo: { motivo: 'Combinado' } });
  assert.ok(lerMotivo({ motivo: ' ab ' }).erros.motivo);
  assert.ok(lerMotivo({ motivo: 'a'.repeat(501) }).erros.motivo);
});

test('reembolso: até o saldo, do dia do pagamento até hoje, com a chave recebida', () => {
  const contexto = { cobranca: PAGA, chave: 'uuid-1', hoje: HOJE };
  const valores = { valorCentavos: '250,00', devolvidoEm: HOJE, forma: 'pix', motivo };
  const errosDe = (parcial) =>
    Object.keys(lerReembolso({ ...valores, ...parcial }, contexto).erros);

  assert.deepEqual(lerReembolso(valores, contexto), {
    corpo: {
      chave: 'uuid-1',
      valorCentavos: 25000,
      devolvidoEm: HOJE,
      forma: 'pix',
      motivo: 'Combinado',
    },
  });

  assert.deepEqual(errosDe({ valorCentavos: '250,01' }), ['valorCentavos']);
  assert.deepEqual(errosDe({ valorCentavos: '0' }), ['valorCentavos']);
  assert.deepEqual(errosDe({ devolvidoEm: '2027-04-04' }), ['devolvidoEm']);
  assert.deepEqual(errosDe({ devolvidoEm: '2027-04-13' }), ['devolvidoEm']);

  assert.deepEqual(errosDe({ devolvidoEm: '', forma: '', motivo: '' }), [
    'devolvidoEm',
    'forma',
    'motivo',
  ]);
});

test('desconto: só o campo do tipo, sobre o valor original', () => {
  const percentual = { tipo: 'percentual', percentual: '12,5', valorCentavos: '9', motivo };
  const fixo = { ...percentual, tipo: 'fixo', valorCentavos: '300,00' };

  assert.deepEqual(lerDesconto(percentual, ABERTA).corpo, {
    tipo: 'percentual',
    percentual: 12.5,
    motivo: 'Combinado',
  });

  assert.deepEqual(lerDesconto(fixo, ABERTA).corpo, {
    tipo: 'fixo',
    valorCentavos: 30000,
    motivo: 'Combinado',
  });

  assert.deepEqual(previaDoDesconto(percentual, PAGA), {
    descontoCentavos: 3750,
    aPagarCentavos: 26250,
  });

  assert.equal(previaDoDesconto({ ...percentual, percentual: '' }, ABERTA), null);
  assert.ok(lerDesconto({ ...fixo, valorCentavos: '300,01' }, ABERTA).erros.valorCentavos);
  assert.ok(lerDesconto({ ...percentual, percentual: '101' }, ABERTA).erros.percentual);
  assert.ok(lerDesconto({ ...percentual, percentual: '0,01' }, { valorCentavos: 100 }).erros);
});

test('desconto: arredonda ao centavo, e o meio sobe, como no back', () => {
  const de = (percentual, valorCentavos) =>
    previaDoDesconto({ tipo: 'percentual', percentual }, { valorCentavos }).descontoCentavos;

  assert.equal(de('50', 101), 51);
  assert.equal(de('33,33', 1000), 333);
  assert.equal(de('100', 99999), 99999);
});

test('desconto de 100% quita, em qualquer tipo', () => {
  assert.equal(quitaACobranca({ tipo: 'percentual', percentual: 100 }, ABERTA), true);
  assert.equal(quitaACobranca({ tipo: 'fixo', valorCentavos: 30000 }, ABERTA), true);
  assert.equal(quitaACobranca({ tipo: 'fixo', valorCentavos: 29999 }, ABERTA), false);
});

test('adiar: de hoje, depois do original, até o limite e diferente da atual', () => {
  const ler = (vencimento, cobranca = ABERTA) =>
    lerAdiamento({ vencimento, motivo }, { cobranca, hoje: HOJE });
  const adiada = { ...ABERTA, vencimento: '2027-04-20', vencimentoOriginal: '2027-04-01' };
  const futura = { ...ABERTA, vencimento: '2027-04-30' };

  assert.deepEqual(ler(HOJE).corpo, { vencimento: HOJE, motivo: 'Combinado' });
  assert.ok(ler('2027-05-31').corpo);
  assert.ok(ler('2027-06-01').erros.vencimento);
  assert.ok(ler('2027-04-11').erros.vencimento);
  assert.ok(ler('').erros.vencimento);
  // Dá para corrigir para antes da atual, mas não para a mesma.
  assert.ok(ler('2027-04-15', adiada).corpo);
  assert.ok(ler('2027-04-20', adiada).erros.vencimento);
  assert.equal(adiavelDesde(futura, HOJE), '2027-05-01');
  assert.ok(ler('2027-04-30', futura).erros.vencimento);
});

test('aviso: só adiar e quitar prometem a volta da empresa', () => {
  const suspensa = { situacao: 'suspensa', suspensaPor: 'regua', inadimplenteDesde: null };
  const aviso = (operacao, corpo) =>
    avisoDaOperacao({ operacao, corpo }, ABERTA, suspensa).replaceAll('\u00a0', ' ');

  assert.match(aviso('adiamento', { vencimento: '2027-04-20' }), /20\/04\/2027\. .*reativada/);
  assert.match(aviso('desconto', { tipo: 'percentual', percentual: 100 }), /quitada.*reativada/);
  assert.equal(aviso('desconto', { tipo: 'fixo', valorCentavos: 1 }), 'Desconto dado.');
  assert.equal(aviso('desfazerDesconto', {}), 'Desconto desfeito.');
  assert.equal(aviso('reembolso', { valorCentavos: 5000 }), 'Reembolso de R$ 50,00 registrado.');
  assert.match(aviso('desfazerPagamento', {}), /voltou a ficar em aberto/);
});

test('pelo Asaas: não se desfaz, soma o que veio a mais e desconta o que está sendo devolvido', () => {
  const cobranca = {
    ...PAGA,
    acrescimoCentavos: 700,
    asaas: { estado: 'paga', reembolsoPedidoCentavos: 5000 },
  };
  const valores = { valorCentavos: '207,00', devolvidoEm: '', forma: '', motivo };

  assert.deepEqual(operacoesDaCobranca(cobranca, HOJE), ['reembolso']);
  assert.equal(saldoAReembolsar(cobranca), 20700);

  assert.deepEqual(lerReembolso(valores, { cobranca, chave: 'k', hoje: HOJE }), {
    corpo: {
      chave: 'k',
      valorCentavos: 20700,
      devolvidoEm: HOJE,
      forma: 'pix',
      motivo: 'Combinado',
    },
  });

  // Só um registro no boleto: a data e a forma voltam a ser pedidas.
  const boleto = { ...cobranca, pagamento: { ...PAGA.pagamento, forma: 'boleto' } };

  assert.deepEqual(
    Object.keys(lerReembolso(valores, { cobranca: boleto, chave: 'k', hoje: HOJE }).erros),
    ['devolvidoEm', 'forma'],
  );

  const pedido = { operacao: 'reembolso', corpo: { valorCentavos: 100 } };

  assert.match(avisoDaOperacao(pedido, cobranca, {}), /aceito pelo Asaas/);
  assert.match(avisoDaOperacao(pedido, boleto, {}), /registrado/);
});
