/**
 * @file E2E da caixa de entrada do Atendimento (S1-E01 e INB-03) com a API mockada e um socket.io
 * falso (`page.routeWebSocket` falando o protocolo do engine.io): abrir conversa, mensagem nova
 * chegando sem recarregar, tiques mudando pelo aviso `status`, envio fora da janela bloqueado,
 * e os filtros com contagem trocando a lista e atualizando pelo socket.
 * Mídia (S1-E04-front): colar, escolher ou arrastar um arquivo abre a prévia e envia em dois
 * passos; a mídia recebida mostra a miniatura da imagem, o player do áudio e o link do PDF.
 * Atalho "Abrir ficha" da pessoa ligada (S1-E07).
 * Rascunho do bot (S1-D01-front): aprovar, editar e assumir (botões e atalhos), 409, 422, MASTER
 * só lendo, aviso `rascunho` e a fila "Aguardando aprovação" (S1-D03).
 */
import { Buffer } from 'node:buffer';

import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  nome: 'Olívia Operadora',
  email: 'olivia@example.test',
  role: 'OPERADOR',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.inbox'],
};

const ANA = '11111111-1111-4111-8111-111111111111';
const BRUNO = '22222222-2222-4222-8222-222222222222';
const userComCrm = { ...user, modulosAtivos: ['atendimento', 'crm'] };
const HORA = 3_600_000;
const DESTINOS = [
  { id: 'u1', nome: 'Olívia Operadora', papel: 'OPERADOR' },
  { id: 'u2', nome: 'Beltrano Santos', papel: 'OPERADOR' },
];
const PIPELINE = '33333333-3333-4333-8333-333333333333';
const PESSOA_ANA = '44444444-4444-4444-8444-444444444444';
const OPORTUNIDADE_ANA = '55555555-5555-4555-8555-555555555555';

