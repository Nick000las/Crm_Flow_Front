/**
 * @file E2E do bot na conversa (S1-D07) com a API mockada: a faixa diz que o bot está calado
 * porque uma pessoa respondeu, "Devolver ao bot" chama o back e a faixa volta a "Bot ativo",
 * "Pausar bot" escolhe o prazo e mostra até quando; o MASTER só vê o estado e, com o bot
 * desligado, a faixa não aparece. Quem responde (S2-AJ04): a faixa diz quem responde e o motivo
 * em linguagem simples, separado da etapa do funil.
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
const HORA = 3_600_000;
const MINUTO = 60_000;

/** `quemResponde` do back (S2-AJ04) com o bot respondendo sozinho. */
const BOT_ATIVO = {
  responde: 'bot',
  motivo: 'O bot responde sozinho.',
  regraAplicada: 'bot_ativo',
  observa: false,
};

function conversa(id, nomePerfil) {
  return {
    id,
    status: 'aberta',
    modoIa: 'autopilot',
    canal: { id: 'canal-1', nome: 'WhatsApp Vendas', tipo: 'whatsapp' },
    contato: { id: `contato-${id}`, nomePerfil, telefone: '+5511999990000' },
    pessoa: null,
    responsavel: null,
    ultimaMensagem: null,
    atividadeEm: new Date(Date.now() - HORA).toISOString(),
    criadaEm: new Date(Date.now() - HORA).toISOString(),
    janelaAbertaAte: new Date(Date.now() + HORA).toISOString(),
    transbordo: null,
    rascunhoPendenteId: null,
  };
}

/** O estado do bot como o back devolve (`GET .../bot`). */
function estado(extra = {}) {
  return {
    conversaId: ANA,
    ligado: true,
    modoIa: 'autopilot',
    calado: false,
    motivo: null,
    pausa: null,
    devolvido: null,
    aguardandoHumano: false,
    humanoNaConversa: false,
    pausadoPorLoop: false,
    podeDevolver: false,
    podePausar: true,
    ...extra,
  };
}

function criarBackend(usuario = user, bot = estado()) {
  return { usuario, bot, devolucoes: 0, pausas: [], conversas: { [ANA]: conversa(ANA, 'Ana') } };
}

async function mockApi(page, backend) {
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = request.method();
    let data = [];
    const daConversa = path.match(/^\/atendimento\/conversas\/([^/]+)(?:\/(.+))?$/);

    if (path === '/auth/session') {
      data =
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'test-access-token', user: backend.usuario };
    } else if (path === '/me') {
      data = backend.usuario;
    } else if (path === '/auth/settings') {
      data = { email: backend.usuario.email, mfaEnabled: false, mfa: { enabled: false } };
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/conversas') {
      data = { itens: Object.values(backend.conversas), proximoCursor: null };
    } else if (daConversa) {
      const [, id, sufixo] = daConversa;

      if (!sufixo) {
        data = backend.conversas[id];
      } else if (sufixo === 'mensagens' || sufixo === 'historico') {
        data = { itens: [], proximoCursor: null };
      } else if (sufixo === 'lida') {
        data = { marcada: true };
      } else if (sufixo === 'bot' && metodo === 'GET') {
        data = { bot: backend.bot };
      } else if (sufixo === 'bot/devolver' && metodo === 'POST') {
        backend.devolucoes += 1;

        backend.bot = estado({
          devolvido: { em: new Date().toISOString(), por: null },
          quemResponde: BOT_ATIVO,
        });

        data = { bot: backend.bot };
      } else if (sufixo === 'bot/pausar' && metodo === 'POST') {
        const { minutos } = request.postDataJSON();

        backend.pausas.push(minutos);

        backend.bot = estado({
          modoIa: 'desativado',
          calado: true,
          motivo: 'pausado',
          pausa: {
            ate: new Date(Date.now() + minutos * MINUTO).toISOString(),
            por: { id: user.id, nome: user.nome },
          },
          podeDevolver: true,
        });

        data = { bot: backend.bot };
      }
    }

    await route.fulfill({ status: 200, json: { statusCode: 200, data } });
  });
}

async function abrirConversa(page, backend) {
  await mockApi(page, backend);
  await page.routeWebSocket(/\/socket\.io\//, () => {});
  await page.goto(`/atendimento/inbox?conversa=${ANA}`);

  return page.locator(`[data-conversa-aberta="${ANA}"]`);
}

test('humano na conversa: a faixa avisa e "Devolver ao bot" volta o bot', async ({ page }) => {
  const backend = criarBackend(
    user,
    estado({
      calado: true,
      motivo: 'humano_na_conversa',
      humanoNaConversa: true,
      podeDevolver: true,
    }),
  );
  const conversa = await abrirConversa(page, backend);
  const faixa = conversa.getByRole('region', { name: 'Bot nesta conversa' });

  await expect(faixa).toContainText('Bot calado: uma pessoa respondeu nesta conversa');
  await faixa.getByRole('button', { name: 'Devolver ao bot' }).click();

  await expect.poll(() => backend.devolucoes).toBe(1);
  await expect(faixa).toContainText('Bot ativo: responde sozinho');
  await expect(faixa.getByRole('button', { name: 'Devolver ao bot' })).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'devolvida ao bot' })).toBeVisible();
});

