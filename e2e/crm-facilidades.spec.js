/**
 * @file E2E dos atalhos do CRM: distribuição que avisa quando está desligada e salva na hora, tarefa
 * criada pelo painel do negócio, WhatsApp e ligação ao lado do telefone, o que falta para publicar um
 * formulário, modelo do Perfil e regra de campo dita como frase.
 */
import { expect, test } from '@playwright/test';

import { simularApiDoCrm } from './helpers/api-do-crm';

const gravados = (estado, path) => estado.pedidos.filter((pedido) => pedido.path === path);

test('distribuição desligada avisa, liga num clique e salva cada mudança na hora', async ({
  page,
}) => {
  const estado = await simularApiDoCrm(page);

  await page.goto('/crm/configuracoes/distribuicao');
  await expect(page.getByText('A distribuição está desligada')).toBeVisible();

  await page.getByRole('switch', { name: /Indicações$/ }).click();
  await expect(page.getByText('Regra "Indicações" desligada.')).toBeVisible();

  await page.getByRole('button', { name: 'Ligar agora' }).click();
  await expect(page.getByText('A distribuição está desligada')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Salvar', exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Remover Indicações' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Remover' }).click();
  await expect(page.getByText('Regra "Indicações" removida.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Editar Indicações' })).toHaveCount(0);

  const puts = gravados(estado, '/crm/configuracoes/distribuicao').map(({ corpo }) => [
    corpo.ativo,
    corpo.regras.map((regra) => regra.ativo),
  ]);

  expect(puts).toEqual([
    [false, [true, false]],
    [true, [true, false]],
    [true, [true]],
  ]);
});

test('distribuição recusada volta ao que está salvo e diz o motivo', async ({ page }) => {
  await simularApiDoCrm(page);

  await page.route('**/api/crm/configuracoes/distribuicao', (route) =>
    route.request().method() === 'PUT'
      ? route.fulfill({
          status: 400,
          json: {
            statusCode: 400,
            error: { code: 'VALIDATION', message: 'Não foi possível salvar agora.' },
          },
        })
      : route.fallback(),
  );

  await page.goto('/crm/configuracoes/distribuicao');
  await page.getByRole('button', { name: 'Ligar agora' }).click();
  await expect(page.locator('#distribuicao-erro')).toBeVisible();

  await expect(
    page.getByRole('switch', { name: 'Distribuir leads novos automaticamente' }),
  ).not.toBeChecked();
});

test('criar tarefa pelo painel do negócio: tipo pronto e data num clique', async ({ page }) => {
  const estado = await simularApiDoCrm(page);

  await page.goto('/crm/negocios/oportunidades/o1');

  const painel = page.getByTestId('painel-negocio');

  await expect(painel.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute(
    'href',
    'https://wa.me/5511999990000',
  );

  await expect(painel.getByRole('link', { name: 'Ligar' })).toHaveAttribute(
    'href',
    'tel:+5511999990000',
  );

  await painel.getByRole('button', { name: 'Criar tarefa' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Criar tarefa' });

  await dialogo.getByLabel('Título').fill('Enviar a proposta');
  await dialogo.getByRole('button', { name: 'Amanhã' }).click();

  await expect(dialogo.getByRole('button', { name: 'Amanhã' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await dialogo.getByRole('button', { name: 'Criar tarefa' }).click();

  await expect(dialogo).toBeHidden();
  await expect(painel.getByText('Enviar a proposta')).toBeVisible();

  const [{ corpo }] = gravados(estado, '/crm/leads/l1/atividades');

  expect(corpo).toMatchObject({ tipo: 'tarefa', titulo: 'Enviar a proposta' });
  expect(new Date(corpo.agendadaPara).getTime()).toBeGreaterThan(Date.now());
});

test('formulário: o rodapé diz o que falta para publicar e leva ao lugar', async ({ page }) => {
  await simularApiDoCrm(page);
  await page.goto('/crm/formularios?formulario=form1');

  const publicar = page.getByRole('button', { name: /ublicar$/ });

  await expect(publicar).toBeDisabled();
  await page.getByRole('button', { name: 'Escrever o termo de aceite' }).click();
  await expect(page.getByLabel('Termo de aceite')).toBeFocused();

  await page.getByRole('button', { name: 'Usar texto sugerido' }).click();
  await expect(page.getByLabel('Termo de aceite')).toHaveValue(/Autorizo o uso dos dados/);
  await expect(page.getByRole('button', { name: 'Escrever o termo de aceite' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Adicionar uma pergunta' }).click();
  await expect(page.getByRole('button', { name: /^Adicionar pergunta/ })).toBeFocused();
  await expect(publicar).toBeDisabled();
});

test('Perfil: o modelo traz as regras e a faixa só pede onde começa', async ({ page }) => {
  const estado = await simularApiDoCrm(page);

  await page.goto('/crm/configuracoes/pontuacao');
  await page.getByRole('button', { name: 'Usar um modelo' }).click();
  await expect(page.getByText('Deixou telefone', { exact: true })).toBeVisible();

  await page.getByRole('textbox', { name: /^Morno: a partir de/ }).fill('40');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByText('Perfil salvo e leads recalculados.')).toBeVisible();

  const [{ corpo }] = gravados(estado, '/crm/configuracoes/score');

  expect(corpo.regras.map(({ pontos }) => pontos)).toEqual([30, 20, 20]);

  expect(corpo.faixas.map(({ minimo, maximo }) => [minimo, maximo])).toEqual([
    [null, 39],
    [40, 69],
    [70, null],
  ]);
});

test('regra de campo é dita como frase enquanto se monta e na lista', async ({ page }) => {
  await simularApiDoCrm(page);
  await page.goto('/crm/configuracoes/regras');
  await page.getByRole('button', { name: 'Nova regra' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Nova regra' });

  await expect(dialogo.getByRole('tab', { name: 'Depende de outro campo' })).toBeVisible();
  await dialogo.getByRole('checkbox', { name: 'Proposta' }).click();
  await dialogo.getByLabel('Exigir o campo').click();
  await page.getByRole('option', { name: 'Empresa' }).click();
  await expect(dialogo.getByText('Para entrar em Proposta, exigir Empresa.')).toBeVisible();

  await dialogo.getByRole('button', { name: 'Criar regra' }).click();
  await expect(dialogo).toBeHidden();
  await expect(page.getByText('Para entrar em Proposta, exigir Empresa')).toBeVisible();
});