let sequencia = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++sequencia).padStart(12, '0')}`;

function conversa(id, nome, janelaAbertaAte, ultima) {
  return {
    id,
    status: 'aberta',
    modoIa: 'shadow',
    canal: { id: 'canal-1', nome: 'WhatsApp Vendas', tipo: 'whatsapp' },
    contato: { id: `contato-${id}`, nomePerfil: nome, telefone: '+5511999990000' },
    pessoa: null,
    responsavel: null,
    ultimaMensagem: ultima,
    atividadeEm: ultima.em,
    criadaEm: ultima.em,
    janelaAbertaAte,
    // S1-D04 e S1-D01: o back já devolve; a tela da onda 7 é que os usa.
    transbordo: null,
    rascunhoPendenteId: null,
  };
}

/** "Com bot" (S1-D04): autopiloto sem transbordo pendente; o transbordo é "Aguardando humano". */
const comBot = (conversa) => conversa.modoIa === 'autopilot' && !conversa.transbordo;

function mensagem(campos) {
  const saida = campos.direcao === 'saida';

  return {
    id: uuid(),
    tipoExterno: null,
    conteudo: null,
    transcricao: null,
    template: null,
    midia: null,
    autor: saida
      ? { tipo: 'atendente', usuarioId: user.id, nome: user.nome }
      : { tipo: 'cliente', usuarioId: null, nome: null },
    statusEntrega: saida ? 'enviado' : null,
    envioEstado: saida ? 'enviado' : null,
    erroCodigo: null,
    erroMotivo: null,
    respondendoA: null,
    tipo: 'texto',
    ...campos,
  };
}

function criarBackend({ usuario = user, pessoa = null } = {}) {
  const agora = Date.now();
  const em = (horasAtras) => new Date(agora - horasAtras * HORA).toISOString();

  const mensagensDaAna = [
    mensagem({ direcao: 'entrada', conteudo: 'Mensagem antiga', criadaEm: em(30) }),
    mensagem({ direcao: 'entrada', conteudo: 'Olá, tudo bem?', criadaEm: em(3) }),
    mensagem({
      direcao: 'entrada',
      tipo: 'audio',
      midia: { arquivoId: uuid(), mime: 'audio/ogg', nome: null, disponivel: true },
      transcricao: 'Quero saber o preço do plano anual.',
      criadaEm: em(2.9),
    }),
    mensagem({
      direcao: 'saida',
      conteudo: 'Oi, Ana! Já te passo.',
      statusEntrega: 'lido',
      criadaEm: em(2.8),
    }),
    mensagem({
      direcao: 'saida',
      conteudo: 'Segue a proposta.',
      envioEstado: 'falhou',
      erroCodigo: 'destinatario_invalido',
      erroMotivo: 'Este número não recebe mensagens pelo WhatsApp. Confira o telefone do cliente.',
      criadaEm: em(2.7),
    }),
  ];

  return {
    usuario,
    lidas: [],
    envios: [],
    historico: {},
    transferencias: [],
    atribuicoes: [],
    // S1-D01: o rascunho pendente por conversa, os pedidos feitos e a recusa do próximo.
    rascunhos: {},
    decisoes: [],
    recusaDoRascunho: null,
    /** Uploads do passo 1 (`POST .../arquivos`): `{ id, mime, nome, bytes }`. */
    uploads: [],
    /** `GET .../midia` por mensagem, para provar que a URL só é pedida quando a bolha aparece. */
    pedidosDeMidia: [],
    /** Mídia de cada mensagem recebida: `{ url, mime, nome, tamanho }` ou um status de erro. */
    midias: {},
    /** Fichas do CRM (`GET /crm/leads/:id`), por id da pessoa ligada. */
    leads: {
      [PESSOA_ANA]: {
        id: PESSOA_ANA,
        nome: 'Ana Souza',
        situacao: 'ativo',
        criado_em: em(500),
        atualizado_em: em(1),
      },
    },
    // S1-E08: trocas de etapa pela lista; `recusarTroca` faz o CRM responder erro.
    trocas: [],
    recusarTroca: false,
    pipelines: [
      {
        id: PIPELINE,
        nome: 'Vendas',
        status: [
          { key: 'novo', label: 'Novo', category: 'aberto' },
          { key: 'proposta', label: 'Proposta', category: 'aberto' },
          { key: 'ganho', label: 'Ganho', category: 'ganho' },
          { key: 'perdido', label: 'Perdido', category: 'perdido' },
        ],
      },
    ],
    // Fecha a janela só no envio (o back sabe antes do cabeçalho): o 422 do S1-A08.
    janelaFechaNoEnvio: false,
    conversas: {
      [ANA]: {
        ...conversa(ANA, 'Ana Souza', new Date(agora + 20 * HORA).toISOString(), {
          id: 'u-ana',
          direcao: 'saida',
          tipo: 'texto',
          resumo: 'Segue a proposta.',
          statusEntrega: 'enviado',
          envioEstado: 'falhou',
          em: em(2.7),
        }),
        pessoa: pessoa ? { id: pessoa, nome: 'Ana Souza', situacao: 'ativo' } : null,
      },
      [BRUNO]: conversa(BRUNO, 'Bruno Lima', new Date(agora - 2 * HORA).toISOString(), {
        id: 'u-bruno',
        direcao: 'entrada',
        tipo: 'texto',
        resumo: 'Ainda tem vaga?',
        statusEntrega: null,
        envioEstado: null,
        em: em(26),
      }),
    },
    mensagens: {
      [ANA]: mensagensDaAna,
      [BRUNO]: [mensagem({ direcao: 'entrada', conteudo: 'Ainda tem vaga?', criadaEm: em(26) })],
    },
    /** A mais nova primeiro, como o back; a primeira página deixa a mais antiga para depois. */
    pagina(conversaId, cursor) {
      const todas = [...this.mensagens[conversaId]].sort((a, b) =>
        b.criadaEm.localeCompare(a.criadaEm),
      );
      const corte = todas.length - 1;

      if (cursor === 'antigas') {
        return { itens: todas.slice(corte), proximoCursor: null };
      }

      return todas.length > 2
        ? { itens: todas.slice(0, corte), proximoCursor: 'antigas' }
        : { itens: todas, proximoCursor: null };
    },
    /** Filtra como o back: escopo, recorte do bot e status (`?status=` separado por vírgula). */
    lista(params = new URLSearchParams()) {
      const escopo = params.get('escopo');
      const recorte = params.get('recorte');
      const status = params.get('status')?.split(',') ?? null;

      return Object.values(this.conversas)
        .filter((conversa) => {
          if (escopo === 'minhas' && conversa.responsavel?.id !== user.id) {
            return false;
          }

          if (escopo === 'sem_dono' && conversa.responsavel !== null) {
            return false;
          }

          if (recorte === 'com_bot' && !comBot(conversa)) {
            return false;
          }

          if (recorte === 'aguardando_humano' && !conversa.transbordo) {
            return false;
          }

          if (recorte === 'aguardando_aprovacao' && !conversa.rascunhoPendenteId) {
            return false;
          }

          return !status || status.includes(conversa.status);
        })
        .sort((a, b) => b.atividadeEm.localeCompare(a.atividadeEm));
    },
    /** As contagens dos filtros, com as mesmas regras do back (não resolvida, exceto encerradas). */
    contagens() {
      const conversas = Object.values(this.conversas);
      const ativas = conversas.filter((conversa) => conversa.status !== 'resolvida');
      const conta = (lista) => lista.length;

      return {
        minhas: conta(ativas.filter((conversa) => conversa.responsavel?.id === user.id)),
        semDono: conta(ativas.filter((conversa) => conversa.responsavel === null)),
        comBot: conta(ativas.filter(comBot)),
        aguardandoHumano: conta(ativas.filter((conversa) => conversa.transbordo !== null)),
        aguardandoAprovacao: conta(
          ativas.filter((conversa) => conversa.rascunhoPendenteId !== null),
        ),
        encerradas: conta(conversas.filter((conversa) => conversa.status === 'resolvida')),
      };
    },
  };
}

async function mockApi(page, backend) {
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = request.method();
    const eu = backend.usuario;
    let data = [];
    let status = 200;
    const doArquivo = path.match(/^\/atendimento\/conversas\/([^/]+)\/arquivos$/);
    const daMidia = path.match(/^\/atendimento\/conversas\/([^/]+)\/mensagens\/([^/]+)\/midia$/);
    const daConversa = path.match(/^\/atendimento\/conversas\/([^/]+)(\/[a-z]+)?$/);
    const daFicha = path.match(/^\/crm\/leads\/([^/]+)$/);
    const daDecisao = path.match(
      /^\/atendimento\/conversas\/([^/]+)\/rascunhos\/([^/]+)\/(aprovar|editar|assumir)$/,
    );

    if (path === '/auth/session') {
      data =
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'test-access-token', user: eu };
    } else if (path === '/me') {
      data = eu;
    } else if (path === '/auth/settings') {
      data = { email: eu.email, mfaEnabled: false, mfa: { enabled: false } };
    } else if (path === `/crm/leads/${PESSOA_ANA}/resumo-para-conversa`) {
      data = { pessoaId: PESSOA_ANA, total: 0, comOrcamentos: false, oportunidades: [] };
    } else if (daFicha && backend.leads[daFicha[1]] && metodo === 'GET') {
      data = backend.leads[daFicha[1]];
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/usuarios-para-transferencia') {
      data = { itens: DESTINOS };
    } else if (path === '/crm/configuracoes/pipelines') {
      data = backend.pipelines;
    } else if (path === `/crm/oportunidades/${OPORTUNIDADE_ANA}/status` && metodo === 'PATCH') {
      const { status: etapa } = request.postDataJSON();

      backend.trocas.push(etapa);

      if (backend.recusarTroca) {
        await route.fulfill({
          status: 422,
          json: { statusCode: 422, error: { code: 'VALIDATION_ERROR', message: 'Recusado.' } },
        });

        return;
      }

      const rotulo = backend.pipelines[0].status.find((item) => item.key === etapa).label;

      Object.assign(backend.conversas[ANA].oportunidade, { etapaId: etapa, etapaNome: rotulo });
      data = { id: OPORTUNIDADE_ANA, status: etapa, conflito: false, avisos: [] };
    } else if (path.endsWith('/resumo-do-transbordo')) {
      data = {
        transbordo: backend.conversas[path.split('/')[3]].transbordo,
        intencao: null,
        resumo: { origem: 'mensagens', linhas: ['quero falar com um atendente'] },
        podeResumirComIa: false,
        dados: { situacao: 'sem_pessoa', itens: [] },
      };
    } else if (path === '/atendimento/conversas') {
      data = { itens: backend.lista(url.searchParams), proximoCursor: null };
    } else if (path === '/atendimento/conversas/contagens') {
      data = backend.contagens();
    } else if (daDecisao && metodo === 'POST') {
      const [, id, rascunhoId, acao] = daDecisao;
      const corpo = request.postDataJSON();
      const recusa = backend.recusaDoRascunho;

      backend.decisoes.push({ id, rascunhoId, acao, corpo });

      if (recusa) {
        backend.recusaDoRascunho = null;
        recusa.aplicar?.();

        await route.fulfill({
          status: recusa.status,
          json: {
            statusCode: recusa.status,
            error: { code: recusa.code, message: 'Recusado.', details: recusa.details },
          },
        });

        return;
      }

      const rascunho = backend.rascunhos[id];

      delete backend.rascunhos[id];
      backend.conversas[id].rascunhoPendenteId = null;
      backend.conversas[id].responsavel ??= { id: user.id, nome: user.nome };
      data = { rascunho: { ...rascunho, estado: acao }, responsavelId: user.id };

      if (acao !== 'assumir') {
        const nova = mensagem({
          direcao: 'saida',
          conteudo: corpo.texto ?? rascunho.texto,
          autor: { tipo: 'bot', usuarioId: null, nome: null },
          envioEstado: 'pendente',
          criadaEm: new Date().toISOString(),
        });

        backend.mensagens[id].push(nova);
        data.envio = { mensagemId: nova.id, envioEstado: 'pendente', erroMotivo: null };
      }
    } else if (doArquivo && metodo === 'POST') {
      const corpo = request.postDataBuffer().toString('latin1');
      const nome = corpo.match(/filename="([^"]*)"/)?.[1];
      const mime = corpo.match(/Content-Type: ([^\r\n]+)/)?.[1];

      if (!/name="arquivo"/.test(corpo)) {
        await route.fulfill({
          status: 400,
          json: { statusCode: 400, error: { code: 'VALIDATION_ERROR' } },
        });

        return;
      }

      const arquivoId = uuid();

      backend.uploads.push({ id: doArquivo[1], arquivoId, mime, nome });
      status = 201;

      data = {
        arquivoId,
        midia: mime.startsWith('image/')
          ? 'imagem'
          : mime.startsWith('audio/')
            ? 'audio'
            : 'documento',
        mime,
        tamanho: 100,
      };
    } else if (daMidia && metodo === 'GET') {
      const [, , mensagemId] = daMidia;
      const midia = backend.midias[mensagemId];

      backend.pedidosDeMidia.push(mensagemId);

      if (typeof midia === 'number') {
        await route.fulfill({
          status: midia,
          json: {
            statusCode: midia,
            error: { code: 'NOT_FOUND', message: 'Arquivo indisponível' },
          },
        });

        return;
      }

      data = { expiraEm: new Date(Date.now() + 10 * 60_000).toISOString(), ...midia };
    } else if (daConversa) {
      const [, id, sufixo] = daConversa;

      if (!sufixo) {
        data = backend.conversas[id];
      } else if (sufixo === '/mensagens' && metodo === 'GET') {
        data = backend.pagina(id, url.searchParams.get('cursor'));
      } else if (sufixo === '/mensagens' && metodo === 'POST') {
        const corpo = request.postDataJSON();
        const fechada = Date.parse(backend.conversas[id].janelaAbertaAte) <= Date.now();

        backend.envios.push({ id, corpo });

        if (fechada || backend.janelaFechaNoEnvio) {
          const fim = new Date(Date.now() - HORA).toISOString();

          backend.conversas[id].janelaAbertaAte = fim;

          await route.fulfill({
            status: 422,
            json: {
              statusCode: 422,
              error: {
                code: 'JANELA_FECHADA',
                message:
                  'A janela de 24 horas desta conversa está fechada. Só é possível enviar um template aprovado.',
                details: { codigo: 'fora_da_janela', janelaAbertaAte: fim },
              },
            },
          });

          return;
        }

        const ehMidia = corpo.tipo === 'midia';
        const nova = mensagem({
          direcao: 'saida',
          tipo: ehMidia ? corpo.midia : 'texto',
          midia: ehMidia
            ? {
                arquivoId: corpo.arquivoId,
                mime: null,
                nome: corpo.nomeDoArquivo ?? null,
                disponivel: true,
              }
            : null,
          conteudo: ehMidia ? (corpo.legenda ?? null) : corpo.texto,
          statusEntrega: 'enviado',
          envioEstado: 'pendente',
          criadaEm: new Date().toISOString(),
        });

        backend.mensagens[id].push(nova);
        status = 201;

        data = {
          mensagemId: nova.id,
          envioEstado: 'pendente',
          statusEntrega: 'enviado',
          externalId: null,
          erroCodigo: null,
          erroMotivo: null,
        };
      } else if (sufixo === '/rascunho') {
        data = { rascunho: backend.rascunhos[id] ?? null };
      } else if (sufixo === '/historico') {
        data = { itens: backend.historico[id] ?? [] };
      } else if (sufixo === '/atribuir') {
        backend.atribuicoes.push(id);
        backend.conversas[id].responsavel = { id: user.id, nome: user.nome };

        backend.historico[id] = [
          ...(backend.historico[id] ?? []),
          {
            id: uuid(),
            tipo: 'atribuicao',
            criadoEm: new Date().toISOString(),
            nota: null,
            autor: { id: user.id, nome: user.nome },
            de: null,
            para: { id: user.id, nome: user.nome },
          },
        ];

        data = { conversaId: id, responsavelId: user.id, alterou: true };
      } else if (sufixo === '/transferir') {
        const corpo = request.postDataJSON();
        const destino = DESTINOS.find((item) => item.id === corpo.paraUsuarioId);

        backend.transferencias.push({ id, corpo });
        backend.conversas[id].responsavel = { id: destino.id, nome: destino.nome };

        backend.historico[id] = [
          ...(backend.historico[id] ?? []),
          {
            id: uuid(),
            tipo: 'transferencia',
            criadoEm: new Date().toISOString(),
            nota: corpo.nota ?? null,
            autor: { id: user.id, nome: user.nome },
            de: { id: user.id, nome: user.nome },
            para: { id: destino.id, nome: destino.nome },
          },
        ];

        data = { conversaId: id, responsavelId: destino.id, alterou: true };
      } else if (sufixo === '/lida') {
        backend.lidas.push(id);
        data = { marcada: true };
      }
    }

    await route.fulfill({ status, json: { statusCode: status, data } });
  });
}

/**
 * Servidor socket.io mínimo: abre o engine.io, aceita o namespace `/atendimento` e deixa o teste
 * emitir eventos. É o mesmo formato de pacote que o back manda.
 */
async function socketFalso(page) {
  let conexao = null;
  let aoConectar;
  const conectado = new Promise((resolve) => {
    aoConectar = resolve;
  });

  await page.routeWebSocket(/\/socket\.io\//, (ws) => {
    ws.send(
      `0${JSON.stringify({ sid: 'eio-1', upgrades: [], pingInterval: 25000, pingTimeout: 60000, maxPayload: 1000000 })}`,
    );

    ws.onMessage((pacote) => {
      if (typeof pacote === 'string' && pacote.startsWith('40/atendimento')) {
        conexao = ws;
        ws.send(`40/atendimento,${JSON.stringify({ sid: 'socket-1' })}`);
        aoConectar();
      }
    });
  });

  return {
    conectado: () => conectado,
    emitir(evento, dados) {
      conexao.send(`42/atendimento,${JSON.stringify([evento, dados])}`);
    },
    avisar(tipo, conversaId, extras = {}) {
      this.emitir('atendimento:conversa', {
        id: uuid(),
        tipo,
        conversaId,
        ...extras,
        em: new Date().toISOString(),
      });
    },
  };
}

const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

/**
 * @param {import('@playwright/test').Page} page
 * @param {((backend: object) => void) | { usuario?: object, pessoa?: string | null }} [preparar]
 *   Ajusta o backend falso antes da tela abrir, ou passa as opções de `criarBackend`.
 */
async function abrirInbox(page, preparar = () => {}) {
  const ajustar = typeof preparar === 'function' ? preparar : () => {};
  const backend = criarBackend(typeof preparar === 'function' ? {} : preparar);

  ajustar(backend);

  await mockApi(page, backend);

  await page.route('https://midia.test/**', (route) =>
    route.fulfill({ body: Buffer.from(PNG_BASE64, 'base64'), contentType: 'image/png' }),
  );

  const socket = await socketFalso(page);

  await page.goto('/atendimento/inbox');

  return { backend, socket };
}

test('abre a conversa com mensagens, transcrição, tiques e motivo do erro', async ({ page }) => {
  const { backend } = await abrirInbox(page);
  const lista = page.getByRole('list', { name: 'Conversas' });

  await expect(lista.getByRole('link')).toHaveCount(2);
  await expect(lista.getByRole('link').first()).toContainText('Ana Souza');

  await lista.getByRole('link', { name: /Ana Souza/ }).click();
  await expect(page).toHaveURL(new RegExp(`conversa=${ANA}`));

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  await expect(conversa.getByRole('heading', { name: 'Ana Souza' })).toBeVisible();
  await expect(conversa.getByText('Olá, tudo bem?')).toBeVisible();
  await expect(conversa.getByText('Quero saber o preço do plano anual.')).toBeVisible();
  await expect(conversa.locator('[data-tique="lido"]').first()).toBeVisible();

  await expect(
    conversa.getByText('Este número não recebe mensagens pelo WhatsApp', { exact: false }),
  ).toBeVisible();

  // Rolagem infinita para cima: a página mais antiga chega sozinha.
  await expect(conversa.getByText('Mensagem antiga')).toBeVisible();
  await expect(conversa.getByText('Início da conversa')).toBeVisible();

  await expect.poll(() => backend.lidas).toContain(ANA);
});

test('mensagem nova chega sem recarregar e os tiques mudam pelo socket', async ({ page }) => {
  const { backend, socket } = await abrirInbox(page);

  await socket.conectado();
  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  await expect(conversa.getByText('Olá, tudo bem?')).toBeVisible();

  await page.evaluate(() => {
    window.__semRecarregar = true;
  });

  // Mensagem do cliente chegando.
  const nova = mensagem({
    direcao: 'entrada',
    conteudo: 'Pode mandar o boleto?',
    criadaEm: new Date().toISOString(),
  });

  backend.mensagens[ANA].push(nova);
  socket.avisar('mensagem', ANA, { mensagemId: nova.id });
  await expect(conversa.getByText('Pode mandar o boleto?')).toBeVisible();

  // Resposta do atendente: sai pendente (relógio) e os tiques chegam pelo aviso `status`.
  await conversa.getByLabel('Resposta').fill('Mando sim!');
  await conversa.getByRole('button', { name: 'Enviar' }).click();
  await expect(conversa.getByLabel('Resposta')).toHaveValue('');

  const enviada = conversa.locator('li[data-mensagem-id]', { hasText: 'Mando sim!' });

  await expect(enviada).toHaveAttribute('data-tique', 'pendente');
  expect(backend.envios.at(-1)).toEqual({ id: ANA, corpo: { tipo: 'texto', texto: 'Mando sim!' } });

  const gravada = backend.mensagens[ANA].at(-1);

  gravada.envioEstado = 'enviado';
  gravada.statusEntrega = 'entregue';
  socket.avisar('status', ANA, { mensagemId: gravada.id });
  await expect(enviada).toHaveAttribute('data-tique', 'entregue');
  await expect(enviada.getByText('Entregue')).toBeAttached();

  gravada.statusEntrega = 'lido';
  socket.avisar('status', ANA, { mensagemId: gravada.id });
  await expect(enviada).toHaveAttribute('data-tique', 'lido');

  expect(await page.evaluate(() => window.__semRecarregar)).toBe(true);
});

test('fora da janela de 24 h o texto livre fica bloqueado, com o caminho para template', async ({
  page,
}) => {
  const { backend } = await abrirInbox(page);

  await page.getByRole('link', { name: /Bruno Lima/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${BRUNO}"]`);

  await expect(conversa.getByText('O cliente não escreve há mais de 24 horas')).toBeVisible();
  await expect(conversa.getByLabel('Resposta')).toBeDisabled();
  await expect(conversa.getByRole('button', { name: 'Enviar', exact: true })).toBeDisabled();
  await expect(conversa.getByRole('button', { name: 'Enviar mensagem aprovada' })).toBeEnabled();
  expect(backend.envios).toHaveLength(0);

  // A janela fechou no back depois que a tela abriu: o 422 trava o campo na hora.
  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const ana = page.locator(`[data-conversa-aberta="${ANA}"]`);

  backend.janelaFechaNoEnvio = true;
  await ana.getByLabel('Resposta').fill('Ainda dá tempo?');
  await ana.getByRole('button', { name: 'Enviar' }).click();
  await expect(ana.getByText('O cliente não escreve há mais de 24 horas')).toBeVisible();
  await expect(ana.getByLabel('Resposta')).toBeDisabled();
});

