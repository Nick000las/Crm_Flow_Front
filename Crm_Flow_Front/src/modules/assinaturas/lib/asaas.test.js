import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  avisosNoAsaas,
  corpoDaCobranca,
  dadosDaCobranca,
  descreverForaDaCobranca,
  efeitoDaMudanca,
  linkDaCobranca,
  reembolsaPeloAsaas,
  situacaoDoAsaas,
  textoDoEnvio,
  textosDaDevolucao,
} from './asaas.js';

const cliente = (cobranca) => ({ cobranca });
const LIGADO = cliente({ origem: 'asaas', cartaoAutomatico: true, cartao: null });
const MANUAL = cliente({ origem: 'manual', cartaoAutomatico: false, cartao: null });
const NO_ASAAS = {
  estado: 'aberta',
  link: 'https://asaas.example/i/1',
  falha: null,
  cartaoRecusado: null,
  contestadaEm: null,
  reembolsoPedidoCentavos: 0,
};

test('sem configuração não há Asaas, e o selo é só do sandbox', () => {
  const de = (configurado, ambiente) => situacaoDoAsaas({ asaas: { configurado, ambiente } });

  assert.deepEqual(situacaoDoAsaas(undefined), { configurado: false, deTestes: false });
  assert.deepEqual(situacaoDoAsaas({}), { configurado: false, deTestes: false });
  assert.deepEqual(de(false, null), { configurado: false, deTestes: false });
  assert.deepEqual(de(true, 'sandbox'), { configurado: true, deTestes: true });
  assert.deepEqual(de(true, 'producao'), { configurado: true, deTestes: false });
});

test('o corpo leva sempre os dois campos, e no manual o cartão vai desligado', () => {
  assert.deepEqual(corpoDaCobranca({ origem: 'asaas', cartaoAutomatico: false }), {
    origem: 'asaas',
    cartaoAutomatico: false,
  });

  assert.deepEqual(corpoDaCobranca({ origem: 'manual', cartaoAutomatico: true }), {
    origem: 'manual',
    cartaoAutomatico: false,
  });
});

test('cartão da ficha: origem, cartão automático e cartão guardado', () => {
  assert.deepEqual(dadosDaCobranca(MANUAL), [['Origem', 'Manual']]);
  assert.deepEqual(dadosDaCobranca({}), [['Origem', 'Manual']]);
  assert.match(dadosDaCobranca(LIGADO)[2][1], /^Começa depois do primeiro pagamento/);

  const comCartao = (cartao) => dadosDaCobranca(cliente({ ...LIGADO.cobranca, cartao })).at(-1)[1];

  assert.equal(comCartao({ bandeira: 'VISA', final: '8829' }), 'VISA final 8829');
  assert.equal(comCartao({ bandeira: null, final: '8829' }), 'final 8829');
});

test('diz o que a mudança faz, e nada se nada muda', () => {
  const desligado = { origem: 'asaas', cartaoAutomatico: false };

  assert.match(efeitoDaMudanca(MANUAL, desligado), /recebe por e-mail/);
  assert.match(efeitoDaMudanca(LIGADO, { ...desligado, origem: 'manual' }), /deixam de valer/);
  assert.match(efeitoDaMudanca(LIGADO, desligado), /esquecido/);
  assert.equal(efeitoDaMudanca(LIGADO, { ...desligado, cartaoAutomatico: true }), null);
  assert.equal(efeitoDaMudanca(MANUAL, { origem: 'manual', cartaoAutomatico: true }), null);
});

test('avisos da cobrança: a falha muda de texto conforme o estado', () => {
  const textos = (mudancas) => avisosNoAsaas({ ...NO_ASAAS, ...mudancas }).map((a) => a.texto);

  assert.deepEqual(textos({}), []);
  assert.deepEqual(textos({ estado: 'criando' }), ['Enviando ao Asaas.']);

  assert.deepEqual(textos({ estado: 'criando', falha: 'CNPJ inválido' }), [
    'Não foi enviada ao Asaas: CNPJ inválido',
  ]);

  assert.deepEqual(textos({ falha: 'Data inválida', cartaoRecusado: 'sem limite' }), [
    'O Asaas não aceitou uma mudança: Data inválida',
    'Cartão recusado: sem limite',
  ]);

  assert.deepEqual(textos({ estado: 'paga', contestadaEm: '2027-04-10' }), [
    'Contestada em 10/04/2027. Responda no painel do Asaas.',
  ]);

  assert.match(textos({ reembolsoPedidoCentavos: 5000 })[0], /^Reembolso de R\$\s50,00 em and/);
});

test('o link só vale em aberto; o reembolso na hora, só em Pix e cartão do Asaas', () => {
  assert.equal(linkDaCobranca(NO_ASAAS), NO_ASAAS.link);
  assert.equal(linkDaCobranca({ ...NO_ASAAS, estado: 'paga' }), null);

  for (const [asaas, forma, esperado] of [
    [NO_ASAAS, 'pix', true],
    [NO_ASAAS, 'cartao', true],
    [NO_ASAAS, 'boleto', false],
    [null, 'pix', false],
  ]) {
    assert.equal(reembolsaPeloAsaas({ asaas, pagamento: { forma } }), esperado);
  }

  assert.equal(reembolsaPeloAsaas({ asaas: NO_ASAAS, pagamento: null }), false);
});

test('fora da cobrança: a sobra pede devolução, e a próxima paga antes só avisa', () => {
  const pagamento = {
    valorCentavos: 30000,
    pagoEm: '2027-05-06',
    forma: 'pix',
    vencimento: '2027-05-10',
  };

  assert.match(descreverForaDaCobranca({ ...pagamento, sobra: true }).titulo, /sem haver/);

  assert.equal(
    descreverForaDaCobranca({ ...pagamento, sobra: false }).titulo,
    'A cobrança de 10/05/2027 já foi paga.',
  );

  assert.match(textosDaDevolucao(pagamento).texto, /devolvido ao cliente agora/);
  assert.match(textosDaDevolucao({ ...pagamento, forma: 'boleto' }).texto, /por fora/);
});

test('o texto do envio segue a origem do cliente', () => {
  assert.match(textoDoEnvio(LIGADO), /link do Asaas/);
  assert.match(textoDoEnvio(MANUAL), /registre o pagamento/);
});
