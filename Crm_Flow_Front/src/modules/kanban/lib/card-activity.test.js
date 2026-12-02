import assert from 'node:assert/strict';
import { test } from 'node:test';

import { agruparAtividades, reordenou } from './card-activity.js';

const evento = (id, action, createdAt, details = {}, autor = 'João') => ({
  id,
  action,
  createdAt,
  details,
  autor,
});

test('reordenação é card.move com novaOrdem; troca de etapa não tem', () => {
  assert.equal(reordenou(evento('1', 'card.move', '', { colunaId: 'c1', novaOrdem: 0 })), true);
  assert.equal(reordenou(evento('2', 'card.move', '', { colunaId: 'c1' })), false);
  assert.equal(reordenou(evento('3', 'card.update', '', { novaOrdem: 0 })), false);
});

test('junta reordenações seguidas da mesma pessoa e mantém o resto', () => {
  const grupos = agruparAtividades([
    evento('a', 'card.move', '2026-12-04T21:04:20Z', { novaOrdem: 1 }),
    evento('b', 'card.move', '2026-12-04T21:00:00Z', { novaOrdem: 0 }),
    evento('c', 'card.move', '2026-12-04T20:51:01Z', { novaOrdem: 2 }),
    evento('d', 'card.move', '2026-12-04T20:50:56Z', { colunaId: 'c2' }),
    evento('e', 'card.move', '2026-11-22T13:08:04Z', { novaOrdem: 0 }),
    evento('f', 'card.move', '2026-11-22T13:07:59Z', { novaOrdem: 1 }, 'Ana'),
  ]);

  assert.deepEqual(
    grupos.map((grupo) => [grupo.row.id, grupo.vezes]),
    [
      ['a', 3],
      ['d', 1],
      ['e', 1],
      ['f', 1],
    ],
  );
});

test('reordenações distantes no tempo não se juntam', () => {
  const grupos = agruparAtividades([
    evento('a', 'card.move', '2026-12-04T21:00:00Z', { novaOrdem: 1 }),
    evento('b', 'card.move', '2026-12-04T20:00:00Z', { novaOrdem: 0 }),
  ]);

  assert.equal(grupos.length, 2);
});
