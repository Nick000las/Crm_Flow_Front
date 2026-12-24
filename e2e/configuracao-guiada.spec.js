/**
 * @file E2E da configuração guiada do bot, com a API em memória: ligar usa a lista de números que o back
 * devolve, rotina desativada não conclui o passo, IA parada bloqueia, o texto da empresa é escrito no
 * passo, o número salvo inativo avisa e o convite aparece em Conversas e na aba Início.
 */
import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.ia', 'atendimento.inbox', 'atendimento.canal_whatsapp'],
};

const BASE = '/atendimento/configuracao';
const CONFIG = '/atendimento/configuracoes';
const TOKEN = 'EAAG'.padEnd(40, 'x');

const canal = (extra = {}) => ({
  id: 'c1',
  tipo: 'whatsapp',
  nome: 'Recepção',
  numeroExibicao: '+55 11 99999-0000',
  phoneNumberId: '123456789012345',
  wabaId: '987654321',
  estado: 'ativo',
  tokenConfigurado: true,
  ...extra,
});

const rotina = (extra = {}) => ({
  id: 'r1',
  titulo: 'Agendar visita',
  quandoUsar: 'Quando o cliente quiser marcar',
  passos: '1. Pergunte o melhor dia.',
  quandoTermina: null,
  aoTerminar: 'voltar_ao_fluxo',
  ferramentas: [],
  interativas: [],
  ativa: false,
  versao: 1,
  ...extra,
});

/** `numerosDoBot`: o que o back devolve ao ligar (a lista lida pela tela pode ser mais antiga). */
async function mockApi(
  page,
  { canais = [canal()], rotinas = [], instrucoes = '', usoIa = {}, numerosDoBot = [] } = {},
) {
  const estado = {
    canais,
    rotinas,
    instrucoes,
    bot: { ligado: false, canais: [] },
  };
  const escritas = [];

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const metodo = request.method();
    const corpo = ['POST', 'PUT', 'PATCH'].includes(metodo) ? request.postDataJSON() : null;
    let data = [];

    if (metodo !== 'GET' && path.startsWith('/atendimento')) {
      escritas.push([metodo, path, corpo]);
    }

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/conversas') {
      data = { itens: [], proximoCursor: null };
    } else if (path === '/atendimento/conversas/contagens') {
      data = { minhas: 0, semDono: 0, comBot: 0, aguardandoHumano: 0, encerradas: 0 };
    } else if (path === '/atendimento/etiquetas') {
      data = { itens: [], limite: 50 };
    } else if (path === '/atendimento/uso-ia') {
      data = {
        mes: '2026-12',
        totalCentavos: 0,
        tetoCentavos: 5000,
        percentual: 0,
        porModelo: [],
        permitido: true,
        ...usoIa,
      };
    } else if (path === '/atendimento/canais') {
      if (metodo === 'POST') {
        const { token, ...resto } = corpo;

        data = canal({ id: 'novo', estado: 'inativo', ...resto, tokenConfigurado: Boolean(token) });
        estado.canais = [...estado.canais, data];
      } else {
        data = estado.canais;
      }
    } else if (/^\/atendimento\/canais\/[^/]+$/.test(path) && corpo) {
      const id = path.split('/').at(-1);

      estado.canais = estado.canais.map((item) => (item.id === id ? { ...item, ...corpo } : item));
      data = estado.canais.find((item) => item.id === id);
    } else if (path === `${BASE}/bot`) {
      if (metodo === 'PUT') {
        estado.bot = { ligado: corpo.ligado, canais: numerosDoBot };
      }

      data = estado.bot;
    } else if (path.startsWith(`${BASE}/bot/canais/`)) {
      const id = path.split('/').at(-1);

      estado.bot = {
        ...estado.bot,
        canais: estado.bot.canais.map((item) => (item.id === id ? { ...item, ...corpo } : item)),
      };

      data = estado.bot;
    } else if (path === `${BASE}/instrucoes`) {
      estado.instrucoes = corpo?.instrucoes ?? estado.instrucoes;
      data = { instrucoes: estado.instrucoes, limite: 4000 };
    } else if (path === `${BASE}/rotinas`) {
      data = { itens: estado.rotinas, limites: {} };
    } else if (path.endsWith('/ativa')) {
      estado.rotinas = estado.rotinas.map((item) => ({ ...item, ...corpo }));
      [data] = estado.rotinas;
    } else if (path === `${BASE}/rotinas/modelos`) {
      data = { itens: [] };
    } else if (path === `${BASE}/ferramentas`) {
      data = {
        itens: [],
        observacao: { ligado: false },
        tetoDeDesconto: { percentualMaximo: null, porProduto: [] },
      };
    } else if (path === `${BASE}/testes-do-bot`) {
      data = { ultimaExecucao: null, publicacoes: [], emAndamento: false };
    } else if (path === `${BASE}/testes-do-bot/conferencia`) {
      data = { inconsistencias: [] };
    }

    await route.fulfill({ json: { statusCode: 200, data } });
  });

  return { escritas, estado };
}

