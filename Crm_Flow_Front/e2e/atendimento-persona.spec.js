/**
 * @file E2E do nome e do tom do assistente (S1-G04, RESP-01/02) com a API mockada: muda o nome e o
 * tom nas Configurações e vê a prévia mudar; salva e relê. Depois, a mensagem do bot na conversa
 * mostra o nome do assistente como autor.
 */
import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.ia', 'atendimento.inbox'],
};

const ANA = '11111111-1111-4111-8111-111111111111';
const HORA = 3_600_000;
const LIMITE_DO_NOME = 40;

function criarBackend() {
  const agora = Date.now();

  return {
    persona: {
      nomeAssistente: 'Assistente',
      tom: 'neutro',
      limiteDoNome: LIMITE_DO_NOME,
      tons: [],
    },
    recusarEscritas: false,
    conversa: {
      id: ANA,
      status: 'aberta',
      modoIa: 'autopilot',
      canal: { id: 'canal-1', nome: 'WhatsApp Vendas', tipo: 'whatsapp' },
      contato: { id: 'contato-ana', nomePerfil: 'Ana Souza', telefone: '+5511999990000' },
      pessoa: null,
      responsavel: null,
      ultimaMensagem: {
        id: 'u-ana',
        direcao: 'saida',
        tipo: 'texto',
        resumo: 'Oi, Ana! Já te passo.',
        statusEntrega: 'lido',
        envioEstado: 'enviado',
        em: new Date(agora - HORA).toISOString(),
      },
      atividadeEm: new Date(agora - HORA).toISOString(),
      criadaEm: new Date(agora - HORA).toISOString(),
      janelaAbertaAte: new Date(agora + HORA).toISOString(),
    },
    mensagens: [
      {
        id: 'msg-bot',
        direcao: 'saida',
        tipo: 'texto',
        tipoExterno: null,
        conteudo: 'Oi, Ana! Já te passo.',
        transcricao: null,
        template: null,
        midia: null,
        autor: { tipo: 'bot', usuarioId: null, nome: 'Luna' },
        statusEntrega: 'lido',
        envioEstado: 'enviado',
        erroCodigo: null,
        erroMotivo: null,
        respondendoA: null,
        criadaEm: new Date(agora - HORA).toISOString(),
      },
      {
        id: 'msg-cliente',
        direcao: 'entrada',
        tipo: 'texto',
        tipoExterno: null,
        conteudo: 'Oi, tudo bem?',
        transcricao: null,
        template: null,
        midia: null,
        autor: { tipo: 'cliente', usuarioId: null, nome: null },
        statusEntrega: null,
        envioEstado: null,
        erroCodigo: null,
        erroMotivo: null,
        respondendoA: null,
        criadaEm: new Date(agora - 2 * HORA).toISOString(),
      },
    ],
  };
}

async function mockApi(page, backend) {
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const escrita = request.method() === 'PUT';
    let status = 200;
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
    } else if (path === '/atendimento/configuracao/persona') {
      if (escrita) {
        if (backend.recusarEscritas) {
          status = 500;
          data = { message: 'Falha simulada' };
        } else {
          const corpo = request.postDataJSON();

          backend.persona = { ...backend.persona, ...corpo };
          data = backend.persona;
        }
      } else {
        data = backend.persona;
      }
    } else if (path === '/atendimento/conversas') {
      data = { itens: [backend.conversa], proximoCursor: null };
    } else if (path === `/atendimento/conversas/${ANA}`) {
      data = backend.conversa;
    } else if (path === `/atendimento/conversas/${ANA}/mensagens`) {
      data = { itens: backend.mensagens, proximoCursor: null };
    }

    if (status !== 200) {
      await route.fulfill({
        status,
        json: { statusCode: status, error: { message: data.message } },
      });

      return;
    }

    await route.fulfill({ json: data });
  });
}

/** Servidor socket.io mínimo: abre o engine.io e aceita o namespace `/atendimento`. */
async function socketFalso(page) {
  await page.routeWebSocket(/\/socket\.io\//, (ws) => {
    ws.send(
      `0${JSON.stringify({ sid: 'eio-1', upgrades: [], pingInterval: 25000, pingTimeout: 60000, maxPayload: 1000000 })}`,
    );

    ws.onMessage((pacote) => {
      if (typeof pacote === 'string' && pacote.startsWith('40/atendimento')) {
        ws.send(`40/atendimento,${JSON.stringify({ sid: 'socket-1' })}`);
      }
    });
  });
}

test('muda o nome e o tom, vê a prévia mudar e salva', async ({ page }) => {
  const backend = criarBackend();

  await mockApi(page, backend);
  await page.goto('/atendimento/configuracoes/persona');

  const nome = page.getByRole('textbox', { name: /Nome do assistente/ });
  const previa = page.locator('[data-previa-autor]');
  const salvar = page.getByRole('button', { name: 'Salvar' });

  await expect(nome).toHaveValue('Assistente');
  await expect(previa).toHaveText('Assistente');
  await expect(salvar).toBeDisabled();

  await nome.fill('Luna');
  await page.getByRole('radio', { name: /Descontraído/ }).check();

  await expect(previa).toHaveText('Luna');
  await expect(page.locator('[data-previa-texto]')).toHaveText('Oi! No que posso te ajudar hoje?');

  await salvar.click();

  await expect(page.getByText('Nome e tom salvos.')).toBeVisible();
  await expect.poll(() => backend.persona.nomeAssistente).toBe('Luna');
  expect(backend.persona.tom).toBe('descontraido');

  await page.reload();
  await expect(page.getByRole('textbox', { name: /Nome do assistente/ })).toHaveValue('Luna');
  await expect(page.getByRole('radio', { name: /Descontraído/ })).toBeChecked();
});

test('nome vazio não sai do navegador; o erro aparece no campo', async ({ page }) => {
  const backend = criarBackend();

  await mockApi(page, backend);
  await page.goto('/atendimento/configuracoes/persona');

  await page.getByRole('textbox', { name: /Nome do assistente/ }).fill('   ');
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByText('Informe o nome do assistente.')).toBeVisible();
  expect(backend.persona.nomeAssistente).toBe('Assistente');
});

test('a mensagem do bot na conversa mostra o nome do assistente', async ({ page }) => {
  const backend = criarBackend();

  await mockApi(page, backend);
  await socketFalso(page);
  await page.goto(`/atendimento/inbox?conversa=${ANA}`);

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);
  const bolhaDoBot = conversa.locator('[data-mensagem-id="msg-bot"]');

  await expect(bolhaDoBot).toContainText('Luna');
  await expect(bolhaDoBot).toContainText('Oi, Ana! Já te passo.');
  await expect(conversa.locator('[data-mensagem-id="msg-cliente"]')).not.toContainText('Luna');
});
