/**
 * @file E2E dos grupos do menu lateral (S2-020): abrir e fechar pela seta, lembrar por usuário
 * (GET/PUT /auth/preferencias mockados), grupo da tela aberto sozinho sem gravar, lista
 * flutuante com o menu recolhido (mouse e teclado) e o mesmo grupo no celular.
 */
import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  nome: 'Dora Dona',
  email: 'dora@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['crm', 'atendimento'],
  featuresAtivas: [
    'crm.forecast',
    'crm.formularios',
    'atendimento.inbox',
    'atendimento.canal_whatsapp',
    'atendimento.ia',
  ],
};

/** O back falso das preferências: o que o PUT grava é o que o GET devolve depois. */
async function mockApi(page, { recolhido = false, gruposAbertos = [] } = {}) {
  const servidor = { menu: { recolhido, gruposAbertos }, puts: [] };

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
    } else if (path === '/auth/preferencias' && request.method() === 'PUT') {
      const { menu } = request.postDataJSON();

      servidor.puts.push(menu);
      servidor.menu = { ...servidor.menu, ...menu };
      data = { menu: servidor.menu };
    } else if (path === '/auth/preferencias') {
      data = { menu: servidor.menu };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/conversas/contagens') {
      data = {};
    }

    if (data === undefined) {
      await route.fulfill({
        status: 404,
        json: { statusCode: 404, data: null, error: { code: 'NOT_FOUND', message: 'Sem mock.' } },
      });

      return;
    }

    await route.fulfill({ status: 200, json: { statusCode: 200, data } });
  });

  return servidor;
}

const menu = (page) => page.getByRole('navigation', { name: 'Módulos' });
const grupo = (page, nome) => menu(page).getByRole('button', { name: nome, exact: true });

test('abre e fecha o grupo pela seta e lembra depois de recarregar', async ({ page }) => {
  const servidor = await mockApi(page, { gruposAbertos: ['atendimento'] });

  await page.goto('/dashboard');
  await expect(menu(page)).toBeVisible();

  await expect(grupo(page, 'Atendimento')).toHaveAttribute('aria-expanded', 'true');
  await expect(grupo(page, 'CRM')).toHaveAttribute('aria-expanded', 'false');

  await expect(
    menu(page).getByRole('link', { name: 'Configurações do Atendimento' }),
  ).toBeVisible();

  await expect(menu(page).getByRole('link', { name: 'Leads' })).toHaveCount(0);

  await grupo(page, 'CRM').click();
  await expect(grupo(page, 'CRM')).toHaveAttribute('aria-expanded', 'true');
  await expect(menu(page).getByRole('link', { name: 'Leads' })).toBeVisible();
  await expect(menu(page).getByRole('link', { name: 'Negócios' })).toBeVisible();
  await expect(menu(page).getByRole('link', { name: 'Previsão de vendas' })).toBeVisible();
  await expect(menu(page).getByRole('link', { name: 'Formulários' })).toBeVisible();
  await expect(menu(page).getByRole('link', { name: 'Configurações do CRM' })).toBeVisible();

  await grupo(page, 'Atendimento').click();
  await expect(grupo(page, 'Atendimento')).toHaveAttribute('aria-expanded', 'false');

  await expect(menu(page).getByRole('link', { name: 'Configurações do Atendimento' })).toHaveCount(
    0,
  );

  await expect.poll(() => servidor.menu.gruposAbertos).toEqual(['crm']);

  await page.reload();
  await expect(grupo(page, 'CRM')).toHaveAttribute('aria-expanded', 'true');
  await expect(grupo(page, 'Atendimento')).toHaveAttribute('aria-expanded', 'false');
});

