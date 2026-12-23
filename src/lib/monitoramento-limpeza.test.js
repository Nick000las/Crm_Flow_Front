import assert from 'node:assert/strict';
import { test } from 'node:test';

import { limparEndereco, limparEvento, limparTexto } from './monitoramento-limpeza.js';

test('o endereço perde busca, ids e tokens, mas mantém a tela e o arquivo de código', () => {
  assert.equal(limparEndereco('/crm/leads/lead-42?busca=ana'), '/crm/leads/[id]');
  assert.equal(limparEndereco('/f/tokensemdigito'), '/f/[id]');
  assert.equal(limparEndereco('/agendar/abc/def'), '/agendar/[id]');

  assert.equal(
    limparEndereco('https://app.example.test/assets/index-Ab12.js?v=1'),
    'https://app.example.test/assets/index-Ab12.js',
  );
});

test('o texto perde e-mail, telefone, documento, token, id e o que está entre aspas', () => {
  const limpo = limparTexto(
    'ana@example.test (11) 99999-0000 123.456.789-09 eyJhbGci.eyJzdWIi.abc ' +
      '11111111-1111-4111-8111-111111111111 "Ana Souza" https://x.test/crm/leads/l1?q=ana',
  );

  for (const pessoal of ['ana', 'Ana', '99999', '456', 'eyJ', '1111', 'q=']) {
    assert.ok(!limpo.includes(pessoal), `${pessoal} em ${limpo}`);
  }
});

test('o nome da propriedade que faltou continua na mensagem', () => {
  const mensagem = "Cannot read properties of undefined (reading 'nome')";

  assert.equal(limparTexto(mensagem), mensagem);
});

test('o evento leva só o que ajuda a achar o defeito', () => {
  const limpo = limparEvento({
    event_id: 'e1',
    level: 'error',
    user: { id: 'u1', email: 'ana@example.test' },
    tags: { cliente: 'Ana' },
    extra: { corpo: 'Ana' },
    contexts: { culture: { timezone: 'America/Sao_Paulo' } },
    breadcrumbs: [{ message: 'Ana' }],
    request: {
      url: 'https://app.example.test/crm/leads/l1?busca=Ana',
      headers: { Referer: 'https://app.example.test/f/Ana' },
      cookies: { sessao: 'Ana' },
    },
    exception: {
      values: [
        {
          type: 'TypeError',
          value: 'x is undefined: "Ana"',
          stacktrace: {
            frames: [{ filename: '/assets/a.js', lineno: 3, colno: 7, vars: { nome: 'Ana' } }],
          },
        },
      ],
    },
  });

  assert.ok(!JSON.stringify(limpo).includes('Ana'));
  assert.ok(!JSON.stringify(limpo).includes('ana@'));
  assert.deepEqual(limpo.user, { ip_address: null });
  assert.equal(limpo.request.url, 'https://app.example.test/crm/leads/[id]');
  assert.equal(limpo.exception.values[0].type, 'TypeError');
  assert.equal(limpo.exception.values[0].stacktrace.frames[0].lineno, 3);
});
