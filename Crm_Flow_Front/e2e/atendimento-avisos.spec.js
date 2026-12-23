/**
 * @file E2E dos avisos ao atendente (S1-E10): contador no menu, notificação do navegador
 * (`Notification` dublada), permissão só no clique, regras de quando avisar e som opcional.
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
const CARLA = '33333333-3333-4333-8333-333333333333';
const HORA = 3_600_000;

let sequencia = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++sequencia).padStart(12, '0')}`;

function conversa(id, nome, ultima, responsavel = null) {
  return {
    id,
    status: 'aberta',
    modoIa: 'shadow',
    canal: { id: 'canal-1', nome: 'WhatsApp Vendas', tipo: 'whatsapp' },
    contato: { id: `contato-${id}`, nomePerfil: nome, telefone: '+5511999990000' },
    pessoa: null,
    responsavel,
    ultimaMensagem: ultima,
    atividadeEm: ultima.em,
    criadaEm: ultima.em,
    janelaAbertaAte: new Date(Date.now() + 20 * HORA).toISOString(),
  };
}

const ultima = (direcao, resumo, minutosAtras = 5) => ({
  id: uuid(),
  direcao,
  tipo: 'texto',
  resumo,
  statusEntrega: direcao === 'saida' ? 'enviado' : null,
  envioEstado: direcao === 'saida' ? 'enviado' : null,
  em: new Date(Date.now() - minutosAtras * 60_000).toISOString(),
});

function criarBackend() {
  return {
    conversas: {
      [ANA]: conversa(ANA, 'Ana Souza', ultima('entrada', 'Preciso de ajuda', 10)),
      [BRUNO]: conversa(BRUNO, 'Bruno Lima', ultima('saida', 'Já te respondo', 20)),
      [CARLA]: conversa(CARLA, 'Carla Dias', ultima('entrada', 'Oi', 30), {
        id: 'outro',
        nome: 'Outro atendente',
      }),
    },
    lista() {
      return Object.values(this.conversas).sort((a, b) =>
        b.atividadeEm.localeCompare(a.atividadeEm),
      );
    },
    /** Entrega uma mensagem nova do cliente (ou saída) na conversa. */
    receber(id, direcao, resumo) {
      const nova = ultima(direcao, resumo, 0);

      this.conversas[id].ultimaMensagem = nova;
      this.conversas[id].atividadeEm = nova.em;

      return nova;
    },
  };
}

async function mockApi(page, backend) {
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api/, '');
    const daConversa = path.match(/^\/atendimento\/conversas\/([^/]+)(\/[a-z]+)?$/);
    let data = [];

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
    } else if (daConversa && !daConversa[2]) {
      data = backend.conversas[daConversa[1]];
    } else if (daConversa?.[2] === '/mensagens') {
      data = { itens: [], proximoCursor: null };
    } else if (daConversa?.[2] === '/lida') {
      data = { marcada: true };
    }

    await route.fulfill({ status: 200, json: { statusCode: 200, data } });
  });
}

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
    avisar(tipo, conversaId, extras = {}, id = uuid()) {
      conexao.send(
        `42/atendimento,${JSON.stringify([
          'atendimento:conversa',
          { id, tipo, conversaId, ...extras, em: new Date().toISOString() },
        ])}`,
      );

      return id;
    },
  };
}

/** `Notification` dublada: guarda o que o app pediu e deixa o teste clicar. */
async function dublarNotification(page, permissaoInicial) {
  await page.addInitScript((inicial) => {
    window.__notificacoes = [];
    window.__pedidos = 0;
    window.__sons = 0;

    class Notificacao {
      static permission = inicial;

      static requestPermission() {
        window.__pedidos += 1;
        Notificacao.permission = 'granted';

        return Promise.resolve('granted');
      }

      constructor(titulo, opcoes) {
        this.titulo = titulo;
        this.opcoes = opcoes;
        this.close = () => {};

        window.__notificacoes.push(this);
      }
    }

    window.Notification = Notificacao;

    // Conta os toques do Web Audio sem depender de áudio no navegador de teste.
    const Original = window.AudioContext;

    if (Original) {
      const criar = Original.prototype.createOscillator;

      Original.prototype.createOscillator = function oscilador() {
        window.__sons += 1;

        return criar.call(this);
      };
    }
  }, permissaoInicial);
}

async function abrir(page, caminho = '/atendimento/inbox', permissao = 'granted') {
  const backend = criarBackend();

  await dublarNotification(page, permissao);
  await mockApi(page, backend);

  const socket = await socketFalso(page);

  await page.goto(caminho);
  await socket.conectado();
  await expect(page.getByRole('navigation', { name: 'Módulos' })).toBeVisible();

  return { backend, socket };
}

const notificacoes = (page) =>
  page.evaluate(() =>
    window.__notificacoes.map((n) => ({
      titulo: n.titulo,
      corpo: n.opcoes.body,
      tag: n.opcoes.tag,
    })),
  );

/** Faz a aba parecer fora de foco. */
const tirarFoco = (page) =>
  page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.hasFocus = () => false;
  });

test('contador do menu conta conversas com mensagem de cliente não vista e some ao abrir', async ({
  page,
}) => {
  await abrir(page);

  const item = page
    .getByRole('navigation', { name: 'Módulos' })
    .getByRole('link', { name: /^Atendimento/ });

  // Ana e Carla têm a última mensagem do cliente; Bruno, do atendente.
  await expect(item.locator('[data-contador-inbox]')).toHaveAttribute('data-contador-inbox', '2');
  await expect(item).toContainText('2 conversas não lidas');

  await page
    .getByRole('list', { name: 'Conversas' })
    .getByRole('link', { name: /Ana Souza/ })
    .click();

  await expect(item.locator('[data-contador-inbox]')).toHaveAttribute('data-contador-inbox', '1');
});