test('no celular mostra uma coluna por vez', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await abrirInbox(page);

  const lista = page.getByRole('list', { name: 'Conversas' });

  await lista.getByRole('link', { name: /Ana Souza/ }).click();
  await expect(page.getByText('Olá, tudo bem?')).toBeVisible();
  await expect(lista).toBeHidden();

  await page.getByRole('link', { name: 'Voltar às conversas' }).click();
  await expect(lista).toBeVisible();
});

test('os filtros mostram a contagem, trocam a lista pela URL e atualizam pelo socket', async ({
  page,
}) => {
  // O Bruno já está com o bot (autopiloto); a Ana transbordou para a equipe.
  const { backend, socket } = await abrirInbox(page, (dados) => {
    dados.conversas[BRUNO].modoIa = 'autopilot';

    dados.conversas[ANA].transbordo = {
      desde: new Date().toISOString(),
      gatilho: 'pedido_do_cliente',
      motivo: 'pedido_do_cliente',
      termo: 'atendente',
    };
  });
  const lista = page.getByRole('list', { name: 'Conversas' });
  const chip = (nome) => page.getByRole('button', { name: new RegExp(nome) });

  await socket.conectado();

  await expect(lista.getByRole('link')).toHaveCount(2);
  await expect(chip('Minhas')).toContainText('0');
  await expect(chip('Sem responsável')).toContainText('2');
  await expect(chip('Esperando a equipe')).toContainText('1');
  // Os demais filtros ficam no botão "Filtros".
  await page.getByRole('button', { name: /^Filtros/ }).click();
  await expect(chip('Com bot')).toContainText('1');
  await expect(chip('Encerradas')).toContainText('0');

  // Com bot: a URL leva o filtro, o chip fica marcado e a lista é só a do bot.
  await chip('Com bot').click();
  await expect(page).toHaveURL(/filtro=com_bot/);
  await expect(chip('Com bot')).toHaveAttribute('aria-pressed', 'true');
  await expect(lista.getByRole('link')).toHaveCount(1);
  await expect(lista.getByRole('link').first()).toContainText('Bruno Lima');

  // A Ana volta para o bot: o aviso de conversa atualiza a contagem e a lista, sem recarregar.
  backend.conversas[ANA].modoIa = 'autopilot';
  backend.conversas[ANA].transbordo = null;
  socket.avisar('conversa', ANA);
  await expect(chip('Com bot')).toContainText('2');
  await expect(lista.getByRole('link')).toHaveCount(2);

  // Clicar no chip marcado desmarca e tira o filtro da URL.
  await chip('Com bot').click();
  await expect(page).not.toHaveURL(/filtro=/);
  await expect(chip('Com bot')).toHaveAttribute('aria-pressed', 'false');

  // Sem responsável: a lista muda pelo filtro, a conversa aberta fica no link.
  await page.keyboard.press('Escape');
  await chip('Sem responsável').click();
  await expect(page).toHaveURL(/filtro=sem_dono/);
  await expect(lista.getByRole('link')).toHaveCount(2);

  // Encerradas: nenhuma hoje, a lista vazia aparece.
  await page.getByRole('button', { name: /^Filtros/ }).click();
  await chip('Encerradas').click();
  await expect(page).toHaveURL(/filtro=encerradas/);
  await expect(page.getByText('Nenhuma conversa ainda')).toBeVisible();
});

