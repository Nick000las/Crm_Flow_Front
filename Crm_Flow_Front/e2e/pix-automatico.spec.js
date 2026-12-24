import { expect, test } from '@playwright/test';

const ROTA = '/conta/pix-automatico';
const CODIGO = `00020126580014br.gov.bcb.pix0136${'a1b2'.repeat(40)}6304ABCD`;
const COBRANCA = { valorCentavos: 30000, vencimento: '2027-04-10' };
const DISPONIVEL = { situacao: 'disponivel', cobranca: COBRANCA, encerradaPor: null };
const PAGANDO = {
  situacao: 'aguardando_pagamento',
  cobranca: COBRANCA,
  qrCode: { copiaECola: CODIGO, imagem: null, expiraEm: '2027-04-10T15:00:00.000Z' },
};
const NO_BANCO = { situacao: 'aguardando_banco' };
const ATIVO = {
  situacao: 'ativo',
  ativadoEm: '2027-04-10T15:02:00.000Z',
  proxima: { valorCentavos: 30000, vencimento: '2027-05-10' },
};
const erro = (status, code, message, fields) => ({
  status,
  json: { statusCode: status, error: { code, message, fields } },
});

/** `ler` e `ativar` recebem quantas vezes a rota já foi chamada. */
async function mockApi(page, { role = 'DONO', impersonacao, ler, ativar } = {}) {
  const user = {
    id: 'u1',
    nome: 'Maria Silva',
    email: 'maria@example.test',
    role,
    tenantId: 't1',
    modulosAtivos: ['crm'],
    featuresAtivas: [],
    ...(impersonacao && { impersonacao }),
  };
  const vezes = { GET: 0, POST: 0 };
  const fixas = {
    '/me': user,
    '/auth/me': user,
    '/auth/settings': { nome: user.nome, email: user.email, role, mfaAtivo: false },
    '/notificacoes': { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 },
  };

  await page.route('**/api/**', (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = route.request().method();

    if (path === '/auth/session') {
      return route.fulfill({
        json:
          url.searchParams.get('scope') === 'admin'
            ? { accessToken: null, user: null }
            : { accessToken: 'token', user },
      });
    }

    if (path === ROTA) {
      vezes[metodo] += 1;

      const resposta = (metodo === 'GET' ? ler : ativar)(vezes[metodo]);

      return route.fulfill(resposta.status ? resposta : { json: resposta });
    }

    return route.fulfill({ json: fixas[path] ?? [] });
  });

  return vezes;
}

const titulo = (page) => page.getByText('Pix Automático', { exact: true });
const ativar = (page) => page.getByRole('button', { name: 'Ativar Pix Automático' });

