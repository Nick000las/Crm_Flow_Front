/**
 * @file E2E do simulador de conversa (S1-G06) com a API mockada: uma rodada com o catálogo
 * enviado, o transbordo na rodada seguinte, "Recomeçar" e o 429 com `Retry-After`.
 */
import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento', 'crm'],
  featuresAtivas: ['atendimento.ia', 'crm.catalogo'],
};

const RESPOSTA = {
  resultado: 'concluida',
  decisao: 'responder',
  motivo: 'decisao_do_modelo',
  entrega: 'envio',
  resposta: 'O corte custa R$ 50,00.',
  envioSimulado: { tipo: 'texto', texto: 'O corte custa R$ 50,00.' },
  motivoSemIA: null,
  vendas: { tags: { resultado: 'simuladas', aplicaria: ['vip', 'orçamento'] } },
};

const TRANSBORDO = {
  ...RESPOSTA,
  decisao: 'transbordar',
  motivo: 'pedido_do_cliente',
  entrega: 'nenhuma',
  resposta: null,
  envioSimulado: null,
  vendas: undefined,
};

/** API em memória; `respostas` é consumida a cada rodada (`'limite'` vira 429). */
async function mockApi(page, respostas) {
  const pedidos = [];

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/crm/catalogo') {
      data = {
        itens: [
          {
            id: 'item-1',
            nome: 'Corte',
            descricao: null,
            preco: { centavos: 5000, aPartirDe: false },
            ativo: true,
          },
        ],
        truncado: false,
      };
    } else if (path === '/atendimento/uso-ia') {
      data = {
        mes: '2026-12',
        totalCentavos: 125,
        tetoCentavos: 5000,
        percentual: 2.5,
        porModelo: [],
        permitido: true,
      };
    } else if (path === '/atendimento/simulador') {
      pedidos.push(request.postDataJSON());

      const proxima = respostas.shift();

      if (proxima === 'limite') {
        await route.fulfill({
          status: 429,
          headers: { 'Retry-After': '30', 'Access-Control-Expose-Headers': 'Retry-After' },
          json: {
            statusCode: 429,
            error: { code: 'RATE_LIMITED', message: 'Muitos testes seguidos.' },
          },
        });

        return;
      }

      data = proxima;
    }

    await route.fulfill({ json: data });
  });

  return pedidos;
}

test('roda uma conversa de teste, avisa o transbordo e recomeça', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const pedidos = await mockApi(page, [RESPOSTA, TRANSBORDO]);

  await page.goto('/atendimento/configuracoes/simulador');

  await expect(page.getByText('Nada é enviado ao WhatsApp nem gravado no CRM.')).toBeVisible();
  await expect(page.getByText('1 item ativo vai no teste.')).toBeVisible();
  await expect(page.getByText('R$ 1,25')).toBeVisible();

  const campo = page.getByRole('textbox', { name: 'Mensagem do cliente' });
  const conversa = page.getByRole('log', { name: 'Mensagens do teste' });

  await campo.fill('Quanto custa o corte?');
  await campo.press('Enter');
  await expect(conversa.getByText('O corte custa R$ 50,00.')).toBeVisible();
  await expect(campo).toHaveValue('');

  await expect(
    conversa.getByText('O bot aplicaria as tags: vip, orçamento (nada foi gravado no teste).'),
  ).toBeVisible();

  await campo.fill('Quero falar com uma pessoa');
  await page.getByRole('button', { name: 'Enviar' }).click();

  await expect(
    conversa.getByText('Transbordo: o bot passaria a conversa para uma pessoa'),
  ).toBeVisible();

  await expect(conversa.getByText('O cliente pediu para falar com uma pessoa.')).toBeVisible();
  await expect(campo).toHaveCount(0);

  expect(pedidos[0]).toEqual({
    historico: [{ direcao: 'entrada', texto: 'Quanto custa o corte?' }],
    modoIa: 'autopilot',
    catalogo: [{ nome: 'Corte', descricao: null, preco: { centavos: 5000, aPartirDe: false } }],
  });

  expect(pedidos[1].historico).toEqual([
    { direcao: 'entrada', texto: 'Quanto custa o corte?' },
    { direcao: 'saida', texto: 'O corte custa R$ 50,00.' },
    { direcao: 'entrada', texto: 'Quero falar com uma pessoa' },
  ]);

  await page.getByRole('button', { name: 'Recomeçar' }).click();
  await expect(page.getByText(/Nenhuma mensagem ainda/)).toBeVisible();
  await expect(campo).toBeVisible();
});

test('no 429 avisa a espera, bloqueia o envio e devolve o texto ao campo', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  await mockApi(page, ['limite']);

  await page.goto('/atendimento/configuracoes/simulador');
  await expect(page.getByText('1 item ativo vai no teste.')).toBeVisible();

  const campo = page.getByRole('textbox', { name: 'Mensagem do cliente' });

  await campo.fill('Oi');
  await campo.press('Enter');

  await expect(page.getByText(/Tente de novo em \d+ s/)).toBeVisible();
  await expect(campo).toHaveValue('Oi');
  await expect(page.getByRole('button', { name: 'Enviar' })).toBeDisabled();
});