const numeroDoBot = (extra = {}) => ({
  id: 'c1',
  nome: 'Recepção',
  estado: 'ativo',
  ligado: false,
  ...extra,
});

test('ligar o bot liga o número que só a resposta do back trouxe', async ({ page }) => {
  const { escritas } = await mockApi(page, { numerosDoBot: [numeroDoBot()] });

  await page.goto(`${CONFIG}/guiada?passo=ligar`);
  await page.getByRole('button', { name: 'Ligar o bot' }).click();

  await expect(page.getByText(/Bot ligado\. Ele escreve/)).toBeVisible();

  expect(escritas.map(([metodo, path]) => [metodo, path])).toEqual([
    ['PUT', `${BASE}/bot`],
    ['PUT', `${BASE}/bot/canais/c1`],
  ]);
});

test('nenhum número ligado: avisa em vez de dizer que está pronto', async ({ page }) => {
  await mockApi(page, { numerosDoBot: [numeroDoBot({ estado: 'inativo' })] });

  await page.goto(`${CONFIG}/guiada?passo=ligar`);
  await page.getByRole('button', { name: 'Ligar o bot' }).click();

  await expect(page.getByText(/nenhum número está ativo para ele responder/)).toBeVisible();
  await expect(page.getByText(/Bot ligado\. Ele escreve/)).toHaveCount(0);

  await page.getByRole('link', { name: 'Ver números' }).click();
  await expect(page).toHaveURL(/configuracoes\/canais\?guia=canal$/);
});

test('rotina desativada não conclui o passo; "Ativar agora" conclui', async ({ page }) => {
  const { escritas } = await mockApi(page, { rotinas: [rotina()] });

  await page.goto(`${CONFIG}/guiada?passo=modelo`);
  await expect(page.getByText(/ela está desativada e o bot não a usa/)).toBeVisible();
  await expect(page.getByText('Há ao menos uma rotina ativa.')).toHaveCount(0);

  await page.getByRole('button', { name: 'Ativar agora: Agendar visita' }).click();

  await expect(page.getByText('Há ao menos uma rotina ativa.')).toBeVisible();
  await expect(page.getByText(/ela está desativada e o bot não a usa/)).toHaveCount(0);
  expect(escritas[0].slice(0, 2)).toEqual(['PUT', `${BASE}/rotinas/r1/ativa`]);
  expect(escritas[0][2]).toMatchObject({ ativa: true });
});

test('IA sem limite mensal: aviso no topo e o ligar bloqueado', async ({ page }) => {
  await mockApi(page, {
    usoIa: { permitido: false, motivo: 'teto_nao_definido', tetoCentavos: null, percentual: null },
    numerosDoBot: [numeroDoBot()],
  });

  await page.goto(`${CONFIG}/guiada?passo=ligar`);
  await expect(page.getByRole('alert')).toContainText('O bot ainda não pode responder');
  await expect(page.getByRole('button', { name: 'Ligar o bot' })).toBeDisabled();
  await expect(page.getByText('A inteligência artificial está parada.')).toBeVisible();
});