test('pega a conversa sem dono com "Atribuir a mim" e o evento aparece na conversa', async ({
  page,
}) => {
  const { backend } = await abrirInbox(page);

  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  await expect(conversa.getByText('Sem responsável')).toBeVisible();
  await conversa.getByRole('button', { name: 'Atribuir a mim' }).click();

  await expect(conversa.getByText('Olívia Operadora pegou a conversa')).toBeVisible();
  await expect(conversa.getByRole('button', { name: 'Atribuir a mim' })).toHaveCount(0);
  expect(backend.atribuicoes).toEqual([ANA]);
});

test('o transbordo para a equipe aparece no histórico com o termo', async ({ page }) => {
  const { backend } = await abrirInbox(page);
  const item = (gatilho, termo) => ({
    id: uuid(),
    tipo: 'transbordo',
    criadoEm: new Date().toISOString(),
    nota: null,
    autor: null,
    de: null,
    para: null,
    transbordo: { gatilho, motivo: gatilho, termo },
  });

  backend.historico[ANA] = [item('palavra_de_risco', 'procon'), item('gatilho_novo', null)];

  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);
  const eventos = conversa.locator('[data-evento="transbordo"]');

  await expect(eventos).toHaveCount(2);

  await expect(eventos.first()).toContainText(
    'Palavra de risco levou a conversa para a equipe: procon',
  );

  // Gatilho que a tela ainda não conhece cai no texto da regra, nunca em branco.
  await expect(eventos.last()).toContainText('O bot passou a conversa para a equipe');
});

test('transfere a conversa com nota e vê o evento na linha do tempo', async ({ page }) => {
  const { backend } = await abrirInbox(page);

  backend.conversas[ANA].responsavel = { id: user.id, nome: user.nome };

  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  await expect(conversa.getByRole('button', { name: 'Atribuir a mim' })).toHaveCount(0);
  await conversa.getByRole('button', { name: 'Transferir' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Transferir conversa' });

  await expect(dialogo.getByRole('button', { name: 'Transferir conversa' })).toBeDisabled();

  // A própria pessoa (responsável) não é destino.
  await expect(dialogo.getByRole('option', { name: 'Olívia Operadora' })).toHaveCount(0);
  await dialogo.getByLabel('Transferir para').selectOption({ label: 'Beltrano Santos' });
  await dialogo.getByLabel('Nota (opcional)').fill('Cliente quer proposta anual');
  await dialogo.getByRole('button', { name: 'Transferir conversa' }).click();

  await expect(dialogo).toBeHidden();

  await expect(
    conversa.getByText('Olívia Operadora transferiu para Beltrano Santos', { exact: false }),
  ).toBeVisible();

  await expect(conversa.getByText('Cliente quer proposta anual')).toBeVisible();
  await expect(conversa.getByText('Responsável: Beltrano Santos')).toBeVisible();

  expect(backend.transferencias).toEqual([
    { id: ANA, corpo: { paraUsuarioId: 'u2', nota: 'Cliente quer proposta anual' } },
  ]);
});

/** Dispara o Ctrl/⌘+V de um arquivo no campo de resposta (o que o navegador faz com uma captura). */
function colarArquivo(campo, { nome, tipo, base64 }) {
  return campo.evaluate(
    (el, arquivo) => {
      const bytes = Uint8Array.from(atob(arquivo.base64), (c) => c.charCodeAt(0));
      const dados = new DataTransfer();

      dados.items.add(new File([bytes], arquivo.nome, { type: arquivo.tipo }));

      el.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData: dados, bubbles: true, cancelable: true }),
      );
    },
    { nome, tipo, base64 },
  );
}

test('colar uma imagem abre a prévia e envia em dois passos', async ({ page }) => {
  const { backend } = await abrirInbox(page);

  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  await colarArquivo(conversa.getByLabel('Resposta'), {
    nome: 'captura.png',
    tipo: 'image/png',
    base64: PNG_BASE64,
  });

  const previa = conversa.getByRole('region', { name: 'Anexo para enviar' });

  await expect(previa).toBeVisible();
  await expect(previa.getByText('captura.png', { exact: true })).toBeVisible();
  await expect(previa.getByText(/Imagem · \d+ B/)).toBeVisible();
  await expect(previa.getByRole('img', { name: 'captura.png' })).toBeVisible();
  expect(backend.uploads).toHaveLength(0);

  await previa.getByLabel('Legenda (opcional)').fill('Segue a captura');
  await previa.getByRole('button', { name: 'Enviar arquivo' }).click();

  await expect(previa).toBeHidden();
  expect(backend.uploads).toHaveLength(1);
  expect(backend.uploads[0]).toMatchObject({ id: ANA, mime: 'image/png', nome: 'captura.png' });
  expect(backend.envios).toHaveLength(1);

  expect(backend.envios[0].corpo).toEqual({
    tipo: 'midia',
    midia: 'imagem',
    arquivoId: backend.uploads[0].arquivoId,
    legenda: 'Segue a captura',
  });

  const enviada = conversa.locator('[data-mensagem-id][data-tique="pendente"]');

  await expect(enviada).toBeVisible();
  await expect(enviada.getByText('Segue a captura')).toBeVisible();
});

