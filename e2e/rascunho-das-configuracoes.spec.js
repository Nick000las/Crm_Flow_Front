/**
 * @file E2E do rascunho das Configurações do CRM e do editor de formulário: os links da página (menu
 * lateral, no desktop e no celular, e a trilha) pedem confirmação antes de perder o que não foi salvo.
 */
import { expect, test } from '@playwright/test';

import { simularApiDoCrm } from './helpers/api-do-crm';

const aviso = (page) => page.getByRole('alertdialog', { name: 'Descartar alterações não salvas?' });
const PONTUACAO = /\/crm\/configuracoes\/pontuacao$/;

for (const { tela, width, abrirMenu } of [
  { tela: 'no desktop', width: 1440, abrirMenu: async () => {} },
  {
    tela: 'no celular',
    width: 390,
    abrirMenu: (page) => page.getByRole('button', { name: 'Abrir menu' }).click(),
  },
]) {
  test(`o menu lateral, ${tela}, pergunta antes de sair com rascunho`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await simularApiDoCrm(page);
    await page.goto('/crm/configuracoes/pontuacao');
    await page.getByRole('button', { name: 'Usar um modelo' }).click();
    await abrirMenu(page);

    const link = page.getByRole('link', { name: 'Leads', exact: true });

    // Duas vezes: a primeira recusa não pode gastar a proteção.
    for (let vez = 0; vez < 2; vez += 1) {
      await link.click();
      await aviso(page).getByRole('button', { name: 'Continuar editando' }).click();
      await expect(aviso(page)).toBeHidden();
      await expect(page).toHaveURL(PONTUACAO);
    }

    await link.click();
    await aviso(page).getByRole('button', { name: 'Descartar alterações' }).click();
    await expect(page).toHaveURL(/\/crm$/);
    await expect(aviso(page)).toBeHidden();
  });
}

test('sem rascunho, o menu lateral sai direto', async ({ page }) => {
  await simularApiDoCrm(page);
  await page.goto('/crm/configuracoes/pontuacao');
  await expect(page.getByRole('button', { name: 'Usar um modelo' })).toBeVisible();
  await page.getByRole('link', { name: 'Leads', exact: true }).click();

  await expect(page).toHaveURL(/\/crm$/);
  await expect(aviso(page)).toHaveCount(0);
});

test('no formulário, a trilha pergunta uma vez só e volta à lista', async ({ page }) => {
  await simularApiDoCrm(page);
  await page.goto('/crm/formularios?formulario=form1');
  await page.getByLabel('Termo de aceite').fill('Autorizo o contato.');

  const trilha = page.getByRole('main').getByRole('link', { name: 'Formulários', exact: true });

  await trilha.click();
  await expect(page.getByRole('alertdialog')).toHaveCount(1);
  await aviso(page).getByRole('button', { name: 'Continuar editando' }).click();
  await expect(page.getByLabel('Termo de aceite')).toHaveValue('Autorizo o contato.');

  await trilha.click();
  await aviso(page).getByRole('button', { name: 'Descartar alterações' }).click();
  await expect(page).toHaveURL(/\/crm\/formularios$/);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
});

/** Os caminhos em que a casca navega por código, sem um link na página. */
const POR_CODIGO = [
  {
    caminho: 'a busca rápida',
    destino: /\/crm\/negocios/,
    sair: async (page) => {
      await page.keyboard.press('Control+k');
      await page.getByRole('combobox', { name: 'Pesquisar páginas e comandos' }).fill('Negócios');

      await page
        .getByRole('option', { name: /Negócios/ })
        .first()
        .click();
    },
  },
  {
    caminho: 'uma notificação',
    destino: /\/crm\/leads\/l1$/,
    sair: async (page) => {
      await page.getByRole('button', { name: /^Notificações/ }).click();
      await page.getByText('Você recebeu um lead').click();
    },
  },
  {
    caminho: 'Minha conta',
    destino: /\/configuracoes$/,
    sair: async (page) => {
      await page.getByRole('button', { name: /Dora Dona/ }).click();
      await page.getByRole('menuitem', { name: 'Minha conta' }).click();
    },
  },
  {
    caminho: 'o atalho de teclado',
    destino: /\/dashboard$/,
    sair: async (page) => {
      // Fora dos campos: digitando, o atalho não vale.
      await page.evaluate(() => document.activeElement?.blur());
      await page.keyboard.press('g');
      await page.keyboard.press('d');
    },
  },
  {
    caminho: 'Sair da conta',
    destino: /\/login/,
    confirmar: 'Descartar e sair da conta',
    sair: async (page) => {
      await page.getByRole('button', { name: /Dora Dona/ }).click();
      await page.getByRole('menuitem', { name: 'Sair da conta' }).click();
    },
  },
];

for (const { caminho, destino, sair, confirmar = 'Descartar alterações' } of POR_CODIGO) {
  test(`${caminho} também pergunta antes de sair com rascunho`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await simularApiDoCrm(page);

    const notificacao = {
      id: 'n1',
      modulo: 'crm',
      tipo: 'crm.lead_atribuido',
      titulo: 'Você recebeu um lead',
      corpo: 'Ana Souza',
      dados: { rota: '/crm/leads', leadId: 'l1' },
      lida_em: '2026-12-10T12:00:00.000Z',
      criado_em: '2026-12-10T12:00:00.000Z',
    };

    await page.route(
      ({ pathname }) => pathname === '/api/notificacoes',
      (route) =>
        route.fulfill({
          json: {
            statusCode: 200,
            data: { itens: [notificacao], total: 1, pagina: 1, tamanho: 10, naoLidas: 0 },
          },
        }),
    );

    await page.goto('/crm/configuracoes/pontuacao');
    await page.getByRole('button', { name: 'Usar um modelo' }).click();

    await sair(page);
    await expect(page.getByRole('alertdialog')).toHaveCount(1);
    await aviso(page).getByRole('button', { name: 'Continuar editando' }).click();
    await expect(aviso(page)).toBeHidden();
    await expect(page).toHaveURL(PONTUACAO);

    await sair(page);
    await aviso(page).getByRole('button', { name: confirmar, exact: true }).click();
    await expect(page).toHaveURL(destino);
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
  });
}