test('avisa mensagem nova com a aba fora de foco, sem dado além de nome e trecho', async ({
  page,
}) => {
  const { backend, socket } = await abrir(page);

  await tirarFoco(page);

  const nova = backend.receber(BRUNO, 'entrada', 'Segue o comprovante.\n'.repeat(20));

  socket.avisar('mensagem', BRUNO, { mensagemId: nova.id });
  await expect.poll(() => notificacoes(page).then((n) => n.length)).toBe(1);

  const [aviso] = await notificacoes(page);

  expect(aviso.titulo).toBe('Bruno Lima escreveu');
  expect(aviso.corpo.length).toBeLessThanOrEqual(80);
  expect(aviso.corpo).toContain('Segue o comprovante.');
  expect(aviso.corpo).not.toContain('+5511999990000');

  await expect(
    page.getByRole('navigation', { name: 'Módulos' }).locator('[data-contador-inbox]'),
  ).toHaveAttribute('data-contador-inbox', '3');

  // O mesmo aviso reenviado pelo socket não repete a notificação.
  socket.avisar('mensagem', BRUNO, { mensagemId: nova.id }, 'repetido');
  socket.avisar('mensagem', BRUNO, { mensagemId: nova.id }, 'repetido');
  await page.waitForTimeout(400);
  expect(await notificacoes(page)).toHaveLength(1);
});

test('não avisa com a conversa aberta e a aba em foco, nem mensagem de saída ou de outro dono', async ({
  page,
}) => {
  const { backend, socket } = await abrir(page);

  await page
    .getByRole('list', { name: 'Conversas' })
    .getByRole('link', { name: /Ana Souza/ })
    .click();

  await expect(page).toHaveURL(new RegExp(`conversa=${ANA}`));

  // Aba em foco (o padrão do teste) e conversa aberta.
  const aberta = backend.receber(ANA, 'entrada', 'Ainda aí?');

  socket.avisar('mensagem', ANA, { mensagemId: aberta.id });

  // Resposta do atendente/bot em outra conversa.
  const saida = backend.receber(BRUNO, 'saida', 'Resposta do bot');

  socket.avisar('mensagem', BRUNO, { mensagemId: saida.id });

  // Conversa de outro atendente.
  const alheia = backend.receber(CARLA, 'entrada', 'Mensagem para o colega');

  socket.avisar('mensagem', CARLA, { mensagemId: alheia.id });
  await page.waitForTimeout(500);
  expect(await notificacoes(page)).toHaveLength(0);

  // Outra conversa que é do atendente (sem dono) e não está aberta: avisa mesmo com foco.
  const outra = backend.receber(BRUNO, 'entrada', 'Cheguei');

  socket.avisar('mensagem', BRUNO, { mensagemId: outra.id });
  await expect.poll(() => notificacoes(page).then((n) => n.length)).toBe(1);
});

test('avisa em outra tela do app e o clique abre a conversa', async ({ page }) => {
  const { backend, socket } = await abrir(page, '/dashboard');

  await expect(page.getByRole('navigation', { name: 'Módulos' })).toBeVisible();
  await socket.conectado();

  const nova = backend.receber(ANA, 'entrada', 'Bom dia!');

  socket.avisar('mensagem', ANA, { mensagemId: nova.id });
  await expect.poll(() => notificacoes(page).then((n) => n.length)).toBe(1);

  await page.evaluate(() => window.__notificacoes[0].onclick());
  await expect(page).toHaveURL(new RegExp(`/atendimento/inbox\\?conversa=${ANA}`));
});

test('permissão só é pedida no clique de "Ativar notificações"', async ({ page }) => {
  await abrir(page, '/atendimento/inbox', 'default');

  expect(await page.evaluate(() => window.__pedidos)).toBe(0);
  await page.getByRole('button', { name: 'Avisos' }).click();
  await page.getByRole('button', { name: 'Ativar notificações' }).click();
  await expect(page.getByText('Notificações ativas')).toBeVisible();
  expect(await page.evaluate(() => window.__pedidos)).toBe(1);
});

test('sem permissão não notifica; o som é opcional e vem desligado', async ({ page }) => {
  const { backend, socket } = await abrir(page, '/atendimento/inbox', 'denied');
  const som = page.getByRole('switch', { name: 'Som de aviso' });

  await page.getByRole('button', { name: 'Avisos' }).click();

  await expect(page.getByText(/Notificações bloqueadas/)).toBeVisible();
  await expect(som).not.toBeChecked();
  await tirarFoco(page);

  const primeira = backend.receber(ANA, 'entrada', 'Primeira');

  socket.avisar('mensagem', ANA, { mensagemId: primeira.id });
  await page.waitForTimeout(500);
  expect(await notificacoes(page)).toHaveLength(0);
  expect(await page.evaluate(() => window.__sons)).toBe(0);

  await page.evaluate(() => {
    document.hasFocus = () => true;
  });

  await som.click();
  await expect(som).toBeChecked();

  await page.evaluate(() => {
    window.__sons = 0;
    document.hasFocus = () => false;
  });

  const segunda = backend.receber(BRUNO, 'entrada', 'Segunda');

  socket.avisar('mensagem', BRUNO, { mensagemId: segunda.id });
  await expect.poll(() => page.evaluate(() => window.__sons)).toBeGreaterThan(0);
  expect(await notificacoes(page)).toHaveLength(0);
});
