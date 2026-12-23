import { expect, test } from '@playwright/test';

import { entrar } from './ajuda.js';
import { ALFA } from './infra/empresas.js';

test('senha errada é recusada; a certa entra e a sessão sobrevive ao recarregar', async ({
  page,
}) => {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(ALFA.email);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByLabel('Senha', { exact: true }).fill('senha-errada-123');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/login/);

  await entrar(page, ALFA);
  await expect(page.getByRole('heading', { name: 'Olá, Alice' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Olá, Alice' })).toBeVisible();
});
