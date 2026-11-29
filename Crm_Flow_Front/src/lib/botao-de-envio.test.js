import assert from 'node:assert/strict';
import { test } from 'node:test';

import { anuncioDoBloqueio, comMensagemDoLimite, estadoDoBotao } from './botao-de-envio.js';

const base = { rotulo: 'Continuar', rotuloEnviando: 'Enviando...' };

test('botão normal: rótulo e habilitado', () => {
  assert.deepEqual(estadoDoBotao({ ...base }), {
    disabled: false,
    loading: false,
    texto: 'Continuar',
    tempo: null,
  });
});

test('botão enviando: desabilitado com o rótulo de envio', () => {
  const estado = estadoDoBotao({ ...base, enviando: true });

  assert.equal(estado.disabled, true);
  assert.equal(estado.loading, true);
  assert.equal(estado.texto, 'Enviando...');
});

test('botão bloqueado com 300 s: Tente de novo em 5:00', () => {
  const estado = estadoDoBotao({ ...base, bloqueado: true, restantes: 300 });

  assert.equal(estado.disabled, true);
  assert.equal(estado.loading, false);
  assert.equal(estado.texto, 'Tente de novo em 5:00');
  assert.equal(estado.tempo, '5:00');
});

test('bloqueado vence enviando', () => {
  const estado = estadoDoBotao({ ...base, enviando: true, bloqueado: true, restantes: 59 });

  assert.equal(estado.texto, 'Tente de novo em 0:59');
  assert.equal(estado.loading, false);
});

test('bloqueado com 0 s: liberado, rótulo normal', () => {
  const estado = estadoDoBotao({ ...base, bloqueado: true, restantes: 0 });

  assert.equal(estado.disabled, false);
  assert.equal(estado.texto, 'Continuar');
  assert.equal(estado.tempo, null);
});

test('anúncio: ao bloquear diz a espera uma vez', () => {
  assert.equal(
    anuncioDoBloqueio({ antes: false, agora: true, restantes: 300 }),
    'Você poderá tentar de novo em 5 minutos.',
  );

  assert.equal(
    anuncioDoBloqueio({ antes: false, agora: true, restantes: 90 }),
    'Você poderá tentar de novo em 1 minuto e 30 segundos.',
  );
});

test('anúncio: sem mudança (a cada segundo) não anuncia', () => {
  assert.equal(anuncioDoBloqueio({ antes: true, agora: true, restantes: 299 }), null);
  assert.equal(anuncioDoBloqueio({ antes: false, agora: false, restantes: 0 }), null);
});

test('anúncio: ao liberar', () => {
  assert.equal(
    anuncioDoBloqueio({ antes: true, agora: false, restantes: 0 }),
    'Você já pode tentar de novo.',
  );
});

test('mensagem do 429: usa a da API; vazia cai no padrão', () => {
  assert.equal(
    comMensagemDoLimite({ message: 'Muitas tentativas.' }).message,
    'Muitas tentativas.',
  );

  assert.equal(
    comMensagemDoLimite({ message: '  ' }).message,
    'Muitas tentativas. Tente de novo em alguns minutos.',
  );

  assert.equal(
    comMensagemDoLimite({}).message,
    'Muitas tentativas. Tente de novo em alguns minutos.',
  );
});
