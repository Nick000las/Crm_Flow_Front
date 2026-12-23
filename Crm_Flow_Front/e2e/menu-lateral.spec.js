/**
 * @file E2E do menu lateral: fechar e abrir no mesmo lugar (desktop e celular) e largura
 * redimensionável pela borda, por teclado e lembrada no navegador.
 */
import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  nome: 'Dora Dona',
  email: 'dora@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['crm'],
  featuresAtivas: [],
};

async function abrir(page) {
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api/, '');
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/auth/preferencias') {
      data = { menu: { recolhido: false, gruposAbertos: [] } };
    }

    await route.fulfill({ json: data });
  });

  await page.goto('/dashboard');
}

const centro = async (locator) => {
  const caixa = await locator.boundingBox();

  return { x: caixa.x + caixa.width / 2, y: caixa.y + caixa.height / 2 };
};
const menu = (page) => page.getByRole('complementary', { name: 'Navegação do Matiz' });
const separador = (page) => page.getByRole('separator', { name: 'Redimensionar menu' });
const largura = async (page) => (await menu(page).boundingBox()).width;

test('recolher e expandir ficam no mesmo ponto, por clique e pelo atalho', async ({ page }) => {
  await abrir(page);

  const fechar = page.getByRole('button', { name: 'Recolher menu' });
  const antes = await centro(fechar);

  await fechar.click();

  const abrirMenu = page.getByRole('button', { name: 'Expandir menu' });

  await expect.poll(() => largura(page)).toBe(64);
  expect(await centro(abrirMenu)).toEqual(antes);
  await expect(separador(page)).toHaveCount(0);
  await abrirMenu.click();
  await expect.poll(() => largura(page)).toBe(256);
  expect(await centro(fechar)).toEqual(antes);
  await page.keyboard.press('[');
  await expect(abrirMenu).toBeVisible();
});

test('a borda redimensiona, lembra a largura, volta ao padrão e recolhe', async ({ page }) => {
  await abrir(page);

  const arrastarAte = async (x) => {
    const inicio = await centro(separador(page));

    await page.mouse.move(inicio.x, inicio.y);
    await page.mouse.down();
    await page.mouse.move(x, inicio.y, { steps: 5 });
    await page.mouse.up();
  };

  await arrastarAte(320);
  await expect(separador(page)).toHaveAttribute('aria-valuenow', '320');
  await arrastarAte(900);
  await expect.poll(() => largura(page)).toBe(400);

  await page.reload();
  await expect.poll(() => largura(page)).toBe(400);

  await separador(page).dblclick();
  await expect.poll(() => largura(page)).toBe(256);
  await separador(page).focus();
  await page.keyboard.press('ArrowRight');
  await expect(separador(page)).toHaveAttribute('aria-valuenow', '272');
  // A largura anima: arrastar antes do fim erraria a borda.
  await expect.poll(() => largura(page)).toBe(272);

  await arrastarAte(60);
  await expect.poll(() => largura(page)).toBe(64);
  await page.getByRole('button', { name: 'Expandir menu' }).click();
  await expect.poll(() => largura(page)).toBe(272);
});

test('no celular o botão de fechar fica onde estava o de abrir, sem redimensionar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page);

  const abrirMenu = page.getByRole('button', { name: /abrir menu de navegação/ });
  const icone = await centro(abrirMenu.locator('svg'));

  await abrirMenu.click();

  const fechar = page.getByRole('dialog').getByRole('button', { name: 'Fechar menu' });

  // A gaveta entra deslizando: espera parar antes de comparar.
  await expect.poll(async () => Math.abs((await centro(fechar)).x - icone.x)).toBeLessThan(5);
  expect(Math.abs((await centro(fechar)).y - icone.y)).toBeLessThan(5);
  await expect(separador(page)).toHaveCount(0);
  await fechar.click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
