/**
 * @file Garante que as rotas do Atendimento estão
 * registradas nas rotas autenticadas e no menu, com o mesmo critério de papel e flag de Canais.
 */
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { createServer } from 'vite';

import { buildNavigationCommands, filterCommands } from '../../lib/keyboard-shortcuts.js';
import { ATENDIMENTO_FEATURES, ROTAS_ATENDIMENTO } from './constants.js';

let server;
let appRoutes;
let modulosVisiveis;
const paginasDe = (user) =>
  modulosVisiveis(user).find((modulo) => modulo.key === 'atendimento')?.pages ?? [];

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

  return (raiz?.children ?? [])
    .flatMap((rota) => (rota.path || !rota.children ? [rota] : rota.children))
    .map((rota) => `/atendimento/${rota.path}`);
}

before(async () => {
  server = await createServer({
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false, watch: { ignored: ['**'] } },
    appType: 'custom',
  });

  ({ appRoutes } = await server.ssrLoadModule('/src/routes/(app)/app.routes.jsx'));
  ({ modulosVisiveis } = await server.ssrLoadModule('/src/lib/modules-registry.js'));
});

after(async () => {
  await server?.close();
});

describe('rotas do Atendimento', () => {
  it('registra as páginas e mantém as rotas antigas de Canais, Etiquetas e da guiada', () => {
    const caminhos = caminhosDoAtendimento(appRoutes);

    for (const caminho of [
      ROTAS_ATENDIMENTO.INBOX,
      ROTAS_ATENDIMENTO.TEMPLATES,
      ROTAS_ATENDIMENTO.RESPOSTAS_RAPIDAS,
      ROTAS_ATENDIMENTO.METRICAS,
      ROTAS_ATENDIMENTO.USO_IA,
      '/atendimento/configuracoes/:secao?',
      '/atendimento/canais',
      '/atendimento/etiquetas',
      '/atendimento/configuracao-guiada',
    ]) {
      assert.ok(caminhos.includes(caminho), caminho);
    }
  });

  it('o menu do DONO tem 4 itens; o OPERADOR só vê Conversas', () => {
    assert.deepEqual(
      paginasDe(DONO).map((p) => p.label),
      ['Conversas', 'Resultados', 'Mensagens prontas', 'Configurações'],
    );

    assert.deepEqual(
      paginasDe(OPERADOR).map((p) => p.label),
      ['Conversas'],
    );
  });

  it('o item com abas abre na primeira que a pessoa enxerga', () => {
    const caminhoDe = (user, chave) => paginasDe(user).find((p) => p.key === chave)?.path;
    const master = { ...DONO, role: 'MASTER' };
    const soIA = { ...DONO, featuresAtivas: [ATENDIMENTO_FEATURES.IA] };

    assert.equal(caminhoDe(DONO, 'mensagens'), ROTAS_ATENDIMENTO.RESPOSTAS_RAPIDAS);
    assert.equal(caminhoDe(master, 'mensagens'), ROTAS_ATENDIMENTO.TEMPLATES);
    assert.equal(caminhoDe(DONO, 'resultados'), ROTAS_ATENDIMENTO.METRICAS);
    assert.equal(caminhoDe(soIA, 'resultados'), ROTAS_ATENDIMENTO.USO_IA);
    assert.equal(caminhoDe(soIA, 'mensagens'), undefined);
  });

  it('a busca acha abas e seções pelo nome novo e pelo antigo, só ao digitar', () => {
    const comandos = buildNavigationCommands(modulosVisiveis(DONO));
    const caminhos = (texto) => filterCommands(comandos, texto).map((item) => item.path);

    assert.ok(!caminhos('').includes('/atendimento/configuracoes/persona'));
    assert.ok(caminhos('persona').includes('/atendimento/configuracoes/persona'));
    assert.ok(caminhos('canais').includes(ROTAS_ATENDIMENTO.CANAIS));
    assert.ok(caminhos('templates').includes(ROTAS_ATENDIMENTO.TEMPLATES));
    assert.ok(caminhos('uso de ia').includes(ROTAS_ATENDIMENTO.USO_IA));
    assert.ok(caminhos('inbox').includes(ROTAS_ATENDIMENTO.INBOX));
    assert.ok(caminhos('dashboard').includes('/dashboard'));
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

  it('Configurações continua sem a flag `atendimento.ia`: a Limpeza de conversas vale para todos', () => {
    const semIA = { ...DONO, featuresAtivas: [ATENDIMENTO_FEATURES.CANAL_WHATSAPP] };
    const paginas = paginasDe(semIA);

    assert.ok(paginas.some((p) => p.key === 'mensagens'));
    assert.ok(paginas.some((p) => p.path === ROTAS_ATENDIMENTO.CONFIGURACOES));
  });
});
