import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { pedeConclusaoDoPrazo } from './conclusao-do-prazo.js';

const colunas = [
  { id: 'fazer', nome: 'A fazer' },
  { id: 'andamento', nome: 'Em andamento' },
  { id: 'feito', nome: 'Concluído' },
  { id: 'arquivo', nome: 'Entregue ao cliente' },
];
const comPrazo = { dadosExtras: { prazo: '2026-12-20' } };
const pede = (card, de, para, lista = colunas) =>
  pedeConclusaoDoPrazo(card, { colunas: lista, de, para });

describe('concluir o prazo ao mover', () => {
  it('oferece ao chegar na coluna "Concluído" ou na última', () => {
    assert.equal(pede(comPrazo, 'fazer', 'feito'), true);
    assert.equal(pede(comPrazo, 'fazer', 'arquivo'), true);
    assert.equal(pede(comPrazo, 'fazer', 'andamento'), false);
  });

  it('não oferece sem prazo, já concluído ou entre colunas finais', () => {
    assert.equal(pede({ dadosExtras: {} }, 'fazer', 'feito'), false);

    assert.equal(
      pede({ dadosExtras: { prazo: '2026-12-20', prazoConcluido: true } }, 'fazer', 'feito'),
      false,
    );

    assert.equal(pede(comPrazo, 'feito', 'arquivo'), false);
    assert.equal(pede(comPrazo, 'feito', 'feito'), false);
    assert.equal(pede(comPrazo, 'fazer', 'fazer', [colunas[0]]), false);
  });
});
