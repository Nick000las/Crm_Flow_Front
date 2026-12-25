import assert from 'node:assert/strict';
import { test } from 'node:test';

import { InfiniteQueryObserver, QueryClient } from '@tanstack/react-query';

import { carregarProximaPagina } from './proxima-pagina.js';

/** Lista de duas páginas; a releitura da primeira fica presa até `soltar()`. */
async function listaComReleituraPresa(t) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const servidor = { primeira: 'antes', pedidos: [], espera: null };
  const observer = new InfiniteQueryObserver(client, {
    queryKey: ['lista'],
    initialPageParam: 1,
    getNextPageParam: (_, paginas) => (paginas.length < 2 ? paginas.length + 1 : undefined),
    queryFn: async ({ pageParam, signal }) => {
      servidor.pedidos.push(pageParam);

      if (pageParam === 1) {
        await servidor.espera;
        signal.throwIfAborted();

        return servidor.primeira;
      }

      return 'segunda';
    },
  });
  const desligar = observer.subscribe(() => {});

  t.after(() => {
    desligar();
    client.clear();
  });

  await observer.refetch({ cancelRefetch: false });

  let soltar;

  servidor.primeira = 'depois';

  servidor.espera = new Promise((resolve) => {
    soltar = resolve;
  });

  const releitura = client.invalidateQueries({ queryKey: ['lista'] });

  return { observer, servidor, soltar, releitura };
}

test('clique durante a releitura: chegam o que mudou e a próxima página', async (t) => {
  const { observer, servidor, soltar, releitura } = await listaComReleituraPresa(t);
  const clique = carregarProximaPagina(observer.getCurrentResult());
  const segundoClique = carregarProximaPagina(observer.getCurrentResult());

  soltar();
  await Promise.all([releitura, clique, segundoClique]);

  assert.deepEqual(observer.getCurrentResult().data.pages, ['depois', 'segunda']);
  assert.deepEqual(servidor.pedidos, [1, 1, 2]);
});

test('sem releitura em andamento, busca só a próxima página', async (t) => {
  const { observer, servidor, soltar, releitura } = await listaComReleituraPresa(t);

  soltar();
  await releitura;
  await carregarProximaPagina(observer.getCurrentResult());

  assert.deepEqual(observer.getCurrentResult().data.pages, ['depois', 'segunda']);
  assert.deepEqual(servidor.pedidos, [1, 1, 2]);
});
