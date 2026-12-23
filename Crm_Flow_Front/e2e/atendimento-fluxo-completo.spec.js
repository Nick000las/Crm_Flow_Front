/**
 * @file E2E do fluxo inteiro do modo sombra (INT-F2) com a API mockada e o socket.io falso: a
 * mensagem do cliente chega ao inbox sem recarregar, o rascunho do bot aparece, a pessoa aprova e
 * a mensagem sai com os tiques de status. As respostas e os avisos têm os campos do back, e os
 * avisos saem na ordem dele (`mensagem`, `atribuicao`, `rascunho`, `status`).
 */
import { randomUUID } from 'node:crypto';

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

const CARLA = '66666666-6666-4666-8666-666666666666';
const PERGUNTA = 'Quanto custa o plano anual?';
const RESPOSTA = 'O plano anual sai por R$ 990.';
const DIA = 86_400_000;
/** Mensagem do 503 do back com a fila de envio fora (R-25). */
const FILA_FORA =
  'O envio não saiu: a fila de mensagens está fora. O rascunho continua pendente, tente de novo';

/** `mensagemDaResposta` do back. */
function mensagem(campos) {
  return {
    id: randomUUID(),
    tipo: 'texto',
    tipoExterno: null,
    conteudo: null,
    transcricao: null,
    template: null,
    midia: null,
    statusEntrega: null,
    envioEstado: null,
    erroCodigo: null,
    erroMotivo: null,
    respondendoA: null,
    criadaEm: new Date().toISOString(),
    ...campos,
  };
}

/**
 * O back falso: uma conversa que só existe depois que o cliente escreve.
 *
 * @param {{ filaFora?: boolean }} [opcoes]  `filaFora`: o envio falha na hora de enfileirar (R-25):
 *   a mensagem fica `falhou`, o rascunho continua pendente e o back responde 503
 *   `QUEUE_UNAVAILABLE`.
 */
