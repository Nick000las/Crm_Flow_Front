import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento', 'crm'],
  featuresAtivas: ['atendimento.ia', 'crm.assistente'],
};

/** O back só devolve o que está liberado ao Assistente (`/atendimento/configuracao/campos`). */
const LIBERADOS = [
  { chave: 'nome', rotulo: 'Nome', tipo: 'texto', sensivel: false },
  { chave: 'empresa', rotulo: 'Empresa', tipo: 'texto', sensivel: false },
];

async function mockApi(page, { campos = LIBERADOS, podeGravar = true } = {}) {
  let marcados = [];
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
    } else if (path === '/atendimento/configuracao/campos') {
      if (request.method() === 'PUT') {
        gravacoes.push(request.postDataJSON());
        marcados = request.postDataJSON().campos;
      }

      data = {
        motivo: null,
        podeGravar,
        limite: 50,
        campos: campos.map((campo) => {
          const marcado = marcados.find((item) => item.chave === campo.chave);

          return { ...campo, coletar: Boolean(marcado), obrigatorio: !!marcado?.obrigatorio };
        }),
      };
    }

    await route.fulfill({ json: data });
  });

  return gravacoes;
}

test('mostra só os campos liberados, marca obrigatório e salva', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/campos');

  const lista = page.getByRole('region', { name: 'Dados que o bot pergunta' });

  await expect(lista.getByRole('checkbox')).toHaveCount(LIBERADOS.length);
  await expect(lista.getByRole('checkbox', { name: 'Nome' })).not.toBeChecked();
  await expect(lista.getByText('CPF')).toHaveCount(0);

  await lista.getByRole('checkbox', { name: 'Empresa' }).click();

  await lista.getByRole('combobox', { name: 'Obrigatoriedade de Empresa' }).selectOption({
    label: 'Obrigatório',
  });

  await expect(page.getByText('1 marcados, 1 obrigatórios')).toBeVisible();

  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect(page.getByText('Campos salvos.', { exact: false })).toBeVisible();
  await expect(page.getByText('Alterações não salvas')).toHaveCount(0);
  expect(gravacoes).toEqual([{ campos: [{ chave: 'empresa', obrigatorio: true }] }]);
});

test('sem campo liberado, aponta para as permissões do CRM', async ({ page }) => {
  await mockApi(page, { campos: [] });

  await page.goto('/atendimento/configuracoes/campos');

  await expect(page.getByText('Nenhum campo liberado para o bot')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Abrir permissões por campo' })).toBeVisible();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
});