test('escolher arquivo de tipo ou tamanho inválido mostra o erro e não envia', async ({ page }) => {
  const { backend } = await abrirInbox(page);

  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);
  const seletor = conversa.locator('[data-seletor-de-anexo]');

  await seletor.setInputFiles({
    name: 'anim.gif',
    mimeType: 'image/gif',
    buffer: Buffer.from('GIF89a'),
  });

  await expect(conversa.getByText(/Tipo de arquivo não aceito/)).toBeVisible();

  await seletor.setInputFiles({
    name: 'grande.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
  });

  await expect(conversa.getByText('Imagem acima do limite de 5 MB.')).toBeVisible();
  await expect(conversa.getByRole('region', { name: 'Anexo para enviar' })).toBeHidden();

  // Um PDF válido abre a prévia com nome e tamanho, e Cancelar descarta sem enviar.
  await seletor.setInputFiles({
    name: 'proposta.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.alloc(2048),
  });

  const previa = conversa.getByRole('region', { name: 'Anexo para enviar' });

  await expect(previa.getByText('proposta.pdf')).toBeVisible();
  await expect(previa.getByText('Documento · 2 KB')).toBeVisible();
  await previa.getByRole('button', { name: 'Cancelar', exact: true }).last().click();
  await expect(previa).toBeHidden();
  expect(backend.uploads).toHaveLength(0);
  expect(backend.envios).toHaveLength(0);
});

test('arrastar um arquivo sobre a conversa abre a prévia', async ({ page }) => {
  await abrirInbox(page);
  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);
  const dados = await page.evaluateHandle(() => {
    const dt = new DataTransfer();

    dt.items.add(new File([new Uint8Array(10)], 'ligacao.mp3', { type: 'audio/mpeg' }));

    return dt;
  });

  const arrastar = (tipo) =>
    conversa.evaluate(
      (el, [evento, dt]) =>
        el.dispatchEvent(
          new DragEvent(evento, { dataTransfer: dt, bubbles: true, cancelable: true }),
        ),
      [tipo, dados],
    );

  await arrastar('dragenter');
  await expect(conversa.getByText('Solte o arquivo para anexar')).toBeVisible();
  await arrastar('drop');

  const previa = conversa.getByRole('region', { name: 'Anexo para enviar' });

  await expect(previa.getByText('ligacao.mp3')).toBeVisible();
  await expect(previa.getByText('Áudio é enviado sem legenda.')).toBeVisible();
  await expect(conversa.getByText('Solte o arquivo para anexar')).toBeHidden();
});

test('janela fechada no envio do anexo trava o campo como no texto', async ({ page }) => {
  const { backend } = await abrirInbox(page);

  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  backend.janelaFechaNoEnvio = true;

  await colarArquivo(conversa.getByLabel('Resposta'), {
    nome: 'tarde.png',
    tipo: 'image/png',
    base64: PNG_BASE64,
  });

  await conversa.getByRole('button', { name: 'Enviar arquivo' }).click();

  await expect(conversa.getByText('O cliente não escreve há mais de 24 horas')).toBeVisible();
  await expect(conversa.getByLabel('Resposta')).toBeDisabled();
  await expect(conversa.getByRole('region', { name: 'Anexo para enviar' })).toBeHidden();
  await expect(conversa.getByRole('button', { name: 'Anexar arquivo' })).toBeDisabled();
});

test('mídia recebida mostra miniatura, player, link e arquivo indisponível', async ({ page }) => {
  const ids = {};

  const { backend } = await abrirInbox(page, (b) => {
    const base = Date.now() - 1000;
    const nova = (chave, campos) => {
      const m = mensagem({
        direcao: 'entrada',
        criadaEm: new Date(base + Object.keys(ids).length).toISOString(),
        ...campos,
      });

      ids[chave] = m.id;
      b.mensagens[ANA].push(m);

      return m;
    };
    const midia = (mime, nome) => ({ arquivoId: uuid(), mime, nome, disponivel: true });

    nova('foto', { tipo: 'imagem', midia: midia('image/png', 'foto.png') });
    nova('pdf', { tipo: 'documento', midia: midia('application/pdf', 'contrato.pdf') });
    nova('sumiu', { tipo: 'imagem', midia: midia('image/png', null) });

    b.midias[ids.foto] = {
      url: 'https://midia.test/foto.png',
      mime: 'image/png',
      nome: 'foto.png',
      tamanho: 100,
    };

    b.midias[ids.pdf] = {
      url: 'https://midia.test/contrato.pdf',
      mime: 'application/pdf',
      nome: 'contrato.pdf',
      tamanho: 2.5 * 1024 * 1024,
    };

    b.midias[ids.sumiu] = 410;
  });

  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);
  const foto = conversa.locator(`[data-mensagem-id="${ids.foto}"]`);

  const miniatura = foto.getByRole('img', { name: 'foto.png' });

  await expect(miniatura).toBeVisible();
  await expect(miniatura).toHaveAttribute('src', 'https://midia.test/foto.png');

  await foto.getByRole('button', { name: /Abrir imagem/ }).click();
  await expect(page.getByRole('dialog').getByRole('img', { name: 'foto.png' })).toBeVisible();
  await page.keyboard.press('Escape');

  const pdf = conversa.locator(`[data-mensagem-id="${ids.pdf}"]`);

  await expect(pdf.getByRole('link', { name: /Abrir arquivo/ })).toHaveAttribute(
    'href',
    'https://midia.test/contrato.pdf',
  );

  await expect(pdf.getByText('2,5 MB')).toBeVisible();

  // A mídia só é buscada quando a bolha aparece: a última mensagem pode estar abaixo da dobra.
  await conversa.locator(`[data-mensagem-id="${ids.sumiu}"]`).scrollIntoViewIfNeeded();

  await expect(
    conversa.locator(`[data-mensagem-id="${ids.sumiu}"]`).getByText('Arquivo indisponível'),
  ).toBeVisible();

  expect(backend.pedidosDeMidia).toEqual(expect.arrayContaining([ids.foto, ids.pdf, ids.sumiu]));
});

test('com pessoa ligada e CRM, "Abrir ficha" abre a ficha por cima e fechar volta à conversa', async ({
  page,
}) => {
  await abrirInbox(page, { usuario: userComCrm, pessoa: PESSOA_ANA });

  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  await expect(conversa.getByRole('heading', { name: 'Ana Souza' })).toBeVisible();
  // A ficha fica no painel da pessoa.
  await page.getByRole('button', { name: 'Abrir painel da pessoa' }).click();
  await page.getByRole('link', { name: 'Abrir ficha de Ana Souza' }).click();

  await expect(page).toHaveURL(
    new RegExp(`/atendimento/inbox/leads/${PESSOA_ANA}\\?conversa=${ANA}`),
  );

  const ficha = page.getByRole('dialog');

  await expect(ficha.getByText('Ana Souza').first()).toBeVisible();
  // A conversa continua montada atrás da ficha: nada se perde.
  await expect(conversa.getByText('Olá, tudo bem?')).toBeAttached();
  // A gaveta da pessoa sai de cena: dois painéis modais juntos engoliam o clique em "Fechar".
  await expect(page.locator('[data-painel-lateral="gaveta"]')).toHaveCount(0);

  await ficha.getByRole('button', { name: 'Fechar' }).click();

  await expect(page).toHaveURL(new RegExp(`/atendimento/inbox\\?conversa=${ANA}$`));
  await expect(conversa.getByText('Olá, tudo bem?')).toBeVisible();
  // Nada fica preso por cima: a tela responde e a gaveta abre de novo.
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Abrir painel da pessoa' })).toBeFocused();
  await page.getByRole('button', { name: 'Abrir painel da pessoa' }).click();
  await expect(page.locator('[data-painel-lateral="gaveta"]')).toBeVisible();
});

