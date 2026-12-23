/**
 * @file E2E da resposta ao clique com as telas carregadas sob demanda: menu e esqueleto aparecem
 * antes de o código da tela chegar, a intenção (mouse) adianta o código, e o arquivo que sumiu
 * depois de uma publicação recarrega a página uma vez só.
 */
import { expect, test } from '@playwright/test';

import { simularApiDasTelas } from './helpers/api-das-telas.js';

// O service worker guarda os arquivos e esconderia o que estes testes controlam.
test.use({ serviceWorkers: 'block' });

const CODIGO_DA_PREVISAO = '**/assets/forecast-page-*.js';
const noMenu = (page, nome) =>
  page.getByRole('navigation', { name: 'Módulos' }).getByRole('link', { name: nome, exact: true });

/** Sem a fila ociosa, o código só vem pela intenção ou pelo clique. */
async function abrirInicio(page) {
  await page.addInitScript(() => {
    window.requestIdleCallback = () => 0;
  });

  await simularApiDasTelas(page);
  await page.goto('/dashboard');
  await expect(noMenu(page, 'Previsão de vendas')).toBeVisible();
}

test('o clique marca o menu e mostra o esqueleto antes de o código chegar', async ({ page }) => {
  let liberar;
  const liberado = new Promise((resolve) => {
    liberar = resolve;
  });

  await page.route(CODIGO_DA_PREVISAO, async (route) => {
    await liberado;
    await route.continue();
  });

  await abrirInicio(page);
  await noMenu(page, 'Previsão de vendas').click();

  await expect(noMenu(page, 'Previsão de vendas')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('[data-esqueleto="previsao"]')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Olá, Dora' })).toBeHidden();

  liberar();
  await expect(page.getByRole('heading', { level: 1, name: 'Previsão de vendas' })).toBeVisible();
  await expect(page.locator('[data-esqueleto]')).toHaveCount(0);
});

test('abrir um quadro mostra o esqueleto dele no clique, com a mesma entrada das outras telas', async ({
  page,
}) => {
  await abrirInicio(page);
  await noMenu(page, 'Kanban').click();

  const quadro = page.locator('#conteudo-principal a[href="/kanban?quadro=b1"]');

  await expect(quadro).toBeVisible();

  // A entrada da galeria acaba antes: a animação contada abaixo é a do quadro.
  await expect
    .poll(() => page.locator('.page-transition').evaluate((el) => el.getAnimations().length))
    .toBe(0);

  // O clique responde na hora: o esqueleto e a animação já existem quando o evento termina.
  const noClique = await quadro.evaluate((link) => {
    link.click();

    return Promise.resolve().then(() => ({
      esqueleto: document.querySelector('[data-esqueleto="quadro"]') !== null,
      entradas: document.querySelector('.page-transition').getAnimations().length,
    }));
  });

  expect(noClique).toEqual({ esqueleto: true, entradas: 1 });
  await expect(page.getByText('Tarefa 1.1', { exact: true })).toBeVisible();
  await expect(page.locator('[data-esqueleto]')).toHaveCount(0);
});

test('passar o mouse no menu já pede o código da tela', async ({ page }) => {
  await abrirInicio(page);

  const pedido = page.waitForRequest(CODIGO_DA_PREVISAO);

  await noMenu(page, 'Previsão de vendas').hover();
  await pedido;
  await expect(page).toHaveURL(/\/dashboard$/);
});

test('arquivo que sumiu após publicar: recarrega uma vez e abre a tela', async ({ page }) => {
  let sumiu = true;
  let aberturas = 0;

  page.on('request', (request) => {
    aberturas += request.isNavigationRequest() ? 1 : 0;
    // A recarga traz o index novo, que aponta para arquivos que existem.
    sumiu = aberturas < 2;
  });

  await page.route(CODIGO_DA_PREVISAO, (route) =>
    sumiu ? route.fulfill({ status: 404 }) : route.continue(),
  );

  await abrirInicio(page);
  await noMenu(page, 'Previsão de vendas').click();

  await expect(page.getByRole('heading', { level: 1, name: 'Previsão de vendas' })).toBeVisible();
  expect(aberturas).toBe(2);
});

test('arquivo que segue faltando: não entra em ciclo e oferece tentar de novo', async ({
  page,
}) => {
  let aberturas = 0;

  page.on('request', (request) => {
    aberturas += request.isNavigationRequest() ? 1 : 0;
  });

  await page.route(CODIGO_DA_PREVISAO, (route) => route.fulfill({ status: 404 }));
  await abrirInicio(page);
  await noMenu(page, 'Previsão de vendas').click();

  await expect(page.getByRole('heading', { name: 'Esta tela não carregou' })).toBeVisible();
  expect(aberturas).toBe(2);

  // O resto do app segue funcionando.
  await noMenu(page, 'Leads').click();
  await expect(page.getByText('Pessoa 1 da Silva').first()).toBeVisible();
});