test('a seção atual fica destacada e o grupo dela abre sozinho sem gravar', async ({ page }) => {
  const servidor = await mockApi(page);

  await page.goto('/crm/forecast');

  await expect(grupo(page, 'CRM')).toHaveAttribute('aria-expanded', 'true');

  await expect(menu(page).getByRole('link', { name: 'Previsão de vendas' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  await expect(menu(page).getByRole('link', { name: 'Leads' })).not.toHaveAttribute('aria-current');
  await expect(grupo(page, 'Atendimento')).toHaveAttribute('aria-expanded', 'false');

  await menu(page).getByRole('link', { name: 'Configurações do CRM' }).click();
  await expect(page).toHaveURL(/\/crm\/configuracoes/);

  await expect(menu(page).getByRole('link', { name: 'Configurações do CRM' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  // Dois cliques chegam a qualquer seção: abrir o grupo e escolher.
  await grupo(page, 'Atendimento').click();
  await menu(page).getByRole('link', { name: 'Mensagens prontas' }).click();
  await expect(page).toHaveURL(/\/atendimento\/respostas-rapidas/);

  // A aba ao lado mantém o item do menu aceso.
  await page.getByRole('link', { name: 'Mensagens aprovadas' }).click();
  await expect(page).toHaveURL(/\/atendimento\/templates/);

  await expect(menu(page).getByRole('link', { name: 'Mensagens prontas' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  // Abrir por navegação nunca gravou; só o clique na seta gravou.
  await expect.poll(() => servidor.puts).toEqual([{ gruposAbertos: ['atendimento'] }]);
});

test('a pessoa pode fechar o grupo da tela atual e abrir de novo', async ({ page }) => {
  await mockApi(page);

  await page.goto('/crm/forecast');
  await grupo(page, 'CRM').click();
  await expect(grupo(page, 'CRM')).toHaveAttribute('aria-expanded', 'false');
  await grupo(page, 'CRM').click();
  await expect(grupo(page, 'CRM')).toHaveAttribute('aria-expanded', 'true');
});

test('menu recolhido: lista flutuante por mouse e por teclado', async ({ page }) => {
  await mockApi(page, { recolhido: true });

  await page.goto('/dashboard');
  await expect(menu(page)).toBeVisible();

  const icone = menu(page).getByRole('button', { name: 'CRM, seções' });

  await icone.hover();

  const lista = page.getByRole('menu');

  await expect(lista).toBeVisible();
  await expect(lista.getByRole('menuitem', { name: 'Leads' })).toBeVisible();
  await expect(lista.getByRole('menuitem', { name: 'Negócios' })).toBeVisible();
  await expect(lista.getByRole('menuitem', { name: 'Previsão de vendas' })).toBeVisible();
  await expect(lista.getByRole('menuitem', { name: 'Configurações do CRM' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(lista).toBeHidden();

  // Teclado: foco no ícone, seta para baixo abre e leva ao primeiro item.
  await icone.focus();
  await page.keyboard.press('ArrowDown');
  await expect(lista.getByRole('menuitem', { name: 'Leads' })).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect(lista.getByRole('menuitem', { name: 'Negócios' })).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect(lista.getByRole('menuitem', { name: 'Previsão de vendas' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(lista).toBeHidden();
  await expect(icone).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(lista.getByRole('menuitem', { name: 'Leads' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(lista.getByRole('menuitem', { name: 'Previsão de vendas' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/crm\/forecast/);
});

test('no celular o grupo abre e fecha do mesmo jeito', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await mockApi(page);

  await page.goto('/dashboard');
  await page.getByRole('button', { name: /abrir menu de navegação/ }).click();

  const gaveta = page.getByRole('dialog');
  const crm = gaveta.getByRole('button', { name: 'CRM', exact: true });

  await expect(crm).toHaveAttribute('aria-expanded', 'false');
  await crm.click();
  await expect(crm).toHaveAttribute('aria-expanded', 'true');

  await gaveta.getByRole('link', { name: 'Previsão de vendas' }).click();
  await expect(page).toHaveURL(/\/crm\/forecast/);
  await expect(gaveta).toBeHidden();
});