test('sem pessoa ligada, o atalho "Abrir ficha" não aparece', async ({ page }) => {
  await abrirInbox(page, { usuario: userComCrm });

  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  await expect(conversa.getByRole('heading', { name: 'Ana Souza' })).toBeVisible();
  await expect(conversa.getByRole('link', { name: /Abrir ficha/ })).toHaveCount(0);
});

test('sem o módulo CRM na sessão, o atalho não aparece mesmo com pessoa ligada', async ({
  page,
}) => {
  await abrirInbox(page, { pessoa: PESSOA_ANA });

  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  await expect(conversa.getByRole('heading', { name: 'Ana Souza' })).toBeVisible();
  await expect(conversa.getByRole('link', { name: /Abrir ficha/ })).toHaveCount(0);
});

test('troca a etapa da oportunidade pela lista, sem abrir a conversa; erro desfaz', async ({
  page,
}) => {
  const backend = criarBackend();

  Object.assign(backend.conversas[ANA], {
    pessoa: { id: PESSOA_ANA, nome: 'Ana Souza', situacao: 'ativa' },
    oportunidade: {
      oportunidadeId: OPORTUNIDADE_ANA,
      pipelineId: PIPELINE,
      pipelineNome: 'Vendas',
      etapaId: 'novo',
      etapaNome: 'Novo',
      valor: 1500,
      moeda: 'BRL',
    },
  });

  await mockApi(page, backend);
  await socketFalso(page);
  await page.goto('/atendimento/inbox');

  const linha = page.locator('li', { has: page.locator(`[data-conversa-id="${ANA}"]`) });
  const chip = linha.getByRole('button', { name: /Etapa: Novo/ });

  await expect(chip).toBeVisible();
  await expect(linha).toContainText(/R\$\s1\.500,00/);
  // Bruno não tem venda: sem chip.
  await expect(page.getByRole('button', { name: /Etapa:/ })).toHaveCount(1);

  // Pelo teclado: abre o menu, escolhe a etapa e a conversa continua fechada.
  await chip.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem')).toHaveText(['Novo', 'Proposta']);
  await page.getByRole('menuitem', { name: 'Proposta' }).click();

  await expect(linha.getByRole('button', { name: /Etapa: Proposta/ })).toBeVisible();
  await expect(page).not.toHaveURL(/conversa=/);
  expect(backend.trocas).toEqual(['proposta']);

  // O back recusa: a etapa volta e avisa.
  backend.recusarTroca = true;
  await linha.getByRole('button', { name: /Etapa: Proposta/ }).click();
  await page.getByRole('menuitem', { name: 'Novo' }).click();

  await expect(
    page.getByRole('status').filter({ hasText: 'Não foi possível trocar' }),
  ).toBeVisible();

  await expect(linha.getByRole('button', { name: /Etapa: Proposta/ })).toBeVisible();
  await expect(page).not.toHaveURL(/conversa=/);
});

test('J e K trocam de conversa sem o mouse', async ({ page }) => {
  await abrirInbox(page);
  await expect(page.getByRole('link', { name: /Ana Souza/ })).toBeVisible();

  // A lista vai da conversa mais recente para a mais antiga: Ana, depois Bruno.
  await page.keyboard.press('j');
  await expect(page).toHaveURL(new RegExp(`conversa=${ANA}`));

  await page.keyboard.press('j');
  await expect(page).toHaveURL(new RegExp(`conversa=${BRUNO}`));
  await expect(page.locator(`[data-conversa-aberta="${BRUNO}"]`)).toBeVisible();

  await page.keyboard.press('k');
  await expect(page).toHaveURL(new RegExp(`conversa=${ANA}`));
});

test('J dentro do campo de resposta digita "j" e não troca de conversa', async ({ page }) => {
  await abrirInbox(page);
  await page.getByRole('link', { name: /Ana Souza/ }).click();
  await expect(page).toHaveURL(new RegExp(`conversa=${ANA}`));

  const resposta = page.locator(`[data-conversa-aberta="${ANA}"]`).getByLabel('Resposta');

  await expect(resposta).toBeVisible();
  await resposta.click();
  await page.keyboard.press('j');
  await expect(resposta).toHaveValue('j');
  await expect(page).toHaveURL(new RegExp(`conversa=${ANA}`));
});

test('⌘E foca o campo de resposta e ⌘↵ envia o texto digitado', async ({ page }) => {
  const { backend } = await abrirInbox(page);

  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  await expect(conversa.getByLabel('Resposta')).toBeVisible();

  await page.keyboard.press('ControlOrMeta+e');
  await expect(conversa.getByLabel('Resposta')).toBeFocused();

  await page.keyboard.type('Envio pelo teclado');
  await page.keyboard.press('ControlOrMeta+Enter');
  await expect(conversa.getByLabel('Resposta')).toHaveValue('');

  expect(backend.envios.at(-1)).toEqual({
    id: ANA,
    corpo: { tipo: 'texto', texto: 'Envio pelo teclado' },
  });
});

test('⌘/ abre a lista de atalhos, que fecha com Escape e não trava o J', async ({ page }) => {
  await abrirInbox(page);
  await page.getByRole('link', { name: /Ana Souza/ }).click();
  await expect(page.locator(`[data-conversa-aberta="${ANA}"]`)).toBeVisible();

  await page.keyboard.press('ControlOrMeta+/');

  const lista = page.getByRole('dialog', { name: 'Atalhos de Conversas' });

  await expect(lista).toBeVisible();
  await expect(lista.getByText('Próxima conversa')).toBeVisible();
  await expect(lista.getByText('Ir para o campo de resposta')).toBeVisible();

  // Com o diálogo aberto, J não troca de conversa.
  await page.keyboard.press('j');
  await expect(page).toHaveURL(new RegExp(`conversa=${ANA}`));

  await page.keyboard.press('Escape');
  await expect(lista).toBeHidden();
});

test('com o diálogo de transferência aberto, J, ⌘E e ⌘/ não disparam', async ({ page }) => {
  const { backend } = await abrirInbox(page);

  backend.conversas[ANA].responsavel = { id: user.id, nome: user.nome };

  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  await conversa.getByRole('button', { name: 'Transferir' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Transferir conversa' });

  await expect(dialogo).toBeVisible();

  await page.keyboard.press('j');
  await page.keyboard.press('ControlOrMeta+e');
  await page.keyboard.press('ControlOrMeta+/');

  await expect(page).toHaveURL(new RegExp(`conversa=${ANA}`));
  await expect(conversa.getByLabel('Resposta')).not.toBeFocused();
  await expect(page.getByRole('dialog', { name: 'Atalhos de Conversas' })).toHaveCount(0);
  await expect(dialogo).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
});

test('o botão Atalhos abre a mesma lista', async ({ page }) => {
  await abrirInbox(page);

  await page.getByRole('button', { name: 'Avisos' }).click();
  await page.getByRole('button', { name: 'Atalhos' }).click();
  await expect(page.getByRole('dialog', { name: 'Atalhos de Conversas' })).toBeVisible();
});

test('⌘K continua abrindo a paleta de comandos dentro do inbox', async ({ page }) => {
  await abrirInbox(page);
  await expect(page.getByRole('link', { name: /Ana Souza/ })).toBeVisible();

  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.locator('[data-command-palette]')).toBeVisible();
});

const TEXTO_DO_BOT = 'O plano anual sai por R$ 990.';

/** Deixa um rascunho pendente do bot na conversa, como o orquestrador em `shadow`. */
function comRascunho(backend, conversaId = ANA, texto = TEXTO_DO_BOT) {
  const rascunho = {
    id: uuid(),
    conversaId,
    rodadaId: uuid(),
    estado: 'pendente',
    texto,
    textoEditado: null,
    motivo: null,
    criadoEm: new Date().toISOString(),
    decididoEm: null,
    decididoPor: null,
    mensagemId: null,
  };

  backend.rascunhos[conversaId] = rascunho;
  backend.conversas[conversaId].rascunhoPendenteId = rascunho.id;

  return rascunho;
}

/** Abre o inbox com um rascunho na conversa da Ana e já dentro dela. */
async function abrirRascunho(page, preparar = () => {}, opcoes = {}) {
  const backend = criarBackend(opcoes);
  const rascunho = comRascunho(backend);

  preparar(backend);
  await mockApi(page, backend);

  const socket = await socketFalso(page);

  await page.goto(`/atendimento/inbox?conversa=${ANA}`);

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);
  const painel = conversa.getByRole('region', { name: 'Rascunho do bot' });

  await expect(painel).toBeVisible();

  return { backend, socket, conversa, painel, rascunho };
}

