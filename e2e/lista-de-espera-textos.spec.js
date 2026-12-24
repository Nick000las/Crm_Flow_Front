/**
 * @file E2E dos avisos da lista de espera: o modelo sugerido é o caminho principal e os campos
 * técnicos do template ficam em "Avançado".
 */
import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  nome: 'Olívia',
  email: 'olivia@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['crm', 'agenda', 'atendimento'],
  featuresAtivas: ['agenda.base', 'atendimento.inbox'],
};

test('o modelo sugerido preenche o template sem abrir o Avançado', async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api/, '');
    let data = { itens: [], total: 0 };

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/auth/preferencias') {
      data = { menu: { recolhido: false, gruposAbertos: [] } };
    } else if (path.includes('lista-de-espera') && path.includes('config')) {
      data = {
        configuracao: {
          avisosAtivos: true,
          lote: 3,
          janelaRespostaMinutos: 30,
          validadeDias: 30,
          templateNome: null,
          templateIdioma: 'pt_BR',
          templateVariaveis: [],
        },
        opcoes: {
          lote: { minimo: 1, maximo: 10 },
          janelaRespostaMinutos: { minimo: 5, maximo: 1440 },
          validadeDias: { minimo: 1, maximo: 90 },
          variaveis: ['nome'],
        },
        templateSugerido: {
          nome: 'vaga_aberta',
          idioma: 'pt_BR',
          corpo: 'Abriu um horário.',
          variaveis: ['nome'],
        },
      };
    }

    await route.fulfill({ json: data });
  });

  await page.goto('/agenda/lista-de-espera');

  await expect(page.getByRole('navigation', { name: 'Trilha' })).toContainText('Agenda');

  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Agenda', exact: true }).first(),
  ).toHaveAttribute('aria-current', 'page');

  await expect(page.getByLabel('Nome da mensagem aprovada')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Salvar', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Usar o modelo sugerido' }).click();
  await expect(page.getByText('Modelo escolhido: vaga_aberta. Salve para valer.')).toBeVisible();
  await page.getByText('Avançado: usar outro modelo').click();
  await expect(page.getByLabel('Nome da mensagem aprovada')).toHaveValue('vaga_aberta');
  await page.getByRole('button', { name: 'Descartar' }).click();
  await expect(page.getByLabel('Nome da mensagem aprovada')).toHaveValue('');
});
