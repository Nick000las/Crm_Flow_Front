/**
 * @file Garante que as rotas novas do Atendimento (Inbox, Templates e Configurações) estão
 * registradas nas rotas autenticadas e no menu, com o mesmo critério de papel e flag de Canais.
 */
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { createServer } from 'vite';

import { ATENDIMENTO_FEATURES, ROTAS_ATENDIMENTO } from './constants.js';

let server;
let appRoutes;
let modulosVisiveis;

const DONO = {
  id: 'u-1',
  role: 'DONO',
  modulosAtivos: ['atendimento'],
  featuresAtivas: [
    ATENDIMENTO_FEATURES.CANAL_WHATSAPP,
    ATENDIMENTO_FEATURES.IA,
    ATENDIMENTO_FEATURES.INBOX,
  ],
};
const OPERADOR = { ...DONO, id: 'u-2', role: 'OPERADOR' };

/** Caminhos absolutos (`/atendimento/...`) das rotas filhas de `atendimento`. */
function caminhosDoAtendimento(rotas) {
  const raiz = rotas.find((rota) => rota.path === 'atendimento');

  return (raiz?.children ?? []).map((rota) => `/atendimento/${rota.path}`);
}

before(async () => {
  server = await createServer({
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });

  ({ appRoutes } = await server.ssrLoadModule('/src/routes/(app)/app.routes.jsx'));
  ({ modulosVisiveis } = await server.ssrLoadModule('/src/lib/modules-registry.js'));
});

after(async () => {
  await server?.close();
});

describe('rotas do Atendimento', () => {
  it('registra Inbox, Templates e Configurações nas rotas autenticadas', () => {
    const caminhos = caminhosDoAtendimento(appRoutes);

    assert.ok(caminhos.includes(ROTAS_ATENDIMENTO.INBOX));
    assert.ok(caminhos.includes(ROTAS_ATENDIMENTO.TEMPLATES));
    assert.ok(caminhos.includes('/atendimento/configuracoes/:secao?'));
  });

  it('mostra Inbox a quem tem o módulo e esconde Templates e Configurações do OPERADOR', () => {
    const paginasDoOperador = modulosVisiveis(OPERADOR)
      .find((m) => m.key === 'atendimento')
      .pages.map((p) => p.path);
    const paginasDoDono = modulosVisiveis(DONO)
      .find((m) => m.key === 'atendimento')
      .pages.map((p) => p.path);

    assert.ok(paginasDoOperador.includes(ROTAS_ATENDIMENTO.INBOX));
    assert.ok(!paginasDoOperador.includes(ROTAS_ATENDIMENTO.TEMPLATES));
    assert.ok(!paginasDoOperador.includes(ROTAS_ATENDIMENTO.CONFIGURACOES));

    assert.ok(paginasDoDono.includes(ROTAS_ATENDIMENTO.INBOX));
    assert.ok(paginasDoDono.includes(ROTAS_ATENDIMENTO.TEMPLATES));
    assert.ok(paginasDoDono.includes(ROTAS_ATENDIMENTO.CONFIGURACOES));
    assert.ok(paginasDoDono.includes(ROTAS_ATENDIMENTO.METRICAS));
    assert.ok(!paginasDoOperador.includes(ROTAS_ATENDIMENTO.METRICAS));
  });

  it('Inbox some sem a flag `atendimento.inbox`, como as rotas e o socket do back', () => {
    const semInbox = {
      ...OPERADOR,
      featuresAtivas: OPERADOR.featuresAtivas.filter((f) => f !== ATENDIMENTO_FEATURES.INBOX),
    };
    const paginas =
      modulosVisiveis(semInbox)
        .find((m) => m.key === 'atendimento')
        ?.pages.map((p) => p.path) ?? [];

    assert.ok(!paginas.includes(ROTAS_ATENDIMENTO.INBOX));
  });

  it('Configurações continua sem a flag `atendimento.ia`: a seção Privacidade vale para todos', () => {
    const semIA = { ...DONO, featuresAtivas: [ATENDIMENTO_FEATURES.CANAL_WHATSAPP] };
    const paginas = modulosVisiveis(semIA)
      .find((m) => m.key === 'atendimento')
      .pages.map((p) => p.path);

    assert.ok(paginas.includes(ROTAS_ATENDIMENTO.TEMPLATES));
    assert.ok(paginas.includes(ROTAS_ATENDIMENTO.CONFIGURACOES));
  });
});
