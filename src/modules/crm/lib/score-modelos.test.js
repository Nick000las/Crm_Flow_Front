import assert from 'node:assert/strict';
import { test } from 'node:test';

import { scoreParaEnvio } from './score.js';
import { regrasDoModelo } from './score-modelos.js';

const campo = (chave, tipo) => ({ id: `f-${chave}`, chave, label: chave, tipo, camada: 1 });
const CAMPOS = [
  campo('telefone', 'telefone'),
  campo('email', 'email'),
  campo('empresa', 'texto'),
  { ...campo('fonteLead', 'selecao'), opcoes: ['site'] },
];
const FAIXAS = [
  { chaveLocal: 'f', chave: null, rotulo: 'F', minimo: '', maximo: '', cor: '#000000' },
];

test('o modelo tem quatro regras que o PUT aceita', () => {
  const { corpo } = /** @type {any} */ (
    scoreParaEnvio({ regras: regrasDoModelo(CAMPOS), faixas: FAIXAS }, CAMPOS)
  );

  assert.equal(corpo.regras.length, 4);

  assert.deepEqual(corpo.regras[0], {
    nome: 'Deixou telefone',
    ativo: true,
    pontos: 30,
    condicoes: [{ campoId: 'f-telefone', operador: 'nao_vazio' }],
  });
});

test('campo que a empresa não tem fica de fora', () => {
  assert.deepEqual(
    regrasDoModelo(CAMPOS.slice(0, 2)).map(({ nome }) => nome),
    ['Deixou telefone', 'Deixou e-mail'],
  );

  assert.deepEqual(regrasDoModelo([]), []);
});
