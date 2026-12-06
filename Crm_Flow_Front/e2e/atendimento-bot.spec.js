/**
 * @file E2E da chave do bot em Configurações do Atendimento: liga e desliga o geral e um canal,
 * com a API mockada. Também cobre a volta ao estado anterior quando o back recusa.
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

const CANAL_VENDAS = '11111111-1111-4111-8111-111111111111';
const CANAL_SUPORTE = '22222222-2222-4222-8222-222222222222';

function criarBackend() {
  return {
    dados: {
      ligado: false,
      canais: [
        { id: CANAL_VENDAS, nome: 'WhatsApp Vendas', estado: 'ativo', ligado: true },
        { id: CANAL_SUPORTE, nome: 'WhatsApp Suporte', estado: 'inativo', ligado: false },
      ],
    },
    recusarEscritas: false,
  };
}

async function mockApi(page, backend) {
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const escrita = request.method() === 'PUT';
    let data = [];

    if (path === '/auth/session') {
      data =
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/auth/settings') {
      data = { email: user.email, mfaEnabled: false, mfa: { enabled: false } };
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/configuracao/bot') {
      if (escrita) {
        if (backend.recusarEscritas) {
          await route.fulfill({ status: 500, json: { message: 'Falha simulada' } });

          return;
        }

        backend.dados = { ...backend.dados, ligado: request.postDataJSON().ligado };
      }

      data = backend.dados;
    } else if (/^\/atendimento\/configuracao\/bot\/canais\/[^/]+$/.test(path) && escrita) {
      if (backend.recusarEscritas) {
        await route.fulfill({ status: 500, json: { message: 'Falha simulada' } });

        return;
      }

      const id = path.split('/').pop();
      const { ligado } = request.postDataJSON();

      backend.dados = {
        ...backend.dados,
        canais: backend.dados.canais.map((canal) =>
          canal.id === id ? { ...canal, ligado } : canal,
        ),
      };

      data = backend.dados;
    }

    await route.fulfill({ json: data });
  });
}

test('liga e desliga o bot geral e um canal', async ({ page }) => {
  const backend = criarBackend();

  await mockApi(page, backend);
  await page.goto('/atendimento/configuracoes/bot');

  const geral = page.getByRole('switch', { name: 'Bot geral' });
  const vendas = page.getByRole('switch', { name: 'WhatsApp Vendas' });
  const suporte = page.getByRole('switch', { name: 'WhatsApp Suporte' });

  await expect(geral).toHaveAttribute('aria-checked', 'false');
  await expect(vendas).toHaveAttribute('aria-checked', 'true');

  await expect(
    page.getByText('Cada canal só responde se o bot geral estiver ligado.'),
  ).toBeVisible();

  // Canal ligado com o geral desligado: aparece o aviso de que não responde.
  await expect(
    page.getByText('Ligado, mas não responde enquanto o bot geral estiver desligado.').first(),
  ).toBeVisible();

  await geral.click();
  await expect(geral).toHaveAttribute('aria-checked', 'true');
  await expect.poll(() => backend.dados.ligado).toBe(true);
  await expect(page.getByText('Respondendo agora.').first()).toBeVisible();

  await suporte.click();
  await expect(suporte).toHaveAttribute('aria-checked', 'true');
  await expect.poll(() => backend.dados.canais[1].ligado).toBe(true);

  await vendas.click();
  await expect(vendas).toHaveAttribute('aria-checked', 'false');
  await expect.poll(() => backend.dados.canais[0].ligado).toBe(false);

  await geral.click();
  await expect(geral).toHaveAttribute('aria-checked', 'false');
  await expect.poll(() => backend.dados.ligado).toBe(false);
});

test('volta o switch ao estado anterior quando o back recusa', async ({ page }) => {
  const backend = criarBackend();

  await mockApi(page, backend);
  await page.goto('/atendimento/configuracoes/bot');

  const geral = page.getByRole('switch', { name: 'Bot geral' });

  await expect(geral).toHaveAttribute('aria-checked', 'false');

  backend.recusarEscritas = true;
  await geral.click();

  await expect(
    page.getByText('Não foi possível salvar. A chave voltou ao estado anterior.'),
  ).toBeVisible();

  await expect(geral).toHaveAttribute('aria-checked', 'false');
  expect(backend.dados.ligado).toBe(false);
});
