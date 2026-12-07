/**
 * @file E2E da caixa de entrada do Atendimento (S1-E01) com a API mockada e um socket.io falso
 * (`page.routeWebSocket` falando o protocolo do engine.io): abrir conversa, mensagem nova
 * chegando sem recarregar, tiques mudando pelo aviso `status` e envio fora da janela bloqueado.
 */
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
const HORA = 3_600_000;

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
  };
}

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

function criarBackend() {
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
    lidas: [],
    envios: [],
    // Fecha a janela só no envio (o back sabe antes do cabeçalho): o 422 do S1-A08.
    janelaFechaNoEnvio: false,
    conversas: {
      [ANA]: conversa(ANA, 'Ana Souza', new Date(agora + 20 * HORA).toISOString(), {
        id: 'u-ana',
        direcao: 'saida',
        tipo: 'texto',
        resumo: 'Segue a proposta.',
        statusEntrega: 'enviado',
        envioEstado: 'falhou',
        em: em(2.7),
      }),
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
    lista() {
      return Object.values(this.conversas).sort((a, b) =>
        b.atividadeEm.localeCompare(a.atividadeEm),
      );
    },
  };
}

async function mockApi(page, backend) {
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = request.method();
    let data = [];
    let status = 200;
    const daConversa = path.match(/^\/atendimento\/conversas\/([^/]+)(\/[a-z]+)?$/);

    if (path === '/auth/session') {
      data =
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/auth/settings') {
      data = { email: user.email, mfaEnabled: false, mfa: { enabled: false } };
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/conversas') {
      data = { itens: backend.lista(), proximoCursor: null };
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

        const nova = mensagem({
          direcao: 'saida',
          conteudo: corpo.texto,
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

async function abrirInbox(page) {
  const backend = criarBackend();

  await mockApi(page, backend);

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

  await expect(conversa.getByText('Janela de 24 horas fechada')).toBeVisible();
  await expect(conversa.getByLabel('Resposta')).toBeDisabled();
  await expect(conversa.getByRole('button', { name: 'Enviar', exact: true })).toBeDisabled();
  await expect(conversa.getByRole('button', { name: 'Enviar template' })).toBeDisabled();
  expect(backend.envios).toHaveLength(0);

  // A janela fechou no back depois que a tela abriu: o 422 trava o campo na hora.
  await page.getByRole('link', { name: /Ana Souza/ }).click();

  const ana = page.locator(`[data-conversa-aberta="${ANA}"]`);

  backend.janelaFechaNoEnvio = true;
  await ana.getByLabel('Resposta').fill('Ainda dá tempo?');
  await ana.getByRole('button', { name: 'Enviar' }).click();
  await expect(ana.getByText('Janela de 24 horas fechada')).toBeVisible();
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
