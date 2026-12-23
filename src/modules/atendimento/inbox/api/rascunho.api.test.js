import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { decidirRascunho, obterRascunho } from './rascunho.api.js';

function apiFalsa() {
  const chamadas = [];

  return {
    chamadas,
    get: (caminho) => chamadas.push(['GET', caminho]),
    post: (caminho, corpo) => chamadas.push(['POST', caminho, corpo]),
  };
}

describe('rascunho.api', () => {
  it('lê o pendente da conversa', () => {
    const api = apiFalsa();

    obterRascunho(api, 'c1');

    assert.deepEqual(api.chamadas, [['GET', '/atendimento/conversas/c1/rascunho']]);
  });

  it('aprovar e assumir vão com corpo vazio; editar leva só o texto', () => {
    const api = apiFalsa();
    const base = '/atendimento/conversas/c1/rascunhos/r1';

    decidirRascunho(api, 'c1', { acao: 'aprovar', rascunhoId: 'r1' });
    decidirRascunho(api, 'c1', { acao: 'assumir', rascunhoId: 'r1' });
    decidirRascunho(api, 'c1', { acao: 'editar', rascunhoId: 'r1', texto: 'Oi' });

    assert.deepEqual(api.chamadas, [
      ['POST', `${base}/aprovar`, {}],
      ['POST', `${base}/assumir`, {}],
      ['POST', `${base}/editar`, { texto: 'Oi' }],
    ]);
  });
});
