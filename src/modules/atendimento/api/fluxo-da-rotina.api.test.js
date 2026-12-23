import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  converterRotina,
  descartarRascunhoDaRotina,
  preverFluxo,
  publicarRotina,
  salvarRascunhoDaRotina,
} from './fluxo-da-rotina.api.js';

const chamadas = [];
const authApi = Object.fromEntries(
  ['get', 'post', 'put', 'delete'].map((metodo) => [
    metodo,
    (caminho, corpo) => chamadas.push([metodo, caminho, corpo]),
  ]),
);
const base = '/atendimento/configuracao/rotinas';

describe('API do fluxo da rotina', () => {
  it('usa os caminhos e corpos do contrato', () => {
    preverFluxo(authApi, { nos: [] });
    converterRotina(authApi, 'a/b', 'ia');
    salvarRascunhoDaRotina(authApi, 'r1', { grafo: {}, revisao: 0 });
    descartarRascunhoDaRotina(authApi, 'r1');
    publicarRotina(authApi, 'r1', { revisao: 2, confirmarAvisos: true });

    assert.deepEqual(chamadas, [
      ['post', `${base}/fluxo/previa`, { grafo: { nos: [] } }],
      ['post', `${base}/a%2Fb/converter`, { modo: 'ia' }],
      ['put', `${base}/r1/rascunho`, { grafo: {}, revisao: 0 }],
      ['delete', `${base}/r1/rascunho`, undefined],
      ['post', `${base}/r1/publicar`, { revisao: 2, confirmarAvisos: true }],
    ]);
  });
});
