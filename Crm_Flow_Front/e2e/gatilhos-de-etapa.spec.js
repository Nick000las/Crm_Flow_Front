/**
 * @file E2E da seção "Etapas do funil" (S2-A09), com a API mockada: o DONO marca "Parar o bot ao
 * entrar" só com o teclado, escolhe a rotina e salva; rotina indisponível avisa; 409 mostra o
 * conflito; o OPERADOR não vê a edição.
 */
import { expect, test } from '@playwright/test';

const usuario = (role) => ({
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.ia'],
});

const CAMINHO = '/atendimento/configuracao/gatilhos-de-etapa';
const etapa = (chave, nome, extra = {}) => ({
  chave,
  nome,
  categoria: 'aberto',
  pararBot: false,
  rotinaId: null,
  rotinaIndisponivel: false,
  ...extra,
});
const corpoPadrao = (extra = {}) => ({
  funis: [
    {
      id: 'f1',
      nome: 'Vendas',
      tipo: 'vendas',
      etapas: [
        etapa('novo', 'Novo'),
        etapa('proposta', 'Proposta'),
        etapa('ganho', 'Fechado', { categoria: 'ganho' }),
        etapa('perdido', 'Perdido', { categoria: 'perdido' }),
      ],
    },
  ],
  rotinas: [
    { id: 'r1', titulo: 'Recomendar produto' },
    { id: 'r2', titulo: 'Responder objeções' },
  ],
  ignorados: 0,
  versao: 2,
  atualizadoEm: null,
  atualizadoPor: null,
  ...extra,
});

async function mockApi(page, { role = 'DONO', dados = corpoPadrao(), respostaDoPut } = {}) {
  const user = usuario(role);
  const gravacoes = [];

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/configuracao/bot') {
      data = { ligado: true, canais: [] };
    } else if (path === CAMINHO && request.method() === 'PUT') {
      gravacoes.push(request.postDataJSON());

      if (respostaDoPut) {
        await route.fulfill(respostaDoPut);

        return;
      }

      data = { ...dados, versao: dados.versao + 1 };
    } else if (path === CAMINHO) {
      data = dados;
    }

    await route.fulfill({ json: data });
  });

  return gravacoes;
}

test('DONO marca "Parar o bot" pelo teclado, escolhe a rotina e salva', async ({ page }) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/etapas');

  await expect(page.getByText(/A etapa do negócio e o bot são coisas separadas/)).toBeVisible();
  await expect(page.getByText(/nunca troca uma rotina que já está em andamento/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Vendas' })).toBeVisible();
  await expect(page.getByText('Ganho', { exact: true })).toBeVisible();

  const salvar = page.getByRole('button', { name: 'Salvar etapas' });

  await expect(salvar).toBeDisabled();

  const parar = page.getByRole('switch', {
    name: 'Parar o bot ao entrar na etapa Proposta do funil Vendas',
  });

  await parar.focus();
  await page.keyboard.press('Space');
  await expect(parar).toBeChecked();

  const rotina = page.getByRole('combobox', {
    name: 'Rotina preferida da etapa Proposta do funil Vendas',
  });

  await rotina.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('option', { name: 'Responder objeções' }).click();

  await expect(salvar).toBeEnabled();
  await salvar.click();

  await expect(page.getByText('Etapas do funil salvas.')).toBeVisible();

  expect(gravacoes).toEqual([
    {
      etapas: [{ pipelineId: 'f1', etapa: 'proposta', pararBot: true, rotinaId: 'r2' }],
      versaoAtual: 2,
    },
  ]);
});

test('rotina indisponível avisa, mostra "Nenhuma" e salva null', async ({ page }) => {
  const dados = corpoPadrao({
    funis: [
      {
        id: 'f1',
        nome: 'Vendas',
        tipo: 'vendas',
        etapas: [etapa('proposta', 'Proposta', { rotinaId: 'r9', rotinaIndisponivel: true })],
      },
    ],
    ignorados: 2,
  });
  const gravacoes = await mockApi(page, { dados });

  await page.goto('/atendimento/configuracoes/etapas');

  await expect(
    page.getByText(
      'A rotina escolhida foi desativada ou apagada. O bot ignora esta preferência até você escolher outra.',
    ),
  ).toBeVisible();

  await expect(page.getByText(/2 configurações antigas apontavam/)).toBeVisible();

  await expect(
    page.getByRole('combobox', { name: 'Rotina preferida da etapa Proposta do funil Vendas' }),
  ).toContainText('Nenhuma');

  await page.getByRole('button', { name: 'Salvar etapas' }).click();

  await expect(page.getByText('Etapas do funil salvas.')).toBeVisible();
  expect(gravacoes).toEqual([{ etapas: [], versaoAtual: 2 }]);
});

test('409 mostra a mensagem de conflito com a ação de recarregar', async ({ page }) => {
  await mockApi(page, {
    respostaDoPut: {
      status: 409,
      json: {
        statusCode: 409,
        error: { code: 'RESOURCE_CONFLICT', message: 'A versão mudou.' },
      },
    },
  });

  await page.goto('/atendimento/configuracoes/etapas');

  await page
    .getByRole('switch', { name: 'Parar o bot ao entrar na etapa Novo do funil Vendas' })
    .click();

  await page.getByRole('button', { name: 'Salvar etapas' }).click();

  await expect(
    page.getByText('Outra pessoa salvou enquanto você editava. Recarregue e refaça a mudança.'),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Recarregar' }).click();

  await expect(
    page.getByRole('switch', { name: 'Parar o bot ao entrar na etapa Novo do funil Vendas' }),
  ).not.toBeChecked();
});

test('erro de campo aparece junto da linha', async ({ page }) => {
  await mockApi(page, {
    respostaDoPut: {
      status: 400,
      json: {
        statusCode: 400,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Dados inválidos',
          fields: { 'etapas.0.rotinaId': ['Escolha uma rotina ativa desta conta'] },
        },
      },
    },
  });

  await page.goto('/atendimento/configuracoes/etapas');

  await page
    .getByRole('switch', { name: 'Parar o bot ao entrar na etapa Novo do funil Vendas' })
    .click();

  await page.getByRole('button', { name: 'Salvar etapas' }).click();

  await expect(
    page.locator('[data-etapa="novo"]').getByText('Escolha uma rotina ativa desta conta'),
  ).toBeVisible();
});

test('sem rotinas ativas o seletor fica desabilitado e explica', async ({ page }) => {
  await mockApi(page, { dados: corpoPadrao({ rotinas: [] }) });

  await page.goto('/atendimento/configuracoes/etapas');

  await expect(
    page.getByRole('combobox', { name: 'Rotina preferida da etapa Novo do funil Vendas' }),
  ).toBeDisabled();

  await expect(
    page.getByText('Ative uma rotina em Rotinas para poder escolher').first(),
  ).toBeVisible();
});

test('sem funis ensina a criar um no CRM', async ({ page }) => {
  await mockApi(page, { dados: corpoPadrao({ funis: [] }) });

  await page.goto('/atendimento/configuracoes/etapas');

  await expect(page.getByText('Crie um funil no CRM para configurar as etapas.')).toBeVisible();
});

test('o OPERADOR não chega à tela das etapas', async ({ page }) => {
  await mockApi(page, { role: 'OPERADOR' });
  await page.goto('/atendimento/configuracoes/etapas');

  await expect(page).not.toHaveURL(/\/etapas/);
  await expect(page.getByRole('switch')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Salvar etapas' })).toHaveCount(0);
});
