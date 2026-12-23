import assert from 'node:assert/strict';
import { test } from 'node:test';

import { enderecoDoSocket } from './endereco-do-socket.js';

const ORIGEM = 'https://app.example.test';

test('caminho relativo usa a origem da página e vira prefixo do socket', () => {
  assert.deepEqual(enderecoDoSocket('/api', '/kanban', ORIGEM), {
    url: 'https://app.example.test/kanban',
    path: '/api/socket.io',
  });
});

test('URL absoluta mantém a própria origem, com ou sem caminho', () => {
  assert.deepEqual(enderecoDoSocket('https://api.example.test', '/atendimento', ORIGEM), {
    url: 'https://api.example.test/atendimento',
    path: '/socket.io',
  });

  assert.deepEqual(enderecoDoSocket('https://api.example.test/v1/', '/kanban', ORIGEM), {
    url: 'https://api.example.test/kanban',
    path: '/v1/socket.io',
  });
});
