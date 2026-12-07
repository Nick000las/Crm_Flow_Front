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
const LIMITE = 4000;

/** API em memória: o mesmo contrato do back (`/atendimento/configuracao/instrucoes`). */
async function mockApi(page) {
  const estado = { instrucoes: '' };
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
    } else if (path === '/atendimento/configuracao/instrucoes') {
      if (request.method() === 'PUT') {
        const corpo = request.postDataJSON();

        gravacoes.push(corpo);
        estado.instrucoes = corpo.instrucoes;
      }

      data = { instrucoes: estado.instrucoes, limite: LIMITE };
    }

    await route.fulfill({ json: data });
  });

  return gravacoes;
}

test('insere um exemplo na tela e salva as instruções', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/instrucoes');

  const campo = page.getByRole('textbox', { name: 'Instruções', exact: true });

  await expect(campo).toBeVisible();
  await expect(campo).toHaveValue('');
  await expect(page.getByText('0 de 4000 caracteres')).toBeVisible();

  // Os exemplos estão na tela; clicar insere o trecho no texto.
  await page.getByRole('button', { name: 'Inserir exemplo: Tom de voz' }).click();
  await expect(campo).toHaveValue(/Atenda sempre de forma cordial/);
  await expect(page.getByText(/de 4000 caracteres/)).not.toHaveText('0 de 4000 caracteres');
  await expect(page.getByText('Você tem alterações não salvas')).toBeVisible();

  // Segundo exemplo entra depois de uma linha em branco.
  await page.getByRole('button', { name: 'Inserir exemplo: Horário de atendimento' }).click();
  await expect(campo).toHaveValue(/\n\nInforme o horário de atendimento/);

  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect(page.getByText('Nenhuma alteração pendente')).toBeVisible();
  await expect(page.getByText('Instruções salvas.')).toBeVisible();

  expect(gravacoes).toEqual([
    {
      instrucoes:
        'Atenda sempre de forma cordial e objetiva, em português do Brasil. Trate o cliente por você e evite gírias.\n\nInforme o horário de atendimento só quando o cliente perguntar. Fora dele, avise que a equipe responde no próximo dia útil.',
    },
  ]);
});

test('pede confirmação ao trocar de seção com texto não salvo', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  await mockApi(page);

  await page.goto('/atendimento/configuracoes/instrucoes');

  await page
    .getByRole('textbox', { name: 'Instruções', exact: true })
    .fill('Texto ainda não salvo.');

  await page.getByRole('link', { name: 'Persona' }).click();

  const dialog = page.getByRole('alertdialog');

  await expect(dialog.getByText('Descartar alterações não salvas?')).toBeVisible();
  await dialog.getByRole('button', { name: 'Continuar editando' }).click();
  await expect(page).toHaveURL(/\/atendimento\/configuracoes\/instrucoes$/);

  await expect(page.getByRole('textbox', { name: 'Instruções', exact: true })).toHaveValue(
    'Texto ainda não salvo.',
  );
});
