import { expect, test } from '@playwright/test';

const usuario = (role) => ({
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['crm'],
  featuresAtivas: ['crm.catalogo'],
});

const itemInicial = {
  id: 'i1',
  nome: 'Consultoria',
  descricao: 'Hora técnica',
  preco: { centavos: 15000, aPartirDe: true },
  ativo: true,
  criadoEm: '2026-12-01T10:00:00.000Z',
  atualizadoEm: '2026-12-01T10:00:00.000Z',
};

/** API em memória: `GET/POST /crm/catalogo`, `PATCH/DELETE /crm/catalogo/:id`. */
async function mockApi(page, role, itensIniciais = [itemInicial]) {
  const user = usuario(role);
  let itens = [...itensIniciais];
  let proximoId = 2;
  const chamadas = [];

  await page.route('**/api/**', async (route) => {
    const requisicao = route.request();
    const path = new URL(requisicao.url()).pathname.replace(/^\/api/, '');
    const metodo = requisicao.method();
    const corpo = requisicao.postDataJSON?.() ?? null;
    const id = path.startsWith('/crm/catalogo/') ? path.split('/').pop() : null;

    if (path === '/auth/session') {
      return route.fulfill({
        json:
          new URL(requisicao.url()).searchParams.get('scope') === 'admin'
            ? { accessToken: null, user: null }
            : { accessToken: 'test-access-token', user },
      });
    }

    if (path === '/notificacoes') {
      return route.fulfill({ json: { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 } });
    }

    if (path === '/notificacoes/nao-lidas') {
      return route.fulfill({ json: { total: 0 } });
    }

    if (path === '/me') {
      return route.fulfill({ json: user });
    }

    if (path === '/crm/catalogo' && metodo === 'GET') {
      return route.fulfill({ json: { itens, truncado: false } });
    }

    if (path === '/crm/catalogo' && metodo === 'POST') {
      chamadas.push({ metodo, corpo });

      const novo = {
        ...itemInicial,
        ...corpo,
        id: `i${proximoId++}`,
        ativo: true,
      };

      itens = [...itens, novo].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

      return route.fulfill({ status: 201, json: novo });
    }

    if (id && metodo === 'PATCH') {
      chamadas.push({ metodo, corpo });
      itens = itens.map((item) => (item.id === id ? { ...item, ...corpo } : item));

      return route.fulfill({ json: itens.find((item) => item.id === id) });
    }

    if (id && metodo === 'DELETE') {
      chamadas.push({ metodo, id });
      itens = itens.filter((item) => item.id !== id);

      return route.fulfill({ json: { removido: true } });
    }

    return route.fulfill({ json: [] });
  });

  return chamadas;
}

test('DONO cria, edita, desativa, reativa e exclui um item do catálogo', async ({ page }) => {
  const chamadas = await mockApi(page, 'DONO');

  await page.goto('/crm/configuracoes/catalogo');

  const tabela = page.getByRole('table');

  await expect(tabela.getByText('Consultoria')).toBeVisible();
  await expect(tabela.getByText(/a partir de R\$\s150,00/)).toBeVisible();

  // Criar, com preço "a partir de".
  await page.getByRole('button', { name: 'Novo item' }).click();
  await page.getByRole('textbox', { name: /Nome/ }).fill('Plano Premium');
  await page.getByRole('textbox', { name: 'Descrição' }).fill('Atendimento mensal');
  await page.getByRole('textbox', { name: /Preço/ }).fill('99,9');
  await page.getByRole('checkbox', { name: /a partir de/ }).click();
  await page.getByRole('button', { name: 'Criar item' }).click();

  await expect(tabela.getByText('Plano Premium')).toBeVisible();
  await expect(tabela.getByText(/a partir de R\$\s99,90/)).toBeVisible();

  expect(chamadas[0].corpo).toEqual({
    nome: 'Plano Premium',
    descricao: 'Atendimento mensal',
    preco: { centavos: 9990, aPartirDe: true },
  });

  // Editar: preço vazio = sob consulta.
  await page.getByRole('button', { name: 'Ações de Plano Premium' }).click();
  await page.getByRole('menuitem', { name: 'Editar' }).click();
  await page.getByRole('textbox', { name: /Preço/ }).fill('');
  await page.getByRole('button', { name: 'Salvar alterações' }).click();

  await expect(tabela.getByText('Sob consulta')).toBeVisible();
  expect(chamadas[1].corpo).toEqual({ preco: null });

  // Desativar e reativar pelo menu.
  const interruptor = page.getByRole('switch', { name: 'Ativo: Plano Premium' });

  await expect(interruptor).toBeChecked();
  await page.getByRole('button', { name: 'Ações de Plano Premium' }).click();
  await page.getByRole('menuitem', { name: 'Desativar' }).click();
  await expect(interruptor).not.toBeChecked();
  expect(chamadas[2].corpo).toEqual({ ativo: false });

  await page.getByRole('button', { name: 'Ações de Plano Premium' }).click();
  await page.getByRole('menuitem', { name: 'Reativar' }).click();
  await expect(interruptor).toBeChecked();

  // Excluir pede confirmação.
  await page.getByRole('button', { name: 'Ações de Plano Premium' }).click();
  await page.getByRole('menuitem', { name: 'Excluir' }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar' }).click();
  await expect(tabela.getByText('Plano Premium')).toBeVisible();

  await page.getByRole('button', { name: 'Ações de Plano Premium' }).click();
  await page.getByRole('menuitem', { name: 'Excluir' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click();
  await expect(tabela.getByText('Plano Premium')).toHaveCount(0);
  expect(chamadas.at(-1)).toEqual({ metodo: 'DELETE', id: 'i2' });
});

test('catálogo vazio mostra o estado vazio com a ação de criar', async ({ page }) => {
  await mockApi(page, 'DONO', []);
  await page.goto('/crm/configuracoes/catalogo');

  await expect(page.getByText('Nenhum item no catálogo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Novo item' })).toBeVisible();
});

test('OPERADOR só lê: sem criar, editar nem excluir', async ({ page }) => {
  await mockApi(page, 'OPERADOR');
  await page.goto('/crm/configuracoes/catalogo');

  await expect(page.getByRole('table').getByText('Consultoria')).toBeVisible();
  await expect(page.getByText('Somente administradores podem alterar.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Novo item' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Ações de/ })).toHaveCount(0);
  await expect(page.getByRole('switch')).toHaveCount(0);
});