test('passo 2: escreve sobre a empresa ali mesmo e sair sem salvar pede confirmação', async ({
  page,
}) => {
  const { escritas } = await mockApi(page);

  await page.goto(`${CONFIG}/guiada?passo=empresa`);
  await page.getByRole('textbox', { name: 'Sobre a empresa' }).fill('Somos um salão.');
  await page.getByRole('link', { name: 'Próximo' }).click();

  const confirmacao = page.getByRole('alertdialog');

  await expect(confirmacao).toContainText('Descartar o texto não salvo?');
  await confirmacao.getByRole('button', { name: 'Continuar editando' }).click();
  await expect(confirmacao).toHaveCount(0);

  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByText('O texto sobre a empresa está preenchido.')).toBeVisible();
  expect(escritas).toEqual([['PUT', `${BASE}/instrucoes`, { instrucoes: 'Somos um salão.' }]]);

  await page.getByRole('link', { name: 'Próximo' }).click();
  await expect(page).toHaveURL(/passo=modelo$/);
});

test('conectar número: já ativa por padrão e exige os dados', async ({ page }) => {
  const { escritas } = await mockApi(page, { canais: [] });

  await page.goto(`${CONFIG}/canais?guia=canal`);
  await page.getByRole('button', { name: 'Conectar número' }).first().click();

  const dialogo = page.getByRole('dialog');

  await expect(dialogo.getByRole('checkbox', { name: 'Ativar agora' })).toBeChecked();

  await expect(dialogo.getByRole('link', { name: /Abrir o painel da Meta/ })).toHaveAttribute(
    'href',
    'https://developers.facebook.com/apps/',
  );

  await dialogo.getByLabel('Nome', { exact: true }).fill('Vendas');
  await dialogo.getByLabel(/Phone number ID/).fill('123456789012345');
  await dialogo.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialogo.getByText(/Cole o token de acesso, ou desmarque/)).toBeVisible();
  expect(escritas).toHaveLength(0);

  await dialogo.getByLabel(/WABA ID/).fill('987654321');
  await dialogo.getByLabel('Token de acesso').fill(TOKEN);
  await dialogo.getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByText('Pronto.', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ir para o passo 2' })).toBeVisible();
  expect(escritas[0][2]).toMatchObject({ nome: 'Vendas', estado: 'ativo' });
});

test('número salvo inativo avisa e ativa num clique', async ({ page }) => {
  const { escritas } = await mockApi(page, { canais: [] });

  await page.goto(`${CONFIG}/canais`);
  await page.getByRole('button', { name: 'Conectar número' }).first().click();

  const dialogo = page.getByRole('dialog');

  await dialogo.getByLabel('Nome', { exact: true }).fill('Vendas');
  await dialogo.getByLabel(/Phone number ID/).fill('123456789012345');
  await dialogo.getByLabel(/WABA ID/).fill('987654321');
  await dialogo.getByLabel('Token de acesso').fill(TOKEN);
  await dialogo.getByRole('checkbox', { name: 'Ativar agora' }).click();
  await dialogo.getByRole('button', { name: 'Salvar' }).click();

  const aviso = page.getByText('O número Vendas está inativo e não recebe mensagens.');

  await expect(aviso).toBeVisible();
  await page.getByRole('button', { name: 'Ativar agora' }).click();
  await expect(aviso).toHaveCount(0);
  expect(escritas.at(-1)[2]).toEqual({ estado: 'ativo' });
});

test('convite: aparece no Início e em Conversas, onde dá para dispensar', async ({ page }) => {
  await mockApi(page);

  await page.goto(`${CONFIG}/bot`);
  await expect(page.getByRole('link', { name: 'Começar a configuração guiada' })).toBeVisible();

  await page.goto('/atendimento/inbox');

  const faixa = page.getByRole('region', { name: 'Ligue o seu bot de atendimento' });

  await expect(faixa.getByRole('link', { name: 'Começar' })).toHaveAttribute(
    'href',
    `${CONFIG}/guiada`,
  );

  await faixa.getByRole('button', { name: /esconder este convite/ }).click();
  await expect(faixa).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole('tab').or(page.getByRole('searchbox')).first()).toBeVisible();
  await expect(faixa).toHaveCount(0);
});
