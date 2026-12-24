import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  avisosNoAsaas,
  conferirCobranca,
  corpoDaCobranca,
  dadosDaCobranca,
  descreverForaDaCobranca,
  efeitoDaMudanca,
  linkDaCobranca,
  reembolsaPeloAsaas,
  situacaoDoAsaas,
  textoDoEnvio,
  textosDaDevolucao,
  valoresDaCobranca,
} from './asaas.js';

const cliente = (cobranca) => ({ cobranca });
const LIGADO = cliente({ origem: 'asaas', cartaoAutomatico: true, cartao: null });
const MANUAL = cliente({ origem: 'manual', cartaoAutomatico: false, cartao: null });
const comPix = (autorizacao, oferecido = true) =>
  cliente({
    origem: 'asaas',
    cartaoAutomatico: false,
    cartao: null,
    pixAutomatico: { oferecido, autorizacao },
  });
const ATIVA = { estado: 'ativa', ativadaEm: '2027-04-10T15:02:00.000Z', encerradaPor: null };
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

test('o corpo leva sempre os três campos, e no manual os automáticos vão desligados', () => {
  assert.deepEqual(corpoDaCobranca(valoresDaCobranca(comPix(null))), {
    origem: 'asaas',
    cartaoAutomatico: false,
    pixAutomatico: true,
  });

  assert.deepEqual(
    corpoDaCobranca({ origem: 'manual', cartaoAutomatico: true, pixAutomatico: true }),
    { origem: 'manual', cartaoAutomatico: false, pixAutomatico: false },
  );
});

test('Pix Automático na ficha: a oferta e o estado da autorização', () => {
  const de = (...pix) => Object.fromEntries(dadosDaCobranca(comPix(...pix)))['Pix Automático'];
  const encerrada = (estado, encerradaPor) => ({ estado, ativadaEm: null, encerradaPor });

  assert.equal(de(null, false), 'Desligado');
  assert.equal(de(ATIVA, false), 'Desligado. Cancelando a autorização');
  assert.equal(de(null), 'Oferecido. O cliente ainda não autorizou');
  assert.equal(de(encerrada('criando', null)), 'Esperando o cliente');
  assert.equal(de(encerrada('criada', null)), 'Esperando o cliente');
  assert.equal(de(ATIVA), 'Ativo desde 10/04/2027');
  assert.equal(de(encerrada('recusada', 'banco')), 'O banco não confirmou a autorização');
  assert.equal(de(encerrada('cancelada', 'cliente')), 'Cancelado pelo cliente, no banco');
  assert.equal(de(encerrada('cancelada', null)), 'Cancelado');
  assert.equal(de(encerrada('expirada', 'banco')), 'O prazo venceu sem a autorização');
});

test('desligar o Pix Automático só pede confirmação com a autorização ativa', () => {
  const desligar = { origem: 'asaas', cartaoAutomatico: false, pixAutomatico: false };

  assert.match(conferirCobranca(comPix(ATIVA), desligar).texto, /débitos marcados/);
  assert.ok(conferirCobranca(comPix(ATIVA), { ...desligar, origem: 'manual' }));
  assert.equal(conferirCobranca(comPix(ATIVA), { ...desligar, pixAutomatico: true }), false);
  assert.equal(conferirCobranca(comPix({ ...ATIVA, estado: 'criada' }), desligar), false);
  assert.equal(conferirCobranca(comPix(null), desligar), false);
});

test('cartão da ficha: origem, cartão automático e cartão guardado', () => {
  assert.deepEqual(dadosDaCobranca(MANUAL), [['Origem', 'Manual']]);
  assert.deepEqual(dadosDaCobranca({}), [['Origem', 'Manual']]);
  assert.match(dadosDaCobranca(LIGADO)[2][1], /^Começa depois do primeiro pagamento/);

  const comCartao = (cartao) => dadosDaCobranca(cliente({ ...LIGADO.cobranca, cartao }))[2][1];

  assert.equal(comCartao({ bandeira: 'VISA', final: '8829' }), 'VISA final 8829');
  assert.equal(comCartao({ bandeira: null, final: '8829' }), 'final 8829');
});

test('diz o que a mudança faz, e nada se nada muda', () => {
  const desligado = { origem: 'asaas', cartaoAutomatico: false, pixAutomatico: false };

  assert.match(efeitoDaMudanca(MANUAL, desligado), /recebe por e-mail/);
  assert.match(efeitoDaMudanca(LIGADO, { ...desligado, origem: 'manual' }), /deixam de valer/);
  assert.match(efeitoDaMudanca(LIGADO, desligado), /esquecido/);
  assert.equal(efeitoDaMudanca(LIGADO, { ...desligado, cartaoAutomatico: true }), null);
  assert.equal(efeitoDaMudanca(MANUAL, { origem: 'manual', cartaoAutomatico: true }), null);

  const osDois = efeitoDaMudanca(LIGADO, { ...desligado, pixAutomatico: true });

  assert.match(osDois, /cartão guardado é esquecido.*convidado por e-mail/);
  assert.match(efeitoDaMudanca(comPix(null), desligado), /deixa de ver o Pix Automático/);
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

test('débito do Pix Automático: agendado, nova tentativa, recusado e falhou', () => {
  const de = (debito) =>
    avisosNoAsaas({
      ...NO_ASAAS,
      link: null,
      debito: { em: '2027-05-10', tentativas: 0, motivo: null, ...debito },
    });

  assert.deepEqual(avisosNoAsaas({ ...NO_ASAAS, debito: null }), []);

  assert.deepEqual(de({ estado: 'agendado' }), [
    {
      chave: 'debito',
      texto: 'Débito em 10/05/2027, pelo Pix Automático.',
      detalhe: null,
      grave: false,
    },
  ]);

  assert.equal(
    de({ estado: 'agendado', em: '2027-05-11', tentativas: 1 })[0].texto,
    'Nova tentativa 1 de 3, em 11/05/2027.',
  );

  const [recusado] = de({ estado: 'recusado', motivo: 'BALANCE_ERROR' });

  assert.match(recusado.texto, /^O banco não debitou/);
  assert.equal(recusado.detalhe, 'Código do banco: BALANCE_ERROR');
  assert.equal(recusado.grave, true);
  assert.match(de({ estado: 'falhou' })[0].texto, /^Débito não realizado/);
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
  assert.match(textoDoEnvio(comPix(null)), /link do Asaas/);
  assert.match(textoDoEnvio(comPix(ATIVA)), /debitada sozinha/);
  assert.match(textoDoEnvio(MANUAL), /registre o pagamento/);
});
