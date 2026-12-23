/**
 * @file E2E do prazo de aprovação na seção Bot das Configurações do Atendimento (S1-D02), com a API
 * mockada: valida o prazo, grava a escolha, a mantém ao recarregar e avisa antes de sair sem salvar.
 */
import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.ia'],
};
const LIMITES = { minutosMinimo: 5, minutosMaximo: 1440 };

/** API em memória: o mesmo contrato do back (`/atendimento/configuracao/prazo-aprovacao`). */
async function mockApi(page) {
  const estado = { prazoMinutos: null, acao: 'segurar' };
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
    } else if (path === '/atendimento/configuracao/prazo-aprovacao') {
      if (request.method() === 'PUT') {
        const corpo = request.postDataJSON();

        gravacoes.push(corpo);
        Object.assign(estado, corpo);
      }

      data = { ...estado, limites: LIMITES, atualizadoEm: null };
    }

    await route.fulfill({ json: data });
  });

  return gravacoes;
}

test('configura o que fazer quando ninguém aprova no prazo', async ({ page }) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/bot');

  const prazo = page.getByRole('spinbutton', { name: 'Prazo em minutos' });
  const salvar = page.getByRole('button', { name: 'Salvar', exact: true });

  await expect(page.getByRole('radio', { name: 'Segurar a resposta' })).toBeChecked();
  await expect(salvar).toHaveCount(0);

  await page.getByRole('radio', { name: 'Avisar o cliente' }).check();
  await salvar.click();
  await expect(page.getByText('Informe o prazo para usar esta opção.')).toBeVisible();
  expect(gravacoes).toEqual([]);

  await prazo.fill('30');
  await salvar.click();
  await expect(page.getByText('Prazo de aprovação salvo.')).toBeVisible();
  expect(gravacoes).toEqual([{ prazoMinutos: 30, acao: 'avisar' }]);

  await page.reload();
  await expect(prazo).toHaveValue('30');
  await expect(page.getByRole('radio', { name: 'Avisar o cliente' })).toBeChecked();
});

test('pede confirmação ao sair da seção com prazo não salvo', async ({ page }) => {
  await mockApi(page);
  await page.goto('/atendimento/configuracoes/bot');

  await page.getByRole('spinbutton', { name: 'Prazo em minutos' }).fill('45');
  await page.getByRole('link', { name: 'O que o bot sabe' }).click();

  await expect(
    page.getByRole('alertdialog').getByText('Descartar alterações não salvas?'),
  ).toBeVisible();
});
