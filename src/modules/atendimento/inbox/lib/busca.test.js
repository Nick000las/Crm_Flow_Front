/**
 * @file Testes da busca nas conversas (S2-G04): termo, parâmetros e trecho destacado.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BUSCA_DA_LISTA } from '../constants.js';
import { acertoDaConversa, buscaDaUrl, parametrosDaBusca, termoDaBusca } from './busca.js';

describe('buscaDaUrl e termoDaBusca', () => {
  it('apara e limita ao máximo do back', () => {
    assert.equal(buscaDaUrl('  maria  '), 'maria');
    assert.equal(buscaDaUrl(null), '');
    assert.equal(buscaDaUrl('x'.repeat(BUSCA_DA_LISTA.MAXIMO + 10)).length, BUSCA_DA_LISTA.MAXIMO);
  });

  it('abaixo do mínimo não consulta', () => {
    assert.equal(termoDaBusca('a'), null);
    assert.equal(termoDaBusca('  a '), null);
    assert.equal(termoDaBusca(''), null);
    assert.equal(termoDaBusca(' ab '), 'ab');
  });
});

describe('parametrosDaBusca', () => {
  it('só leva a busca quando há termo', () => {
    assert.deepEqual(parametrosDaBusca(null), {});
    assert.deepEqual(parametrosDaBusca('maria'), { busca: 'maria' });
  });
});

describe('acertoDaConversa', () => {
  it('sem busca na conversa: nulo', () => {
    assert.equal(acertoDaConversa({}), null);
    assert.equal(acertoDaConversa(null), null);
    assert.equal(acertoDaConversa({ busca: { origem: 'mensagem', segmentos: [] } }), null);
  });

  it('mantém só segmentos de texto e força o destaque a booleano', () => {
    const acerto = acertoDaConversa({
      busca: {
        origem: 'mensagem',
        segmentos: [
          { texto: 'Qual o ', destaque: false },
          { texto: '<b>preço</b>', destaque: 'sim' },
          { texto: 5, destaque: true },
          null,
        ],
      },
    });

    assert.deepEqual(acerto, {
      origem: 'mensagem',
      segmentos: [
        { texto: 'Qual o ', destaque: false },
        { texto: '<b>preço</b>', destaque: false },
      ],
    });
  });
});