function criarBackend({ filaFora = false } = {}) {
  return {
    filaFora,
    mensagens: [],
    rascunho: null,
    responsavel: null,
    historico: [],
    decisoes: [],
    /** Pedidos que o mock não conhece: a tela não pode depender de resposta inventada. */
    desconhecidos: [],

    /** Item da lista: sem `criadaEm` nem `janelaAbertaAte`, que são só do cabeçalho. */
    item() {
      const ultima = this.mensagens.at(-1);

      return {
        id: CARLA,
        status: 'aberta',
        modoIa: 'shadow',
        canal: { id: 'canal-1', nome: 'WhatsApp Vendas', tipo: 'whatsapp' },
        contato: { id: 'contato-carla', nomePerfil: 'Carla Dias', telefone: '+5511988887777' },
        pessoa: null,
        oportunidade: null,
        responsavel: this.responsavel,
        ultimaMensagem: {
          id: ultima.id,
          direcao: ultima.direcao,
          tipo: ultima.tipo,
          resumo: ultima.conteudo,
          statusEntrega: ultima.statusEntrega,
          envioEstado: ultima.envioEstado,
          em: ultima.criadaEm,
        },
        atividadeEm: ultima.criadaEm,
        transbordo: null,
        rascunhoPendenteId: this.rascunho?.id ?? null,
      };
    },
    cabecalho() {
      return {
        ...this.item(),
        criadaEm: this.mensagens[0].criadaEm,
        janelaAbertaAte: new Date(Date.now() + DIA).toISOString(),
      };
    },
    contagens() {
      const existe = this.mensagens.length > 0;

      return {
        minhas: existe && this.responsavel ? 1 : 0,
        semDono: existe && !this.responsavel ? 1 : 0,
        comBot: 0,
        aguardandoHumano: 0,
        aguardandoAprovacao: this.rascunho ? 1 : 0,
        encerradas: 0,
      };
    },
    clienteEscreve(texto) {
      const nova = mensagem({
        direcao: 'entrada',
        conteudo: texto,
        autor: { tipo: 'cliente', usuarioId: null, nome: null },
      });

      this.mensagens.push(nova);

      return nova;
    },
    /** O orquestrador em `shadow` grava o rascunho (`rascunhoDaResposta`). */
    botRedige(texto) {
      this.rascunho = {
        id: randomUUID(),
        conversaId: CARLA,
        rodadaId: randomUUID(),
        estado: 'pendente',
        texto,
        textoEditado: null,
        motivo: null,
        criadoEm: new Date().toISOString(),
        decididoEm: null,
        decididoPor: null,
        mensagemId: null,
      };

      return this.rascunho;
    },
    /** `POST .../aprovar` com a fila fora (R-25): a mensagem falha, o rascunho fica e é 503. */
    aprovarComAFilaFora(socket) {
      const nova = mensagem({
        direcao: 'saida',
        conteudo: this.rascunho.texto,
        autor: { tipo: 'bot', usuarioId: null, nome: 'Assistente' },
        envioEstado: 'falhou',
        statusEntrega: 'falhou',
        erroCodigo: 'rede',
        erroMotivo: 'Não foi possível conectar ao WhatsApp. Tente enviar de novo em instantes.',
      });

      this.mensagens.push(nova);

      socket.avisar('mensagem', { mensagemId: nova.id });
      socket.avisar('rascunho', { rascunhoId: this.rascunho.id });

      return {
        status: 503,
        erro: {
          code: 'QUEUE_UNAVAILABLE',
          message: FILA_FORA,
          details: { codigo: 'fila_indisponivel', estado: 'pendente', mensagemId: nova.id },
        },
      };
    },
    /** `POST .../aprovar`: grava a mensagem, atribui quem aprovou e avisa, como o back. */
    aprovar(socket) {
      if (this.filaFora) {
        return this.aprovarComAFilaFora(socket);
      }

      const rascunho = this.rascunho;
      const falha = { erroCodigo: null, erroMotivo: null };
      const estado = { envioEstado: 'pendente', statusEntrega: 'enviado' };
      const nova = mensagem({
        direcao: 'saida',
        conteudo: rascunho.texto,
        autor: { tipo: 'bot', usuarioId: null, nome: 'Assistente' },
        ...estado,
        ...falha,
      });
      const quem = { id: user.id, nome: user.nome };

      this.mensagens.push(nova);
      this.rascunho = null;
      this.responsavel = quem;

      this.historico.push({
        id: randomUUID(),
        tipo: 'atribuicao',
        criadoEm: new Date().toISOString(),
        nota: null,
        autor: quem,
        de: null,
        para: quem,
        transbordo: null,
      });

      socket.avisar('mensagem', { mensagemId: nova.id });
      socket.avisar('atribuicao');
      socket.avisar('rascunho', { rascunhoId: rascunho.id });

      return {
        rascunho: {
          ...rascunho,
          estado: 'aprovado',
          decididoEm: new Date().toISOString(),
          decididoPor: quem,
          mensagemId: nova.id,
        },
        envio: { mensagemId: nova.id, ...estado, ...falha },
        responsavelId: user.id,
      };
    },
  };
}

/** Os GET que a tela faz, pelo caminho. */
function leitura(backend, path) {
  const daConversa = `/atendimento/conversas/${CARLA}`;
  const itens = () => (backend.mensagens.length ? [backend.item()] : []);
  const rotas = {
    '/me': () => user,
    '/auth/settings': () => ({ email: user.email, mfaEnabled: false, mfa: { enabled: false } }),
    '/auth/preferencias': () => ({ menu: { recolhido: false, gruposAbertos: [] } }),
    '/notificacoes': () => ({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 }),
    '/notificacoes/nao-lidas': () => ({ total: 0 }),
    '/atendimento/conversas': () => ({ itens: itens(), proximoCursor: null }),
    '/atendimento/conversas/contagens': () => backend.contagens(),
    // INB-20: o filtro por etiqueta lê o catálogo (vazio aqui).
    '/atendimento/etiquetas': () => ({ itens: [], limite: 50 }),
    '/atendimento/filas': () => ({ itens: [] }),
    // S3-C01: a presença do atendente; com o roteamento desligado, o controle não aparece.
    '/atendimento/presenca': () => ({
      roteamentoAtivo: false,
      podeMarcar: true,
      disponivel: true,
      disponivelAgora: true,
      dentroDoHorario: true,
      presencaEm: null,
      abertas: 0,
      limite: null,
    }),
    [daConversa]: () => backend.cabecalho(),
    [`${daConversa}/mensagens`]: () => ({
      itens: [...backend.mensagens].reverse(),
      proximoCursor: null,
    }),
    [`${daConversa}/historico`]: () => ({ itens: backend.historico }),
    // S2-A15: o painel de sugestões lê as ações do bot na conversa (vazio aqui).
    [`${daConversa}/ferramentas`]: () => ({ itens: [] }),
    // Painel da conversa: envios de formulário, notas internas e bloqueio do contato (vazios aqui).
    [`${daConversa}/formularios`]: () => [],
    [`${daConversa}/notas`]: () => ({ itens: [] }),
    [`${daConversa}/contato/bloqueio`]: () => ({
      bloqueado: false,
      bloqueadoEm: null,
      bloqueadoPor: null,
      auditoria: [],
    }),
    [`${daConversa}/rascunho`]: () => ({ rascunho: backend.rascunho }),
    [`${daConversa}/bot`]: () => ({
      bot: {
        conversaId: CARLA,
        ligado: true,
        modoIa: 'shadow',
        calado: false,
        motivo: null,
        pausa: null,
        devolvido: null,
        aguardandoHumano: false,
        humanoNaConversa: false,
        pausadoPorLoop: false,
        podeDevolver: false,
        podePausar: true,
      },
    }),
  };

  return rotas[path]?.();
}