const aviso = (page, texto) => page.getByRole('status').filter({ hasText: texto });

test('rascunho aprovado pelo inbox sai para o cliente', async ({ page }) => {
  const { backend, socket, conversa, painel, rascunho } = await abrirRascunho(page);
  const fila = page.getByRole('button', { name: /Aguardando aprovação/ });
  const abrirFiltros = () => page.getByRole('button', { name: /^Filtros/ }).click();

  await socket.conectado();
  await expect(painel.getByText(TEXTO_DO_BOT)).toBeVisible();
  await abrirFiltros();
  await expect(fila).toContainText('1');
  await page.keyboard.press('Escape');
  expect(backend.decisoes).toHaveLength(0);

  await painel.getByRole('button', { name: 'Aprovar' }).click();

  await expect(painel).toHaveCount(0);
  await expect(aviso(page, 'Rascunho aprovado e enviado.')).toBeVisible();
  await abrirFiltros();
  await expect(fila).toContainText('0');
  await page.keyboard.press('Escape');

  expect(backend.decisoes).toEqual([
    { id: ANA, rascunhoId: rascunho.id, acao: 'aprovar', corpo: {} },
  ]);

  const enviada = conversa.locator('li[data-mensagem-id]', { hasText: TEXTO_DO_BOT });

  await expect(enviada).toHaveAttribute('data-tique', 'pendente');

  const gravada = backend.mensagens[ANA].at(-1);

  gravada.envioEstado = 'enviado';
  gravada.statusEntrega = 'entregue';
  socket.avisar('status', ANA, { mensagemId: gravada.id });
  await expect(enviada).toHaveAttribute('data-tique', 'entregue');
});

test('A não aprova durante a digitação nem com diálogo aberto; fora disso, aprova', async ({
  page,
}) => {
  const { backend, conversa, painel } = await abrirRascunho(page);
  const resposta = conversa.getByLabel('Resposta');

  await resposta.click();
  await page.keyboard.press('a');
  await page.keyboard.press('e');
  await page.keyboard.press('u');
  await expect(resposta).toHaveValue('aeu');

  await page.keyboard.press('ControlOrMeta+/');

  const atalhos = page.getByRole('dialog', { name: 'Atalhos de Conversas' });

  await expect(atalhos.getByText('Aprovar o rascunho')).toBeVisible();
  await page.keyboard.press('a');
  await page.keyboard.press('u');
  await page.keyboard.press('Escape');
  await expect(atalhos).toBeHidden();
  expect(backend.decisoes).toHaveLength(0);

  await painel.getByRole('heading', { name: 'Rascunho do bot' }).click();
  await page.keyboard.press('a');
  await expect(painel).toHaveCount(0);
  expect(backend.decisoes.map((item) => item.acao)).toEqual(['aprovar']);
});

test('E edita o rascunho e ⌘↵ envia o texto editado; Escape cancela', async ({ page }) => {
  const { backend, conversa, painel } = await abrirRascunho(page);
  const campo = painel.getByLabel('Texto do rascunho');

  await page.keyboard.press('e');
  await expect(campo).toBeFocused();
  await expect(campo).toHaveValue(TEXTO_DO_BOT);
  await page.keyboard.press('Escape');
  await expect(campo).toHaveCount(0);

  await page.keyboard.press('e');
  await campo.fill('O plano anual sai por R$ 990, em até 10 vezes.');
  await page.keyboard.press('ControlOrMeta+Enter');

  await expect(painel).toHaveCount(0);
  await expect(conversa.getByRole('log').getByText('em até 10 vezes')).toBeVisible();

  expect(backend.decisoes.map(({ acao, corpo }) => ({ acao, corpo }))).toEqual([
    { acao: 'editar', corpo: { texto: 'O plano anual sai por R$ 990, em até 10 vezes.' } },
  ]);
});

test('U assume: nada é enviado e o campo de resposta recebe o foco', async ({ page }) => {
  const { backend, conversa, painel } = await abrirRascunho(page);
  const antes = backend.mensagens[ANA].length;

  await page.keyboard.press('u');

  await expect(painel).toHaveCount(0);
  await expect(conversa.getByLabel('Resposta')).toBeFocused();
  expect(backend.decisoes.map((item) => item.acao)).toEqual(['assumir']);
  expect(backend.mensagens[ANA]).toHaveLength(antes);
});

for (const [codigo, texto] of [
  ['rascunho_ja_decidido', 'já foi decidido por outra pessoa'],
  ['rascunho_obsoleto', 'ficou desatualizado'],
]) {
  test(`409 ${codigo}: avisa e o painel sai`, async ({ page }) => {
    const { backend, painel } = await abrirRascunho(page);

    backend.recusaDoRascunho = {
      status: 409,
      code: 'RESOURCE_CONFLICT',
      details: { codigo },
      aplicar: () => delete backend.rascunhos[ANA],
    };

    await painel.getByRole('button', { name: 'Aprovar' }).click();

    await expect(aviso(page, texto)).toBeVisible();
    await expect(painel).toHaveCount(0);
  });
}

test('409 rascunho_sem_texto abre a edição em branco', async ({ page }) => {
  const { backend, painel } = await abrirRascunho(page);

  backend.recusaDoRascunho = {
    status: 409,
    code: 'RESOURCE_CONFLICT',
    details: { codigo: 'rascunho_sem_texto' },
    aplicar: () => {
      backend.rascunhos[ANA] = { ...backend.rascunhos[ANA], texto: null };
    },
  };

  await painel.getByRole('button', { name: 'Aprovar' }).click();

  await expect(aviso(page, 'Edite antes de enviar')).toBeVisible();
  await expect(painel.getByLabel('Texto do rascunho')).toHaveValue('');
  await expect(painel.getByRole('button', { name: 'Enviar edição' })).toBeDisabled();
});

test('422 janela fechada: o rascunho fica, só dá para assumir', async ({ page }) => {
  const { backend, painel } = await abrirRascunho(page);
  const fim = new Date(Date.now() - HORA).toISOString();

  backend.recusaDoRascunho = {
    status: 422,
    code: 'JANELA_FECHADA',
    details: { codigo: 'fora_da_janela', janelaAbertaAte: fim },
    aplicar: () => {
      backend.conversas[ANA].janelaAbertaAte = fim;
    },
  };

  await painel.getByRole('button', { name: 'Aprovar' }).click();

  await expect(painel.getByText('este rascunho não pode ser enviado')).toBeVisible();
  await expect(painel.getByRole('button', { name: 'Aprovar' })).toBeDisabled();
  await expect(painel.getByRole('button', { name: 'Editar' })).toBeDisabled();
  await expect(painel.getByRole('button', { name: 'Assumir' })).toBeEnabled();

  await page.keyboard.press('a');
  expect(backend.decisoes).toHaveLength(1);
});

test('MASTER lê o rascunho, mas não decide', async ({ page }) => {
  const { backend, painel } = await abrirRascunho(page, () => {}, {
    usuario: { ...user, role: 'MASTER' },
  });

  await expect(painel.getByText(TEXTO_DO_BOT)).toBeVisible();
  await expect(painel.getByText('não decide por ele')).toBeVisible();
  await expect(painel.getByRole('button')).toHaveCount(0);

  await page.keyboard.press('a');
  await page.keyboard.press('e');
  await page.keyboard.press('u');
  await expect(painel.getByRole('textbox')).toHaveCount(0);
  expect(backend.decisoes).toHaveLength(0);
});

test('o aviso `rascunho` troca o painel sem perder o texto que está em edição', async ({
  page,
}) => {
  const { backend, socket, painel } = await abrirRascunho(page);

  await socket.conectado();
  await painel.getByRole('button', { name: 'Editar' }).click();
  await painel.getByLabel('Texto do rascunho').fill('Minha versão');

  comRascunho(backend, ANA, 'Resposta nova do bot.');
  socket.avisar('rascunho', ANA, { rascunhoId: backend.rascunhos[ANA].id });

  await expect(painel.getByText('não está mais pendente')).toBeVisible();
  await expect(painel.getByLabel('Texto do rascunho')).toHaveValue('Minha versão');
  await expect(painel.getByRole('button', { name: 'Enviar edição' })).toHaveCount(0);

  await painel.getByRole('button', { name: 'Descartar meu texto' }).click();
  await expect(painel.getByText('Resposta nova do bot.')).toBeVisible();
  expect(backend.decisoes).toHaveLength(0);
});

