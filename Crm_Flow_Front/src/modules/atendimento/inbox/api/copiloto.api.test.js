import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { consultarBase, melhorarTexto, resumirConversa, sugerirResposta } from './copiloto.api.js';

function apiFalsa() {
  const chamadas = [];

  return { chamadas, post: (caminho, corpo) => chamadas.push(['POST', caminho, corpo]) };
}

describe('copiloto.api', () => {
  it('sugerir e resumir vão sem corpo; melhorar leva só o texto', () => {
    const api = apiFalsa();
    const base = '/atendimento/conversas/c1/copiloto';

    sugerirResposta(api, 'c1');
    melhorarTexto(api, 'c1', 'ola tudo bem');
    resumirConversa(api, 'c1');

    assert.deepEqual(api.chamadas, [
      ['POST', `${base}/sugestao`, {}],
      ['POST', `${base}/melhorar`, { texto: 'ola tudo bem' }],
      ['POST', `${base}/resumo`, {}],
    ]);
  });

  it('a consulta à base leva só a pergunta', () => {
    const api = apiFalsa();

    consultarBase(api, 'c1', 'qual a garantia?');

    assert.deepEqual(api.chamadas, [
      ['POST', '/atendimento/conversas/c1/copiloto/consulta', { pergunta: 'qual a garantia?' }],
    ]);
  });

  it('codifica o id da conversa', () => {
    const api = apiFalsa();

    resumirConversa(api, 'a/b');

    assert.equal(api.chamadas[0][1], '/atendimento/conversas/a%2Fb/copiloto/resumo');
  });
});