async function mockApi(page, backend, socket) {
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    let data;

    if (path === '/auth/session') {
      data =
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'test-access-token', user };
    } else if (request.method() === 'GET') {
      data = leitura(backend, path);
    } else if (path === `/atendimento/conversas/${CARLA}/lida`) {
      data = { marcada: true };
    } else if (
      path === `/atendimento/conversas/${CARLA}/rascunhos/${backend.rascunho?.id}/aprovar`
    ) {
      backend.decisoes.push({ path, corpo: request.postDataJSON() });
      data = backend.aprovar(socket);
    }

    if (data?.erro) {
      await route.fulfill({
        status: data.status,
        json: { statusCode: data.status, data: null, error: data.erro },
      });

      return;
    }

    if (data === undefined) {
      backend.desconhecidos.push(`${request.method()} ${path}`);

      await route.fulfill({
        status: 404,
        json: { statusCode: 404, data: null, error: { code: 'NOT_FOUND', message: 'Sem mock.' } },
      });

      return;
    }

    await route.fulfill({ status: 200, json: { statusCode: 200, data } });
  });
}

/** Socket.io mínimo no namespace `/atendimento`; o aviso leva os campos do `avisoSchema`. */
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
      if (typeof pacote === 'string' && pacote.startsWith('40/atendimento,')) {
        const { accessToken } = JSON.parse(pacote.slice('40/atendimento,'.length));

        if (accessToken === 'test-access-token') {
          conexao = ws;
          ws.send(`40/atendimento,${JSON.stringify({ sid: 'socket-1' })}`);
          aoConectar();
        }
      }
    });
  });

  return {
    conectado: () => conectado,
    avisar(tipo, extras = {}) {
      const aviso = {
        id: randomUUID(),
        tipo,
        conversaId: CARLA,
        ...extras,
        em: new Date().toISOString(),
      };

      conexao.send(`42/atendimento,${JSON.stringify(['atendimento:conversa', aviso])}`);
    },
  };
}

/** A fila de aprovação fica no botão "Filtros". */
const abrirFiltros = (page) => page.getByRole('button', { name: /^Filtros/ }).click();

/**
 * Inbox vazio; o cliente escreve, a pessoa abre a conversa e o bot redige o rascunho. Tudo chega
 * pelo socket, sem recarregar a página.
 */
