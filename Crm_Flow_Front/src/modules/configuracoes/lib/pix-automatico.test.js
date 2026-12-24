import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  descreverPixAutomatico,
  horaDe,
  intervaloDaConsulta,
  podeAtivarPixAutomatico,
  podeVerPixAutomatico,
} from './pix-automatico.js';

const cobranca = { valorCentavos: 30000, vencimento: '2027-04-10' };
const expiraEm = '2027-04-10T15:00:00.000Z';
const de = (situacao, dados) => descreverPixAutomatico({ situacao, ...dados });

test('só o DONO vê, e o suporte não ativa', () => {
  const suporte = { role: 'DONO', impersonacao: { id: 'i1' } };

  assert.equal(podeVerPixAutomatico({ role: 'OPERADOR' }), false);
  assert.equal(podeVerPixAutomatico(null), false);
  assert.equal(podeVerPixAutomatico(suporte), true);
  assert.equal(podeAtivarPixAutomatico(suporte), false);
  assert.equal(podeAtivarPixAutomatico({ role: 'DONO' }), true);
});

test('só pergunta de novo com o QR Code na tela', () => {
  assert.equal(intervaloDaConsulta({ situacao: 'aguardando_pagamento' }), 5000);

  for (const situacao of ['disponivel', 'indisponivel', 'aguardando_banco', 'ativo']) {
    assert.equal(intervaloDaConsulta({ situacao }), false);
  }

  assert.equal(intervaloDaConsulta(undefined), false);
});

test('esconde o que não é oferecido e o que não conhece', () => {
  assert.equal(descreverPixAutomatico(undefined), null);
  assert.equal(de('nao_oferecido'), null);
  assert.equal(de('constructor'), null);
});

test('avisa que o QR Code já paga a mensalidade, antes e depois de gerar', () => {
  const paga = /paga a mensalidade de R\$\s300,00, com vencimento em 10\/04\/2027/;
  const pagando = de('aguardando_pagamento', { cobranca, qrCode: { expiraEm } }).texto;

  assert.match(de('disponivel', { cobranca, encerradaPor: null }).texto, paga);
  assert.match(pagando, paga);
  assert.ok(pagando.endsWith(`Vale até ${horaDe(expiraEm)}.`));
});

test('ativo: com e sem próximo débito', () => {
  const proxima = { valorCentavos: 30000, vencimento: '2027-05-10' };

  assert.match(de('ativo', { proxima }).titulo, /^Ativo\. Próximo débito: R\$\s300,00 em 10\/05/);
  assert.equal(de('ativo', { proxima: null }).titulo, 'Ativo. Nenhum débito previsto.');
  assert.match(de('ativo', { proxima }).texto, /aplicativo do seu banco/);
});

test('diz por que a anterior não vale mais', () => {
  const anterior = (encerradaPor) => de('indisponivel', { encerradaPor }).anterior;

  assert.match(anterior('cliente'), /cancelada no aplicativo/);
  assert.match(anterior('banco'), /não confirmou, ou o QR Code venceu/);
  assert.match(anterior('matiz'), /pela Matiz/);
  assert.equal(anterior(null), null);
});