test('do aviso ao débito ativo: gera o QR Code, copia e acompanha a cada 5 segundos', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.clock.install();

  let agora = DISPONIVEL;
  const vezes = await mockApi(page, {
    ler: () => agora,
    ativar: () => (agora = PAGANDO),
  });

  await page.goto('/configuracoes');

  // O aviso vem antes de gerar.
  await expect(
    page.getByText(/QR Code já paga a mensalidade de R\$\s300,00, com vencimento em 10\/04\/2027/),
  ).toBeVisible();

  expect(vezes.POST).toBe(0);
  await ativar(page).click();
  await expect(page.getByRole('img', { name: 'QR Code do Pix Automático' })).toBeVisible();
  await expect(page.getByText(/Vale até \d{2}:\d{2}\./)).toBeVisible();
  await expect(ativar(page)).toHaveCount(0);

  await page.getByRole('button', { name: 'Copiar código' }).click();
  await expect(page.getByText('Código copiado.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(CODIGO);

  const antes = vezes.GET;

  await page.clock.runFor(5100);
  await expect.poll(() => vezes.GET).toBe(antes + 1);
  await expect(page.getByText('Código copiado.')).toBeVisible();

  agora = NO_BANCO;
  await page.clock.runFor(5100);
  await expect(page.getByText(/^Pagamento recebido\. Falta o seu banco confirmar/)).toBeVisible();
  await expect(page.getByRole('img', { name: 'QR Code do Pix Automático' })).toHaveCount(0);

  // Sem o QR Code na tela, para de perguntar.
  const depois = vezes.GET;

  await page.clock.runFor(20000);
  expect(vezes.GET).toBe(depois);

  agora = ATIVO;
  await page.reload();

  await expect(
    page.getByText(/^Ativo\. Próximo débito: R\$\s300,00 em 10\/05\/2027/),
  ).toBeVisible();

  await expect(page.getByText('Para cancelar, use o aplicativo do seu banco.')).toBeVisible();
});

test('503 deixa tentar de novo; 409 relê a situação', async ({ page }) => {
  const mensagem = 'Não foi possível gerar o QR Code agora. Tente de novo em instantes';
  let agora = DISPONIVEL;

  await mockApi(page, {
    ler: () => agora,
    ativar(vez) {
      if (vez === 1) {
        return erro(503, 'EXTERNAL_SERVICE_UNAVAILABLE', mensagem);
      }

      agora = ATIVO;

      return erro(409, 'RESOURCE_CONFLICT', 'O Pix Automático já está ativo', {
        pixAutomatico: ['O Pix Automático já está ativo'],
      });
    },
  });

  await page.goto('/configuracoes');
  await ativar(page).click();
  await expect(page.getByText(mensagem)).toBeVisible();
  await ativar(page).click();
  await expect(page.getByText(/^Ativo\. Próximo débito/)).toBeVisible();
  await expect(page.getByText('Não foi possível gerar o QR Code', { exact: true })).toHaveCount(0);
});

test('indisponível: diz por que a anterior acabou, sem botão', async ({ page }) => {
  await mockApi(page, { ler: () => ({ situacao: 'indisponivel', encerradaPor: 'cliente' }) });
  await page.goto('/configuracoes');

  await expect(
    page.getByText('Disponível quando a próxima mensalidade for emitida.'),
  ).toBeVisible();

  await expect(page.getByText(/cancelada no aplicativo do banco/)).toBeVisible();
  await expect(ativar(page)).toHaveCount(0);
});

for (const [caso, resposta] of [
  ['não oferecido', { situacao: 'nao_oferecido' }],
  ['plataforma sem cobrança', erro(404, 'RESOURCE_NOT_FOUND', 'Esta plataforma não cobra')],
]) {
  test(`${caso}: esconde o cartão`, async ({ page }) => {
    const vezes = await mockApi(page, { ler: () => resposta });

    await page.goto('/configuracoes');
    await expect(page.getByRole('heading', { name: 'Minha conta' })).toBeVisible();
    await expect.poll(() => vezes.GET).toBe(1);
    await expect(page.getByText('Maria Silva').first()).toBeVisible();
    await expect(titulo(page)).toHaveCount(0);
  });
}

test('OPERADOR nem pergunta; o suporte vê, sem o botão', async ({ page, context }) => {
  const vezes = await mockApi(page, { role: 'OPERADOR', ler: () => DISPONIVEL });

  await page.goto('/configuracoes');
  await expect(page.getByRole('heading', { name: 'Minha conta' })).toBeVisible();
  await expect(titulo(page)).toHaveCount(0);
  expect(vezes.GET).toBe(0);

  const outra = await context.newPage();

  await mockApi(outra, {
    impersonacao: {
      id: 'i1',
      modo: 'leitura',
      expiraEm: '2099-01-01T00:00:00.000Z',
      modulosSensiveis: [],
    },
    ler: () => DISPONIVEL,
  });

  await outra.goto('/configuracoes');
  await expect(outra.getByText('Só o proprietário da empresa pode ativar.')).toBeVisible();
  await expect(ativar(outra)).toHaveCount(0);
});
