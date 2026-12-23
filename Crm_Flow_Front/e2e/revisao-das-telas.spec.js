/**
 * @file Correções de revisão em telas sem spec próprio: o "Salvar" do valor por mensagem da Meta e
 * a contagem do botão "Filtros" do quadro no celular.
 */
import { expect, test } from '@playwright/test';

import { simularApiDasTelas } from './helpers/api-das-telas.js';

test('salvar "0,30" escreve o valor normalizado e o botão Salvar some', async ({ page }) => {
  const gravados = [];

  await simularApiDasTelas(page);

  await page.route(/\/api\/atendimento\/custos/, (route) =>
    route.fulfill({
      json: {
        statusCode: 200,
        data: {
          moeda: 'BRL',
          valoresPorMensagem: { marketing: 0.3, utility: null, authentication: null },
          valorInformado: true,
          aviso: null,
          meses: [],
        },
      },
    }),
  );

  await page.route(/\/api\/(?!atendimento\/custos)/, async (route) => {
    if (route.request().method() === 'GET') {
      return route.fallback();
    }

    gravados.push(route.request().url());

    return route.fallback();
  });

  await page.goto('/atendimento/uso-ia');

  const campo = page.getByRole('textbox', { name: /marketing/i });
  const salvar = page.getByRole('button', { name: 'Salvar valores' });

  await expect(campo).toHaveValue('0,3');
  await campo.fill('0,30');
  await salvar.click();

  await expect(campo).toHaveValue('0,3');
  await expect(salvar).toHaveCount(0);
  expect(gravados).toHaveLength(1);
});

test('mudar o valor por mensagem mantém o aviso de salvo na tela', async ({ page }) => {
  let marketing = 0.3;

  await simularApiDasTelas(page);

  await page.route(
    /\/api\/(atendimento\/custos|configuracoes\/atendimento\.custos\.meta)/,
    (route) => {
      if (route.request().method() !== 'GET') {
        marketing = 0.5;
      }

      return route.fulfill({
        json: {
          statusCode: 200,
          data: {
            moeda: 'BRL',
            valoresPorMensagem: { marketing, utility: null, authentication: null },
            valorInformado: true,
            aviso: null,
            meses: [],
          },
        },
      });
    },
  );

  await page.goto('/atendimento/uso-ia');

  const campo = page.getByRole('textbox', { name: /marketing/i });

  await campo.fill('0,50');
  await page.getByRole('button', { name: 'Salvar valores' }).click();

  await expect(campo).toHaveValue('0,5');
  await expect(page.getByRole('button', { name: 'Salvar valores' })).toHaveCount(0);
  await expect(page.getByText('Valores salvos.')).toBeVisible();
});

test('no celular, a busca não conta no botão "Filtros"', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await simularApiDasTelas(page);
  await page.goto('/kanban?quadro=b1');

  await page.getByRole('searchbox', { name: 'Buscar cards' }).fill('Tarefa 1.1');

  const filtros = page.getByRole('button', { name: /^Filtros(?! salvos)/ });

  await expect(filtros).toHaveText('Filtros');
  await filtros.click();
  await page.getByRole('button', { name: 'Prioridade alta' }).click();
  await expect(filtros).toHaveText('Filtros (1)');
});
