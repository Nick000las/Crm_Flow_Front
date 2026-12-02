import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

import { createQueryClient } from '../lib/query-client.js';
import { createAuthSession, getResponseUser } from './create-auth-session.js';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

const ok = (data) => Response.json({ statusCode: 200, data });
const unauthorized = () => Response.json({ message: 'Expirado' }, { status: 401 });

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  });

  return { promise, resolve, reject };
}

function session(options = {}) {
  const factory = createAuthSession({
    nome: 'Test',
    persistente: true,
    resolverUsuario: async () => ({ role: 'DONO' }),
    ...options,
  });
  let value;

  function Capture() {
    value = factory.useSession();

    return null;
  }

  // SSR fornece os callbacks reais sem disparar a restauração de montagem.
  renderToString(createElement(factory.Provider, null, createElement(Capture)));

  return value;
}

test('login antigo que falha não encerra a conta autenticada depois dele', async () => {
  const old = deferred();
  const auth = session({
    resolverUsuario: (token) => (token === 'old' ? old.promise : { role: 'DONO' }),
  });
  const first = auth.login({ accessToken: 'old' });
  const rejected = assert.rejects(first, /Falhou/);

  await auth.login({ accessToken: 'new' });
  old.reject(new Error('Falhou'));
  await rejected;

  globalThis.fetch = async (_url, options) => {
    assert.equal(options.headers.get('Authorization'), 'Bearer new');

    return ok({ loaded: true });
  };

  await auth.authApi.get('/check');
});

test('login pendente não pode restaurar a sessão após logout', async () => {
  const pending = deferred();
  const auth = session({ resolverUsuario: () => pending.promise });
  const login = auth.login({ accessToken: 'old' });
  const rejected = assert.rejects(login, { name: 'AbortError' });

  globalThis.fetch = async () => ok({});
  await auth.logout();
  pending.resolve({ role: 'DONO' });
  await rejected;
});

test('troca de conta e logout limpam dados de consultas e mutações anteriores', async () => {
  const client = createQueryClient();
  const auth = session({ onSessionChange: () => client.clear() });

  client.setQueryData(['crm', 'leads'], { nome: 'Outra empresa' });
  client.getMutationCache().build(client, { mutationKey: ['crm', 'export'] });
  await auth.login({ accessToken: 'new' });
  assert.equal(client.getQueryCache().getAll().length, 0);
  assert.equal(client.getMutationCache().getAll().length, 0);
  client.setQueryData(['notificacoes'], { naoLidas: 4 });
  globalThis.fetch = async () => ok({});
  await auth.logout();
  assert.equal(client.getQueryCache().getAll().length, 0);
});

test('falha operacional no refresh não descarta o token da sessão', async () => {
  const auth = session();

  await auth.login({ accessToken: 'valid-session' });

  globalThis.fetch = async (url) =>
    url.endsWith('/auth/refresh')
      ? Response.json({ message: 'Indisponível' }, { status: 503 })
      : unauthorized();

  await assert.rejects(auth.authApi.get('/protected'), { status: 401 });

  globalThis.fetch = async (_url, options) => {
    assert.equal(options.headers.get('Authorization'), 'Bearer valid-session');

    return ok({});
  };

  await auth.authApi.get('/check');
});

test('401 atrasado reutiliza token renovado sem fazer outro refresh', async () => {
  const auth = session();

  await auth.login({ accessToken: 'old' });

  const delayed = deferred();
  let refreshes = 0;

  globalThis.fetch = async (url, options) => {
    if (url.endsWith('/auth/refresh')) {
      refreshes++;

      return ok({ accessToken: 'new' });
    }

    if (options.headers.get('Authorization') === 'Bearer new') {
      return ok({ loaded: true });
    }

    if (url.endsWith('/delayed')) {
      return delayed.promise;
    }

    return unauthorized();
  };

  const first = auth.authApi.get('/delayed');

  await auth.authApi.get('/fast');
  delayed.resolve(unauthorized());
  assert.deepEqual(await first, { loaded: true });
  assert.equal(refreshes, 1);
});

