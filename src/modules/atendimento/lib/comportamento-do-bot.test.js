/**
 * @file Testa as regras puras do bloco "Durante a conversa": leitura defensiva e corpo do PUT.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { corpoDoComportamento, valorDoComportamento } from './comportamento-do-bot.js';

const GRAVADO = Object.freeze({
  irritacaoVaiParaHumano: false,
  responderCitando: true,
  dividirRespostaLonga: true,
  aindaEstaAi: { ligado: true, minutos: 45, texto: 'Oi?' },
});

test('sem valor ou fora do formato: tudo desligado, minutos padrão', () => {
  const valor = valorDoComportamento({ aindaEstaAi: { minutos: 'x' } });

  assert.equal(valor.irritacaoVaiParaHumano, false);
  assert.deepEqual(valor.aindaEstaAi, { ligado: false, minutos: 30, texto: '' });
  assert.deepEqual(valorDoComportamento(null), valor);
});

test('mudar uma chave preserva o que a tela não mostra, com a versão lida', () => {
  const mudado = { ...valorDoComportamento(GRAVADO), irritacaoVaiParaHumano: true };

  assert.deepEqual(corpoDoComportamento(mudado, 3), {
    valor: { ...GRAVADO, irritacaoVaiParaHumano: true },
    versaoAtual: 3,
  });

  assert.equal('versaoAtual' in corpoDoComportamento(mudado, undefined), false);
});