test('"Pausar bot" escolhe o prazo e a faixa mostra até quando', async ({ page }) => {
  const backend = criarBackend();
  const conversa = await abrirConversa(page, backend);
  const faixa = conversa.getByRole('region', { name: 'Bot nesta conversa' });

  await expect(faixa).toContainText('Bot ativo: responde sozinho');
  await faixa.getByRole('button', { name: 'Pausar bot' }).click();
  await page.getByRole('menuitem', { name: '1 hora' }).click();

  await expect.poll(() => backend.pausas).toEqual([60]);

  // Perto da meia-noite a pausa cai no dia seguinte e a tela mostra "12/12, 00:13".
  await expect(faixa).toContainText(
    /Bot pausado até (\d{2}\/\d{2}, )?\d{2}:\d{2} por Olívia Operadora/,
  );

  await expect(faixa.getByRole('button', { name: 'Devolver ao bot' })).toBeVisible();
  await expect(faixa.getByRole('button', { name: 'Mudar pausa' })).toBeVisible();
});

test('MASTER vê o estado sem as ações; bot desligado não mostra a faixa', async ({ page }) => {
  const master = { ...user, role: 'MASTER' };
  const backend = criarBackend(
    master,
    estado({
      calado: true,
      motivo: 'aguardando_humano',
      aguardandoHumano: true,
      podeDevolver: true,
    }),
  );
  const conversa = await abrirConversa(page, backend);
  const faixa = conversa.getByRole('region', { name: 'Bot nesta conversa' });

  await expect(faixa).toContainText('a conversa aguarda uma pessoa da equipe');
  await expect(faixa.getByRole('button')).toHaveCount(0);

  backend.bot = estado({ ligado: false });
  await page.reload();

  await expect(conversa.getByRole('heading', { name: 'Ana' })).toBeVisible();
  await expect(conversa.getByRole('region', { name: 'Bot nesta conversa' })).toHaveCount(0);
});

test('quem responde (S2-AJ04): etapa que para o bot aparece como motivo próprio, e devolver volta ao bot', async ({
  page,
}) => {
  const backend = criarBackend(
    user,
    estado({
      calado: true,
      motivo: 'aguardando_humano',
      aguardandoHumano: true,
      podeDevolver: true,
      quemResponde: {
        responde: 'humano',
        motivo: 'O negócio entrou numa etapa do funil que para o bot.',
        regraAplicada: 'etapa_parar_bot',
        observa: false,
      },
    }),
  );
  const conversa = await abrirConversa(page, backend);
  const faixa = conversa.getByRole('region', { name: 'Bot nesta conversa' });
  const quem = faixa.locator('[data-quem-responde]');

  await expect(faixa).toContainText('Bot calado: a conversa aguarda uma pessoa da equipe');

  await expect(quem).toHaveText(
    'Quem responde: a equipe · o negócio entrou numa etapa do funil que para o bot',
  );

  await expect(quem).toHaveAttribute('data-quem-responde', 'etapa_parar_bot');

  await faixa.getByRole('button', { name: 'Devolver ao bot' }).click();

  await expect.poll(() => backend.devolucoes).toBe(1);
  await expect(quem).toHaveText('Quem responde: o bot · ele responde sozinho');
});

test('quem responde (S2-AJ04): modo observação e back sem o campo', async ({ page }) => {
  const backend = criarBackend(
    user,
    estado({
      quemResponde: {
        responde: 'humano',
        motivo: 'Modo observação.',
        regraAplicada: 'observacao',
        observa: true,
      },
    }),
  );
  const conversa = await abrirConversa(page, backend);
  const faixa = conversa.getByRole('region', { name: 'Bot nesta conversa' });

  await expect(faixa.locator('[data-quem-responde]')).toHaveText(
    'Quem responde: a equipe · modo observação: o bot só registra o que responderia',
  );

  // Back anterior ao S2-AJ04: a faixa fica como era, sem a linha.
  backend.bot = estado();
  await page.reload();

  await expect(faixa).toContainText('Bot ativo: responde sozinho');
  await expect(faixa.locator('[data-quem-responde]')).toHaveCount(0);
});
