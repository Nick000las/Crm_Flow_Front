import assert from 'node:assert/strict';
import { test } from 'node:test';

import { largurasDasColunas } from './colunas-da-tabela.js';

test('a coluna fixa não cresce e as outras dividem a sobra na proporção da largura', () => {
  assert.deepEqual(
    largurasDasColunas([
      { id: 'selecao', largura: 2.5, fixa: true },
      { id: 'nome', largura: 15 },
      { id: 'valor', largura: 5 },
      { id: 'acoes', largura: 3, fixa: true },
    ]),
    [
      '2.5rem',
      'max(15rem, calc((100cqw - 5.5rem - 1px) * 0.75))',
      'max(5rem, calc((100cqw - 5.5rem - 1px) * 0.25))',
      '3rem',
    ],
  );
});

test('a largura depende só da definição, nunca do texto do título', () => {
  const comTitulo = [{ id: 'a', rotulo: 'Um título bem comprido', largura: 10 }];
  const semTitulo = [{ id: 'a', rotulo: null, largura: 10 }];

  assert.deepEqual(largurasDasColunas(comTitulo), largurasDasColunas(semTitulo));
});
