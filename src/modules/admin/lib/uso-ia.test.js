import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  avisoDoTeto,
  normalizarUsoIaAdmin,
  situacaoDoTenant,
  tetoParaEnvio,
  valoresDoTeto,
} from './uso-ia.js';
import { TEXTOS_USO_IA_ADMIN as T } from './uso-ia-textos.js';

test('situacaoDoTenant: liberada ou pelo motivo do mês listado', () => {
  const bloqueada = (motivo) => situacaoDoTenant({ permitido: false, motivo });

  assert.deepEqual(situacaoDoTenant({ permitido: true }), {
    texto: T.situacaoLiberada,
    liberada: true,
  });

  assert.deepEqual(bloqueada('teto_mensal'), { texto: T.situacaoTetoAtingido, liberada: false });
  assert.equal(bloqueada('teto_nao_definido').texto, T.situacaoSemTeto);
  assert.equal(bloqueada('ia_desligada').texto, T.situacaoIaDesligada);
  assert.equal(bloqueada('outro').texto, T.situacaoBloqueada);
});

test('valoresDoTeto: em reais; null = sem teto', () => {
  assert.deepEqual(valoresDoTeto({ tetoCentavos: 5000 }), { semTeto: false, reais: '50,00' });
  assert.deepEqual(valoresDoTeto({ tetoCentavos: null }), { semTeto: true, reais: '' });
  assert.deepEqual(valoresDoTeto({ tetoCentavos: 0 }), { semTeto: false, reais: '0,00' });
});

test('tetoParaEnvio: centavos inteiros, null sem teto, erro em texto inválido', () => {
  assert.deepEqual(tetoParaEnvio({ semTeto: false, reais: '50,00' }), { valor: 5000 });
  assert.deepEqual(tetoParaEnvio({ semTeto: false, reais: '0' }), { valor: 0 });
  assert.deepEqual(tetoParaEnvio({ semTeto: true, reais: 'lixo' }), { valor: null });
  assert.deepEqual(tetoParaEnvio({ semTeto: false, reais: '' }), { erro: T.erroValor });
  assert.deepEqual(tetoParaEnvio({ semTeto: false, reais: '-1' }), { erro: T.erroValor });
});

test('avisoDoTeto: sem teto e zero bloqueiam', () => {
  assert.equal(avisoDoTeto({ semTeto: true, reais: '' }), T.avisoBloqueia);
  assert.equal(avisoDoTeto({ semTeto: false, reais: '0,00' }), T.avisoBloqueia);
  assert.equal(avisoDoTeto({ semTeto: false, reais: '50' }), null);
  assert.equal(avisoDoTeto({ semTeto: false, reais: 'abc' }), null);
});

test('normalizarUsoIaAdmin: mantém a ordem, descarta o que não é item', () => {
  const lista = [
    { tenantId: 'b', nome: 'B' },
    { tenantId: 'a', nome: 'A' },
  ];

  assert.deepEqual(normalizarUsoIaAdmin([...lista, null, { nome: 'x' }]), lista);
  assert.deepEqual(normalizarUsoIaAdmin(null), []);
});