test('a fila "Aguardando aprovação" filtra a lista e o contador segue o socket', async ({
  page,
}) => {
  const { backend, socket } = await abrirInbox(page);
  const lista = page.getByRole('list', { name: 'Conversas' });
  const fila = page.getByRole('button', { name: /Aguardando aprovação/ });
  const abrirFiltros = () => page.getByRole('button', { name: /^Filtros/ }).click();

  await socket.conectado();
  await abrirFiltros();
  await expect(fila).toContainText('0');
  await expect(lista.getByRole('link')).toHaveCount(2);

  comRascunho(backend, BRUNO);
  socket.avisar('rascunho', BRUNO, { rascunhoId: backend.rascunhos[BRUNO].id });
  await expect(fila).toContainText('1');

  await fila.click();
  await expect(page).toHaveURL(/filtro=aguardando_aprovacao/);
  await expect(fila).toHaveAttribute('aria-pressed', 'true');
  await expect(lista.getByRole('link')).toHaveCount(1);
  await expect(lista.getByRole('link').first()).toContainText('Bruno Lima');
});

test('rascunho vencido (prazo estourado) continua na fila e ainda pode ser aprovado', async ({
  page,
}) => {
  const { backend, painel, rascunho } = await abrirRascunho(page, (backend) => {
    backend.rascunhos[ANA].estado = 'vencido';
  });
  const fila = page.getByRole('button', { name: /Aguardando aprovação/ });
  const abrirFiltros = () => page.getByRole('button', { name: /^Filtros/ }).click();

  await expect(painel.getByText(TEXTO_DO_BOT)).toBeVisible();
  await abrirFiltros();
  await expect(fila).toContainText('1');
  await page.keyboard.press('Escape');
  await expect(painel.getByRole('button', { name: 'Editar' })).toBeEnabled();
  await expect(painel.getByRole('button', { name: 'Assumir' })).toBeEnabled();

  await painel.getByRole('button', { name: 'Aprovar' }).click();

  await expect(painel).toHaveCount(0);
  await abrirFiltros();
  await expect(fila).toContainText('0');

  expect(backend.decisoes).toEqual([
    { id: ANA, rascunhoId: rascunho.id, acao: 'aprovar', corpo: {} },
  ]);
});

test('rascunho e transbordo juntos: resumo recolhido e Aprovar e Enviar na tela', async ({
  page,
}) => {
  const { conversa, painel } = await abrirRascunho(page, (backend) => {
    backend.conversas[ANA].transbordo = {
      desde: new Date().toISOString(),
      gatilho: 'pedido_do_cliente',
      motivo: 'pedido_do_cliente',
      termo: 'atendente',
    };
  });

  await expect(conversa.getByRole('button', { name: 'Mostrar resumo' })).toBeVisible();
  await expect(painel.getByRole('button', { name: 'Aprovar' })).toBeInViewport({ ratio: 1 });

  await expect(conversa.getByRole('button', { name: 'Enviar', exact: true })).toBeInViewport({
    ratio: 1,
  });
});

test('S3-F08: o autor edita a própria nota, com 409 e versões', async ({ page }) => {
  let nota = {
    id: 'n1',
    conversaId: ANA,
    texto: 'texto antigo',
    mencoes: [],
    mencionados: [],
    criadaEm: new Date().toISOString(),
    editadaEm: null,
    autor: { id: user.userId ?? user.id, nome: user.nome },
  };
  const alheia = { ...nota, id: 'n2', texto: 'de outra pessoa', autor: { id: 'x', nome: 'Outro' } };
  const pedidos = [];

  await abrirInbox(page);

  await page.route('**/api/atendimento/conversas/*/notas**', async (route) => {
    const request = route.request();
    const caminho = new URL(request.url()).pathname;

    if (request.method() === 'PATCH') {
      pedidos.push(request.postDataJSON());

      if (pedidos.length === 1) {
        await route.fulfill({
          status: 409,
          json: { error: { code: 'RESOURCE_CONFLICT', message: 'A nota mudou' } },
        });

        return;
      }

      nota = { ...nota, texto: pedidos.at(-1).texto, editadaEm: new Date().toISOString() };
      await route.fulfill({ json: nota });
    } else if (caminho.endsWith('/versoes')) {
      await route.fulfill({
        json: { itens: [{ id: 'v1', texto: 'texto antigo', substituidaEm: nota.editadaEm }] },
      });
    } else {
      await route.fulfill({ json: { itens: [nota, alheia] } });
    }
  });

  await page.goto(`/atendimento/inbox?conversa=${ANA}`);
  await expect(page.getByText('de outra pessoa')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Editar sua nota interna' })).toHaveCount(1);
  await page.getByRole('button', { name: 'Editar sua nota interna' }).click();

  const dialog = page.getByRole('dialog');

  await expect(dialog.getByLabel('Nota')).toHaveValue('texto antigo');
  await dialog.getByLabel('Nota').fill('texto novo');
  await dialog.getByRole('button', { name: 'Salvar alteração' }).click();
  await expect(dialog.getByText('A nota mudou')).toBeVisible();
  await dialog.getByRole('button', { name: 'Salvar alteração' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByText('texto novo')).toBeVisible();
  expect(pedidos[1]).toEqual({ texto: 'texto novo', mencoes: [], editadaEm: null });
  await page.getByRole('button', { name: 'Ver versões' }).click();
  await expect(dialog.getByText('texto antigo')).toBeVisible();
});

test('texto cortado mostra a dica no mouse e no foco; texto que cabe, não', async ({ page }) => {
  const nomeLongo = 'Ana Maria de Souza Albuquerque Cavalcanti e Figueiredo Vasconcelos';

  await abrirInbox(page, (backend) => {
    backend.conversas[ANA].contato.nomePerfil = nomeLongo;
  });

  const lista = page.getByRole('list', { name: 'Conversas' });
  const longo = lista.getByText(nomeLongo, { exact: true });
  const curto = lista.getByText('Bruno Lima', { exact: true });
  const dica = page.locator('[data-slot="tooltip-content"]');

  await expect(longo).toHaveAttribute('data-cortado', 'true');
  await expect(curto).not.toHaveAttribute('data-cortado');

  await curto.hover();
  // Espera passar o atraso da dica antes de afirmar que ela não abriu.
  await page.waitForTimeout(800);
  await expect(dica).toHaveCount(0);

  await longo.hover();
  await expect(dica).toHaveText(nomeLongo);
  await page.mouse.move(0, 0);
  await expect(dica).toHaveCount(0);

  // O foco vai para o link que envolve o nome, e a dica abre junto.
  await lista.getByRole('link').first().focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(dica).toHaveText(nomeLongo);
});

for (const [width, height] of [
  [375, 370],
  [360, 340],
]) {
  test(`${width}x${height} com rascunho: a conversa rola até o Enviar`, async ({ page }) => {
    const { conversa } = await abrirRascunho(page);

    await page.setViewportSize({ width, height });

    const enviar = conversa.getByRole('button', { name: 'Enviar', exact: true });

    await conversa.hover({ position: { x: 100, y: 20 } });
    await page.mouse.wheel(0, 2000);
    await expect(enviar).toBeInViewport({ ratio: 1 });
  });
}

test('cancelar a confirmação aberta por um menu devolve o foco ao gatilho dele', async ({
  page,
}) => {
  await mockApi(page, criarBackend({ usuario: { ...user, role: 'DONO' } }));
  await socketFalso(page);
  await page.goto(`/atendimento/inbox?conversa=${ANA}`);

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  for (const [gatilho, item] of [
    [/^Situação/, 'Encerrar conversa'],
    ['Mais ações da conversa', /^Bloquear/],
  ]) {
    const botao = conversa.getByRole('button', { name: gatilho });

    await botao.click();
    await page.getByRole('menuitem', { name: item }).click();

    const confirmacao = page.getByRole('alertdialog');

    await expect(page.getByRole('menu')).toHaveCount(0);
    await confirmacao.getByRole('button', { name: 'Cancelar' }).click();
    await expect(confirmacao).toHaveCount(0);
    await expect(botao).toBeFocused();
  }
});
