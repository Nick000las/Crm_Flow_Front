/**
 * @file Testa o cliente HTTP do catálogo estruturado: rotas, métodos, filtros na URL, `versao` no
 * PUT e id codificado.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  arquivarItemDoCatalogo,
  criarItemDoCatalogo,
  editarItemDoCatalogo,
  exportarCatalogo,
  importarCatalogo,
  listarItensDoCatalogo,
  obterItemDoCatalogo,
  previaDaImportacaoDoCatalogo,
} from './catalogo.api.js';

describe('api do catálogo estruturado', () => {
  it('usa a rota e o método de cada operação', async () => {
    const chamadas = [];
    const registrar = (metodo) => async (caminho, corpo) => chamadas.push([metodo, caminho, corpo]);
    const authApi = {
      get: async (caminho) => chamadas.push(['GET', caminho]),
      post: registrar('POST'),
      put: registrar('PUT'),
    };

    await listarItensDoCatalogo(authApi);

    await listarItensDoCatalogo(authApi, {
      estado: 'todos',
      busca: 'corte x',
      tipo: '',
      limite: 500,
    });

    await obterItemDoCatalogo(authApi, 'a/b');
    await criarItemDoCatalogo(authApi, { nome: 'A' });
    await editarItemDoCatalogo(authApi, 'i1', { nome: 'A' }, 3);
    await arquivarItemDoCatalogo(authApi, 'i1', true);
    await arquivarItemDoCatalogo(authApi, 'i1', false);
    await previaDaImportacaoDoCatalogo(authApi, 'nome\nA');
    await importarCatalogo(authApi, 'nome\nA');
    await exportarCatalogo(authApi);

    assert.deepEqual(chamadas, [
      ['GET', '/crm/catalogo/itens'],
      ['GET', '/crm/catalogo/itens?estado=todos&busca=corte+x&limite=500'],
      ['GET', '/crm/catalogo/itens/a%2Fb'],
      ['POST', '/crm/catalogo/itens', { nome: 'A' }],
      ['PUT', '/crm/catalogo/itens/i1', { nome: 'A', versao: 3 }],
      ['POST', '/crm/catalogo/itens/i1/arquivar', undefined],
      ['POST', '/crm/catalogo/itens/i1/desarquivar', undefined],
      ['POST', '/crm/catalogo/importacao/previa', { texto: 'nome\nA' }],
      ['POST', '/crm/catalogo/importacao', { texto: 'nome\nA' }],
      ['GET', '/crm/catalogo/exportacao'],
    ]);
  });
});
