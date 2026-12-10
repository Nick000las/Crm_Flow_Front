/**
 * @file E2E do editor de funil único (S2-009, T8): o lápis do quadro só para a gestão, abrir e fechar
 * por `?editar=funil` mantendo quadro, URL e foco, o botão voltar fechando, e o mesmo editor em
 * Configurações → Funis (com `?pipeline=` preservado). Back falso, sem servidor real.
 */
import { expect, test } from '@playwright/test';

const usuario = (role) => ({
  id: 'u1',
  nome: 'Dora Dona',
  email: 'dora@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['crm', 'kanban'],
  featuresAtivas: ['crm.layout', 'crm.regras'],
});

const semAutomacao = {
  ativa: false,
  origemId: null,
  statusInicial: null,
  regraDoDono: 'person_owner',
  donoId: null,
};
const etapa = (id, key, label, category, extra = {}) => ({
  id,
  key,
  label,
  category,
  ativo: true,
  color: null,
  usos: 0,
  position: 0,
  ...extra,
});

const pipelines = [
  {
    id: 'p1',
    nome: 'Vendas',
    tipo: 'sales',
    position: 0,
    padrao: true,
    ativo: true,
    visivelOperador: true,
    oportunidades: 3,
    automacao: semAutomacao,
    status: [
      etapa('s1', 'novo', 'Novo', 'aberto', { staleDays: 7 }),
      etapa('s2', 'ganho', 'Ganho', 'ganho', { probabilidadePadrao: 100 }),
      etapa('s3', 'perdido', 'Perdido', 'perdido', { probabilidadePadrao: 0 }),
    ],
  },
  {
    id: 'p2',
    nome: 'Pós-venda',
    tipo: 'service',
    position: 1,
    padrao: false,
    ativo: true,
    visivelOperador: true,
    oportunidades: 0,
    automacao: {
      ativa: true,
      origemId: 'p1',
      statusInicial: 'entrada',
      regraDoDono: 'person_owner',
      donoId: null,
    },
    status: [
      etapa('t1', 'entrada', 'Entrada', 'aberto'),
      etapa('t2', 'concluido', 'Concluído', 'ganho'),
      etapa('t3', 'cancelado', 'Cancelado', 'perdido'),
    ],
  },
];

async function mockApi(page, role) {
  const user = usuario(role);
  const quadro = '/kanban/quadros/crm_oportunidades';

  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api/, '');
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/crm/configuracoes/pipelines') {
      data = pipelines;
    } else if (path.startsWith(`${quadro}/`) && path.endsWith('/colunas')) {
      data = pipelines
        .find((item) => path.includes(`/${item.id}/`))
        .status.map(({ key, label, category }) => ({
          ref: key,
          nome: label,
          categoria: category,
          ativa: true,
        }));
    } else if (path.endsWith('/cards/busca')) {
      data = { proximoCursor: null, itens: [] };
    } else if (path.endsWith('/resumo')) {
      data = { total: 0, soma: 0 };
    } else if (path.startsWith('/notificacoes')) {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/crm/usuarios') {
      data = [{ id: 'u1', nome: 'Dora Dona' }];
    }

    await route.fulfill({ json: { statusCode: 200, data } });
  });
}

const editor = (page, nome) => page.getByRole('dialog', { name: nome });
const lapis = (page) => page.getByRole('button', { name: 'Editar funil' });

