import { expect, test } from '@playwright/test';

const RECUSA = 'Texto inválido';
const LISTAS = [
  ['assinaturas', '/assinaturas/assinaturas', '/assinaturas/assinaturas', 'Buscar cliente'],
  ['clientes', '/assinaturas/clientes', '/assinaturas/clientes', 'Buscar cliente'],
  ['migração', '/assinaturas/migracao', '/assinaturas/migracao', 'Buscar cliente'],
  ['equipe', '/configuracoes/equipe', '/equipe', 'Buscar por nome ou e-mail'],
  ['lançamentos', '/financeiro/lancamentos', '/financeiro/lancamentos', 'Buscar'],
];

/** API em memória: a lista em `caminho` recusa a busca "ruim" com 400 em `fields.busca`. */
async function mockApi(page, caminho) {
  const user = {
    id: 'u1',
    nome: 'Maria Silva',
    email: 'maria@example.test',
    role: 'DONO',
    tenantId: 't1',
    modulosAtivos: ['crm', 'assinaturas', 'financeiro'],
    featuresAtivas: [],
  };
  const vazia = { itens: [], total: 0, page: 1, perPage: 25 };
  const fixas = {
    '/auth/session': { accessToken: 'token', user },
    '/me': { user },
    '/auth/me': user,
    '/notificacoes': { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 },
    '/assinaturas/opcoes': {
      formasPagamento: ['pix'],
      formasDoPagamento: ['pix'],
      ciclos: ['mensal'],
      permissoes: { editarCliente: true, editarAssinatura: true },
    },
    [caminho]: vazia,
  };

  await page.route('**/api/**', (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api/, '');

    if (url.searchParams.get('scope') === 'admin') {
      return route.fulfill({ json: { accessToken: null, user: null } });
    }

    if (path === caminho && url.searchParams.get('busca') === 'ruim') {
      return route.fulfill({
        status: 400,
        json: {
          statusCode: 400,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos',
            fields: { busca: [RECUSA] },
          },
        },
      });
    }

    return route.fulfill({ json: fixas[path] ?? [] });
  });
}

for (const [nome, rota, caminho, rotulo] of LISTAS) {
  test(`${nome}: a busca recusada mostra o erro no campo, e corrigir limpa`, async ({ page }) => {
    await mockApi(page, caminho);
    await page.goto(rota);

    const busca = page.getByRole('searchbox', { name: rotulo, exact: true });
    // O aviso geral repete a mensagem só para leitor de tela; aqui vale a que se vê.
    const mensagem = page.locator('p:not(.sr-only)', { hasText: RECUSA });

    await expect(busca).not.toHaveAttribute('aria-invalid', 'true');
    await busca.fill('ruim');
    await expect(mensagem).toBeVisible();
    await expect(busca).toHaveAttribute('aria-invalid', 'true');
    await expect(busca).toHaveAccessibleDescription(RECUSA);

    await busca.fill('boa');
    await expect(mensagem).toHaveCount(0);
    await expect(busca).not.toHaveAttribute('aria-invalid', 'true');
  });
}