async function ateORascunho(page, opcoes) {
  const backend = criarBackend(opcoes);
  const socket = await socketFalso(page);

  await mockApi(page, backend, socket);
  await page.goto('/atendimento/inbox');
  await socket.conectado();

  const lista = page.getByRole('list', { name: 'Conversas' });
  const fila = page.getByRole('button', { name: /Aguardando aprovação/ });

  await expect(page.getByText('Nenhuma conversa ainda')).toBeVisible();
  await abrirFiltros(page);
  await expect(fila).toContainText('0');
  await page.keyboard.press('Escape');

  await page.evaluate(() => {
    window.__semRecarregar = true;
  });

  const recebida = backend.clienteEscreve(PERGUNTA);

  socket.avisar('mensagem', { mensagemId: recebida.id });

  const linha = lista.getByRole('link', { name: /Carla Dias/ });

  await expect(linha).toContainText(PERGUNTA);
  await linha.click();

  const conversa = page.locator(`[data-conversa-aberta="${CARLA}"]`);
  const painel = conversa.getByRole('region', { name: 'Rascunho do bot' });

  await expect(conversa.locator(`[data-mensagem-id="${recebida.id}"]`)).toContainText(PERGUNTA);
  await expect(painel).toHaveCount(0);

  const rascunho = backend.botRedige(RESPOSTA);

  socket.avisar('rascunho', { rascunhoId: rascunho.id });
  await expect(painel.getByText(RESPOSTA)).toBeVisible();
  await abrirFiltros(page);
  await expect(fila).toContainText('1');
  await page.keyboard.press('Escape');

  const enviada = conversa.locator('li[data-mensagem-id]', { hasText: RESPOSTA });

  return { backend, socket, conversa, painel, fila, enviada, rascunho };
}

const semRecarregar = (page) => page.evaluate(() => window.__semRecarregar);

test('mensagem chega, o rascunho aparece, é aprovado e os tiques avançam', async ({ page }) => {
  const { backend, socket, conversa, painel, fila, enviada, rascunho } = await ateORascunho(page);

  await painel.getByRole('button', { name: 'Aprovar' }).click();

  await expect(painel).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'aprovado e enviado' })).toBeVisible();
  await abrirFiltros(page);
  await expect(fila).toContainText('0');
  await page.keyboard.press('Escape');
  await expect(enviada).toHaveCount(1);
  await expect(enviada).toHaveAttribute('data-tique', 'pendente');
  await expect(conversa.getByText('Olívia Operadora pegou a conversa')).toBeVisible();
  await expect(conversa.getByText('Responsável: Olívia Operadora')).toBeVisible();

  expect(backend.decisoes).toEqual([
    {
      path: `/atendimento/conversas/${CARLA}/rascunhos/${rascunho.id}/aprovar`,
      corpo: {},
    },
  ]);

  // O worker envia e depois a Meta confirma: cada mudança é um aviso `status`.
  const gravada = backend.mensagens.at(-1);

  for (const [statusEntrega, tique, rotulo] of [
    ['enviado', 'enviado', 'Enviada'],
    ['entregue', 'entregue', 'Entregue'],
    ['lido', 'lido', 'Lida'],
  ]) {
    Object.assign(gravada, { envioEstado: 'enviado', statusEntrega });
    socket.avisar('status', { mensagemId: gravada.id });
    await expect(enviada).toHaveAttribute('data-tique', tique);
    await expect(enviada.getByText(rotulo, { exact: true })).toBeAttached();
  }

  expect(await semRecarregar(page)).toBe(true);
  expect(backend.desconhecidos).toEqual([]);
});

test('aprovado com a fila de envio fora: avisa que não saiu e mostra a falha', async ({ page }) => {
  const { backend, painel, fila, enviada } = await ateORascunho(page, { filaFora: true });

  await painel.getByRole('button', { name: 'Aprovar' }).click();

  // R-25: 503 QUEUE_UNAVAILABLE. O rascunho continua pendente e o erro diz que nada saiu.
  await expect(painel.getByText('A mensagem não foi enviada')).toBeVisible();
  await expect(painel.getByText(FILA_FORA)).toBeVisible();
  await expect(painel.getByText(/pode ter saído/)).toHaveCount(0);
  await expect(painel.getByText(RESPOSTA)).toBeVisible();
  await abrirFiltros(page);
  await expect(fila).toContainText('1');
  await page.keyboard.press('Escape');
  await expect(page.getByText('aprovado e enviado')).toHaveCount(0);
  await expect(enviada).toHaveAttribute('data-tique', 'falhou');

  // A fila voltou: aprovar de novo envia, uma mensagem nova.
  backend.filaFora = false;
  await painel.getByRole('button', { name: 'Aprovar' }).click();

  await expect(painel).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'aprovado e enviado' })).toBeVisible();
  await expect(enviada).toHaveCount(2);
  await expect(enviada.last()).toHaveAttribute('data-tique', 'pendente');
  expect(backend.decisoes).toHaveLength(2);
  expect(await semRecarregar(page)).toBe(true);
  expect(backend.desconhecidos).toEqual([]);
});
