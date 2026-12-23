/**
 * @file E2E da espera para juntar mensagens (seção Bot) e das promessas proibidas (seção
 * Instruções), com a API mockada.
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
const LIMITES = { itens: 30, caracteresMin: 3, caracteresMax: 80 };

/** API em memória, com o envelope `{ data }` do back. */
async function mockApi(page, { falharLeitura = false, recusarPromessas = false } = {}) {
  const estado = { segundos: 8, promessas: [] };
  const gravacoes = [];

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const grava = request.method() === 'PUT';
    let data = [];

    if (grava) {
      gravacoes.push(request.postDataJSON());
    }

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
    } else if (path === '/atendimento/configuracao/instrucoes') {
      data = { instrucoes: 'Não prometa: brinde', limite: 4000 };
    } else if (falharLeitura && /espera-para-agrupar|promessas-proibidas/.test(path) && !grava) {
      await route.fulfill({
        status: 400,
        json: { statusCode: 400, error: { code: 'FALHA', message: 'Leitura indisponível.' } },
      });

      return;
    } else if (path === '/atendimento/configuracao/espera-para-agrupar') {
      if (grava) {
        estado.segundos = request.postDataJSON().segundos;
      }

      data = { segundos: estado.segundos, padrao: 8, minimo: 2, maximo: 30 };
    } else if (path === '/atendimento/configuracao/promessas-proibidas') {
      if (grava && recusarPromessas) {
        await route.fulfill({
          status: 400,
          json: {
            statusCode: 400,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Dados inválidos.',
              fields: { promessas: ['"frete grátis" está repetida.'] },
            },
          },
        });

        return;
      }

      if (grava) {
        estado.promessas = request.postDataJSON().promessas;
      }

      data = {
        promessas: estado.promessas,
        padrao: [{ codigo: 'desconto', descricao: 'desconto que a base não prevê' }],
        dasInstrucoes: ['brinde'],
        limites: LIMITES,
      };
    }

    await route.fulfill({ json: { statusCode: 200, data } });
  });

  return gravacoes;
}

test('valida, grava e mantém a espera para juntar mensagens', async ({ page }) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/persona');

  const campo = page.getByRole('spinbutton', { name: 'Espera em segundos' });
  const salvar = page.getByRole('button', { name: 'Salvar', exact: true });

  await expect(campo).toHaveValue('8');
  await expect(salvar).toHaveCount(0);

  await campo.fill('31');
  await salvar.click();
  await expect(page.getByText('Use um número inteiro de 2 a 30 segundos.')).toBeVisible();
  expect(gravacoes).toEqual([]);

  await campo.fill('12');
  await salvar.click();
  await expect(page.getByText('Espera para juntar mensagens salva.')).toBeVisible();
  expect(gravacoes).toEqual([{ segundos: 12 }]);

  await page.reload();
  await expect(campo).toHaveValue('12');
});

test('adiciona, recusa repetida, salva e apaga as promessas proibidas', async ({ page }) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/instrucoes');

  const campo = page.getByRole('textbox', { name: 'Nova promessa proibida' });
  const adicionar = page.getByRole('button', { name: 'Adicionar', exact: true });
  const salvar = page.getByRole('button', { name: 'Salvar', exact: true });

  await expect(page.getByText('Nenhuma promessa na sua lista.', { exact: false })).toBeVisible();
  await expect(page.getByText('desconto que a base não prevê')).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'brinde' })).toBeVisible();
  await expect(salvar).toHaveCount(0);

  await campo.fill('frete grátis');
  await campo.press('Enter');
  await expect(page.getByText('1 de 30 promessas')).toBeVisible();

  await campo.fill('FRETE GRATIS');
  await adicionar.click();
  await expect(page.getByText('“FRETE GRATIS” já está na lista.')).toBeVisible();

  // Sair com a lista não salva pede confirmação.
  await page.getByRole('link', { name: 'Como o bot age' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Continuar editando' }).click();

  await expect(page.getByRole('alertdialog')).toHaveCount(0);

  // O texto ainda no campo entra na gravação.
  await campo.fill('entrega hoje');
  await salvar.click();
  await expect(page.getByText('Promessas proibidas salvas.')).toBeVisible();
  await expect(salvar).toHaveCount(0);

  await page.getByRole('button', { name: 'Remover “frete grátis”' }).click();
  await page.getByRole('button', { name: 'Remover “entrega hoje”' }).click();
  await salvar.click();
  await expect(salvar).toHaveCount(0);

  expect(gravacoes).toEqual([{ promessas: ['frete grátis', 'entrega hoje'] }, { promessas: [] }]);
});

test('mostra o 400 da API no campo e mantém a lista', async ({ page }) => {
  await mockApi(page, { recusarPromessas: true });
  await page.goto('/atendimento/configuracoes/instrucoes');

  await page.getByRole('textbox', { name: 'Nova promessa proibida' }).fill('frete grátis');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect(page.getByText('"frete grátis" está repetida.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remover “frete grátis”' })).toBeVisible();
});

test('mostra o erro de leitura nas duas telas', async ({ page }) => {
  await mockApi(page, { falharLeitura: true });

  for (const secao of ['persona', 'instrucoes']) {
    await page.goto(`/atendimento/configuracoes/${secao}`);
    await expect(page.getByText('Leitura indisponível.').first()).toBeVisible();
  }
});
