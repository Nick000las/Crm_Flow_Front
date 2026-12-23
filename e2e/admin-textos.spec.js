/**
 * @file E2E da área master em português de empresa: nomes legíveis de módulos e recursos,
 * "sem limite" de IA dito como bloqueio e nenhuma tela mais larga que o celular.
 */
import { expect, test } from '@playwright/test';

const MASTER = { id: 'm1', nome: 'Master', email: 'master@example.test', role: 'MASTER' };
const EMPRESA = {
  id: 't1',
  nome: 'Acme Comércio de Materiais de Construção Ltda',
  subdomain: 'acme-comercio-de-materiais',
  status: 'active',
  modulosContratados: ['crm', 'kanban_universal', 'pagamento_inchat', 'estetica_capilar'],
  features: [],
  dataRegion: 'sa-east-1',
  fusoHorario: 'America/Sao_Paulo',
};

async function mockApi(page) {
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api/, '');
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user: MASTER };
    } else if (path === '/me') {
      data = MASTER;
    } else if (path === '/admin/tenants') {
      data = [EMPRESA];
    } else if (path === '/admin/tenants/t1') {
      data = EMPRESA;
    } else if (path === '/admin/features') {
      data = [{ moduleKey: 'crm', featureKey: 'crm.arquivo' }];
    } else if (path.includes('uso-ia')) {
      data = [
        {
          tenantId: 't1',
          nome: EMPRESA.nome,
          totalCentavos: 0,
          tetoCentavos: null,
          percentual: null,
          permitido: false,
          motivo: 'teto_nao_definido',
        },
      ];
    }

    await route.fulfill({ json: data });
  });
}

const semRolagemLateral = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe('Área master no celular', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('empresas e uso de IA cabem na tela', async ({ page }) => {
    await mockApi(page);
    await page.goto('/admin/tenants');
    await expect(page.getByRole('heading', { name: 'Empresas' })).toBeVisible();
    await expect(page.getByRole('link', { name: EMPRESA.nome })).toBeVisible();
    await expect(page.getByText('Kanban, Pagamento na conversa, Estética capilar')).toBeAttached();
    expect(await semRolagemLateral(page)).toBe(true);

    await page.goto('/admin/uso-ia');
    await expect(page.getByText('IA bloqueada (sem limite definido)')).toBeInViewport();
    await expect(page.getByRole('button', { name: /Editar limite/ })).toBeInViewport();
    expect(await semRolagemLateral(page)).toBe(true);
  });
});

test('a empresa mostra recursos pelo nome e listas de região e fuso', async ({ page }) => {
  await mockApi(page);
  await page.goto('/admin/tenants/t1');

  await expect(page.getByRole('checkbox', { name: 'Arquivar leads' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Salvar recursos' })).toBeDisabled();
  await expect(page.getByLabel('Região dos dados')).toHaveValue('sa-east-1');
  await expect(page.getByLabel('Fuso horário')).toHaveValue('America/Sao_Paulo');
});
