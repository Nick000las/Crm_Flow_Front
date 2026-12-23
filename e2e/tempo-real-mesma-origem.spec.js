/**
 * @file E2E do tempo real com `VITE_API_URL=/api` (API na mesma origem, por proxy): os sockets do
 * Kanban e do Atendimento abrem em `/api/socket.io`. Um caminho relativo já desligou os dois.
 */
import { expect, test } from '@playwright/test';

import { simularApiDasTelas } from './helpers/api-das-telas.js';

for (const [nome, url] of [
  ['Kanban', '/kanban?quadro=b1'],
  ['Atendimento', '/atendimento/inbox'],
]) {
  test(`${nome}: o socket abre em /api/socket.io na mesma origem`, async ({ page, baseURL }) => {
    const namespaces = [];
    const enderecos = [];

    await page.routeWebSocket(/\/socket\.io\//, (ws) => {
      enderecos.push(ws.url());

      ws.onMessage((mensagem) => {
        // engine.io `4` + socket.io `0`: o pedido de entrada no namespace.
        const namespace = String(mensagem).match(/^40(\/\w+)/)?.[1];

        if (namespace) {
          namespaces.push(namespace);
        }
      });

      ws.send('0{"sid":"s1","upgrades":[],"pingInterval":25000,"pingTimeout":20000}');
    });

    await simularApiDasTelas(page);
    await page.goto(url);
    await expect.poll(() => namespaces).toContain(`/${nome.toLowerCase()}`);

    const { host } = new URL(baseURL);

    for (const endereco of enderecos) {
      expect(new URL(endereco)).toMatchObject({ host, pathname: '/api/socket.io/' });
    }
  });
}