test('o lápis aparece para o DONO, abre por ?editar=funil e fecha mantendo quadro, URL e foco', async ({
  page,
}) => {
  await mockApi(page, 'DONO');
  await page.goto('/kanban/pipeline/p1?busca=ana');

  await expect(page.getByRole('heading', { name: 'Novo' })).toBeVisible();
  await lapis(page).click();

  const painel = editor(page, 'Funil Vendas');

  await expect(painel).toBeVisible();
  await expect(page).toHaveURL(/\/kanban\/pipeline\/p1\?busca=ana&editar=funil$/);

  for (const aba of ['Etapas', 'Cartão', 'Automações', 'Acesso']) {
    await expect(painel.getByRole('tab', { name: aba })).toBeVisible();
  }

  await expect(painel.getByText('Esfria após 7 dias')).toBeVisible();

  await painel.getByRole('tab', { name: 'Cartão' }).click();

  await expect(
    painel.getByRole('link', { name: 'Configurações → Layout do lead' }),
  ).toHaveAttribute('href', '/crm/configuracoes/layout');

  await painel.getByRole('tab', { name: 'Automações' }).click();

  await expect(painel.getByRole('link', { name: 'Pós-venda' })).toHaveAttribute(
    'href',
    '/kanban/pipeline/p2',
  );

  await painel.getByRole('tab', { name: 'Acesso' }).click();
  await expect(painel.getByRole('switch', { name: 'Visível para operadores' })).toBeChecked();

  await page.keyboard.press('Escape');
  await expect(painel).toBeHidden();
  await expect(page).toHaveURL(/\/kanban\/pipeline\/p1\?busca=ana$/);
  await expect(page.getByRole('heading', { name: 'Novo' })).toBeVisible();
  await expect(lapis(page)).toBeFocused();
});

test('o botão voltar do navegador fecha o editor, e a URL direta o abre', async ({ page }) => {
  await mockApi(page, 'DONO');
  await page.goto('/kanban/pipeline/p1');
  await lapis(page).click();
  await expect(editor(page, 'Funil Vendas')).toBeVisible();

  await page.goBack();
  await expect(editor(page, 'Funil Vendas')).toBeHidden();
  await expect(page).toHaveURL(/\/kanban\/pipeline\/p1$/);

  await page.goto('/kanban/pipeline/p1?editar=funil');
  await expect(editor(page, 'Funil Vendas')).toBeVisible();
});

test('o OPERADOR não vê o lápis, nem abre o editor pela URL', async ({ page }) => {
  await mockApi(page, 'OPERADOR');
  await page.goto('/kanban/pipeline/p1?editar=funil');

  await expect(page.getByRole('heading', { name: 'Novo' })).toBeVisible();
  await expect(lapis(page)).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: /Funil/ })).toHaveCount(0);
});

test('Configurações → Funis abre o mesmo editor e mantém ?pipeline=', async ({ page }) => {
  await mockApi(page, 'DONO');
  await page.goto('/crm/configuracoes/pipelines?pipeline=p2');

  await expect(page.getByRole('tab', { name: 'Pós-venda', selected: true })).toBeVisible();
  await page.getByRole('button', { name: 'Editar funil' }).click();

  const painel = editor(page, 'Funil Pós-venda');

  await expect(painel).toBeVisible();
  await expect(page).toHaveURL(/\/crm\/configuracoes\/pipelines\?pipeline=p2&editar=funil$/);

  await painel.getByRole('tab', { name: 'Automações' }).click();
  await expect(painel.getByText(/Venda ganha em Vendas cria um card em Entrada/)).toBeVisible();

  await painel.getByRole('tab', { name: 'Acesso' }).click();
  await expect(painel.getByRole('switch', { name: 'Visível para operadores' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(painel).toBeHidden();
  await expect(page).toHaveURL(/\/crm\/configuracoes\/pipelines\?pipeline=p2$/);
  await expect(page.getByRole('button', { name: 'Editar funil' })).toBeFocused();
});

test('em Configurações, o OPERADOR abre o editor só para leitura', async ({ page }) => {
  await mockApi(page, 'OPERADOR');
  await page.goto('/crm/configuracoes/pipelines?pipeline=p1&editar=funil');

  const painel = editor(page, 'Funil Vendas');

  await expect(painel).toBeVisible();
  await painel.getByRole('tab', { name: 'Acesso' }).click();
  await expect(painel.getByText('Este funil é visível para operadores.')).toBeVisible();
  await expect(painel.getByRole('switch')).toHaveCount(0);
});
