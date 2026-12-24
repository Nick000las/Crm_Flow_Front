/**
 * @file E2E da navegação das Configurações do Atendimento, com a API mockada: 6 grupos com abas, o
 * seletor único no celular, as rotas antigas redirecionando, a barra única de salvar e o caminho de
 * ida e volta da configuração guiada.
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

async function mockApi(page, { recusarLigar = false } = {}) {
  const puts = [];
  const respostas = {
    '/auth/session': { accessToken: 'test-access-token', user },
    '/me': user,
    '/notificacoes': { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 },
    '/notificacoes/nao-lidas': { total: 0 },
    '/atendimento/conversas': { itens: [], proximoCursor: null },
    '/atendimento/etiquetas': { itens: [], limite: 50 },
    [`${BASE}/bot`]: { ligado: false, canais: [] },
    [`${BASE}/instrucoes`]: { instrucoes: 'Somos um salão.', limite: 4000 },
    [`${BASE}/promessas-proibidas`]: {
      promessas: [],
      limites: { itens: 30, caracteresMin: 3, caracteresMax: 80 },
      padrao: [],
      dasInstrucoes: [],
    },
    [`${BASE}/rotinas`]: { itens: [], limites: {} },
    [`${BASE}/rotinas/modelos`]: { itens: [] },
    [`${BASE}/ferramentas`]: {
      itens: [],
      observacao: { ligado: false },
      tetoDeDesconto: { percentualMaximo: null, porProduto: [] },
    },
    [`${BASE}/testes-do-bot`]: { ultimaExecucao: null, publicacoes: [], emAndamento: false },
    [`${BASE}/testes-do-bot/conferencia`]: { inconsistencias: [] },
  };

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');

    if (request.method() === 'PUT' && path === `${BASE}/bot` && recusarLigar) {
      await route.fulfill({
        status: 409,
        json: {
          statusCode: 409,
          error: {
            code: 'RESOURCE_CONFLICT',
            message: 'O bot não pode ser ligado.',
            details: { codigo: 'BOT_NAO_PODE_LIGAR', bloqueios: 1 },
          },
        },
      });

      return;
    }

    if (request.method() === 'PUT') {
      const corpo = request.postDataJSON();

      puts.push([path, corpo]);

      if (path === `${BASE}/instrucoes`) {
        respostas[path] = { ...respostas[path], ...corpo };
      } else if (path === `${BASE}/promessas-proibidas`) {
        respostas[path] = { ...respostas[path], ...corpo };
      }
    }

    await route.fulfill({ json: { statusCode: 200, data: respostas[path] ?? [] } });
  });

  return puts;
}

const grupos = (page) =>
  page.getByRole('navigation', { name: 'Seções de configuração do atendimento' });

test('6 grupos ao lado e as abas do grupo aberto', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await mockApi(page);
  await page.goto(CONFIG);

  await expect(page).toHaveURL(/configuracoes\/bot$/);
  await expect(grupos(page).getByRole('link')).toHaveCount(6);

  await grupos(page).getByRole('link', { name: 'Como o bot age' }).click();
  await expect(page).toHaveURL(/configuracoes\/autonomia$/);
  await expect(page.getByRole('tab')).toHaveCount(5);

  await page.getByRole('tab', { name: 'Rotinas' }).click();
  await expect(page).toHaveURL(/configuracoes\/rotinas$/);

  await expect(grupos(page).getByRole('link', { name: 'Como o bot age' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('no celular, um seletor só leva a qualquer seção', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page);
  await page.goto(CONFIG);

  await expect(page.getByRole('tab')).toHaveCount(0);
  await expect(grupos(page).getByRole('link')).toHaveCount(0);

  await page.getByRole('combobox', { name: 'Seção' }).selectOption({ label: 'Etiquetas' });
  await expect(page).toHaveURL(/configuracoes\/etiquetas$/);
});

for (const [antiga, nova] of [
  ['/atendimento/canais', `${CONFIG}/canais`],
  ['/atendimento/etiquetas', `${CONFIG}/etiquetas`],
  ['/atendimento/configuracao-guiada?passo=teste', `${CONFIG}/guiada?passo=teste`],
  [`${CONFIG}/visao`, `${CONFIG}/autonomia`],
  [`${CONFIG}/politicas`, `${CONFIG}/instrucoes`],
]) {
  test(`a rota antiga ${antiga} continua abrindo`, async ({ page }) => {
    await mockApi(page);
    await page.goto(antiga);
    await expect(page).toHaveURL((url) => `${url.pathname}${url.search}` === nova);

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Configurações do atendimento',
    );
  });
}

test('uma barra só salva e descarta tudo o que mudou na tela', async ({ page }) => {
  const puts = await mockApi(page);

  await page.goto(`${CONFIG}/instrucoes`);

  const barra = page.getByRole('group', { name: 'Alterações não salvas' });
  const texto = page.getByRole('textbox', { name: 'Sobre a empresa' });
  const promessa = page.getByRole('textbox', { name: 'Nova promessa proibida' });

  await expect(texto).toHaveValue('Somos um salão.');
  await expect(barra).toHaveCount(0);

  await texto.fill('Outro texto');
  await promessa.fill('frete grátis');
  await expect(barra).toBeVisible();
  await barra.getByRole('button', { name: 'Descartar' }).click();
  await expect(texto).toHaveValue('Somos um salão.');
  await expect(promessa).toHaveValue('');
  await expect(barra).toHaveCount(0);

  await texto.fill('Outro texto');
  await promessa.fill('frete grátis');
  await barra.getByRole('button', { name: 'Salvar' }).click();
  await expect(barra).toHaveCount(0);

  expect(puts).toHaveLength(2);

  expect(puts).toEqual(
    expect.arrayContaining([
      [`${BASE}/instrucoes`, { instrucoes: 'Outro texto' }],
      [`${BASE}/promessas-proibidas`, { promessas: ['frete grátis'] }],
    ]),
  );
});

test('quem vem da configuração guiada vê o passo e volta para ele', async ({ page }) => {
  await mockApi(page);
  await page.goto(`${CONFIG}/guiada?passo=modelo`);
  await page.getByRole('link', { name: 'Ver exemplos de rotina' }).click();

  await expect(page.getByText('Passo 3 de 5')).toBeVisible();
  await page.getByRole('link', { name: 'Voltar à configuração guiada' }).click();
  await expect(page).toHaveURL(/configuracoes\/guiada\?passo=modelo$/);
});

test('com o passo pronto, a faixa leva ao próximo', async ({ page }) => {
  await mockApi(page);
  await page.goto(`${CONFIG}/guiada?passo=empresa`);
  await page.getByRole('link', { name: 'Cidades e promessas proibidas' }).click();

  await expect(page.getByText('Pronto.', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Ir para o passo 3' }).click();
  await expect(page).toHaveURL(/configuracoes\/guiada\?passo=modelo$/);
});

test('ligar com pendência leva ao passo que mostra o que corrigir', async ({ page }) => {
  await mockApi(page, { recusarLigar: true });
  await page.goto(`${CONFIG}/bot`);
  await page.getByRole('switch', { name: 'Bot ligado' }).click();

  await expect(page).toHaveURL(/configuracoes\/guiada\?passo=ligar$/);
  await expect(page.getByRole('region', { name: 'Conferência da configuração' })).toBeVisible();
});