test('resposta de consulta pendente é descartada depois de sair', async () => {
  const auth = session();

  await auth.login({ accessToken: 'old' });

  const delayed = deferred();

  globalThis.fetch = async (url) => (url.endsWith('/auth/logout') ? ok({}) : delayed.promise);

  const request = auth.authApi.get('/leads');
  const rejected = assert.rejects(request, { name: 'AbortError' });

  await auth.logout();
  delayed.resolve(ok({ nome: 'Dados antigos' }));
  await rejected;
});

test('login sem usuário ou sem token válido é rejeitado', async () => {
  const auth = session({ resolverUsuario: async () => null });

  await assert.rejects(auth.login({}), { code: 'AUTH_TOKEN_INVALID' });
  await assert.rejects(auth.login({ accessToken: 'token' }), { code: 'AUTH_TOKEN_INVALID' });
});

test('segundo 401 após refresh encerra a sessão sem novas tentativas', async () => {
  const auth = session();

  await auth.login({ accessToken: 'old' });

  let refreshes = 0;
  let requests = 0;

  globalThis.fetch = async (url) => {
    if (url.endsWith('/auth/refresh')) {
      refreshes++;

      return ok({ accessToken: 'rejected' });
    }

    requests++;

    return unauthorized();
  };

  await assert.rejects(auth.authApi.get('/protected'), { status: 401 });
  assert.equal(refreshes, 1);
  assert.equal(requests, 2);

  globalThis.fetch = async (_url, options) => {
    assert.equal(options.headers.has('Authorization'), false);

    return ok({});
  };

  await auth.authApi.get('/check');
});

test('normaliza userId da sessão real sem alterar o usuário original ou sobrescrever id', async () => {
  const realUser = { userId: 'u1', tenantId: 't1', nome: 'João', role: 'DONO' };

  assert.deepEqual(getResponseUser({ user: realUser }), { ...realUser, id: 'u1' });
  assert.equal(realUser.id, undefined);
  assert.equal(getResponseUser({ session: { user: realUser } }).id, 'u1');
  assert.equal(getResponseUser({ user: { ...realUser, id: 'preservado' } }).id, 'preservado');

  const auth = session({ resolverUsuario: async () => realUser });

  assert.equal((await auth.login({ accessToken: 'valid' })).id, 'u1');
});

test('recarregarUsuario relê o usuário e devolve o de agora', async () => {
  let chamadas = 0;
  const auth = session({
    resolverUsuario: async () => {
      chamadas += 1;

      return { role: 'DONO', featuresAtivas: chamadas === 1 ? ['crm.score'] : [] };
    },
  });

  await auth.login({ accessToken: 'tok' });

  const usuario = await auth.recarregarUsuario();

  assert.deepEqual(usuario, { role: 'DONO', featuresAtivas: [] });
  assert.equal(chamadas, 2);
});

test('recarregarUsuario sem sessão não chama o back', async () => {
  let chamadas = 0;
  const auth = session({
    resolverUsuario: async () => {
      chamadas += 1;

      return { role: 'DONO' };
    },
  });

  assert.equal(await auth.recarregarUsuario(), null);
  assert.equal(chamadas, 0);
});

test('recarregarUsuario descarta a resposta de uma sessão encerrada', async () => {
  const pendente = deferred();
  let chamadas = 0;
  const auth = session({
    resolverUsuario: () => {
      chamadas += 1;

      return chamadas === 1 ? { role: 'DONO' } : pendente.promise;
    },
  });

  await auth.login({ accessToken: 'tok' });

  const recarga = auth.recarregarUsuario();

  globalThis.fetch = async () => ok({});
  await auth.logout();
  pendente.resolve({ role: 'DONO' });

  assert.equal(await recarga, null);
});

test('recarregarUsuario: uma leitura por vez, e erro não derruba', async () => {
  const pendente = deferred();
  let chamadas = 0;
  const auth = session({
    resolverUsuario: () => {
      chamadas += 1;

      return chamadas === 1 ? { role: 'DONO' } : pendente.promise;
    },
  });

  await auth.login({ accessToken: 'tok' });

  const primeira = auth.recarregarUsuario();
  const segunda = auth.recarregarUsuario();

  pendente.reject(new Error('rede'));

  assert.equal(primeira, segunda);
  assert.equal(await primeira, null);
  assert.equal(chamadas, 2);
});
