/**
 * @file E2E do simulador de conversa (S1-G06) com a API mockada: uma rodada com o catálogo
 * enviado, o transbordo na rodada seguinte, "Reiniciar" e o 429 com `Retry-After`.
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

  await page.getByRole('button', { name: 'Reiniciar' }).click();
  await expect(page.getByText(/Nenhuma mensagem ainda/)).toBeVisible();
  await expect(campo).toBeVisible();
});

const FONTE = {
  documentos: [
    {
      documentoId: 'doc-1',
      titulo: 'Tabela de preços',
      disponivel: true,
      paginas: [2],
      pontuacao: 0.9,
      trecho: { trechoId: 't1', pagina: 2, texto: 'Corte masculino a partir de R$ 50,00.' },
    },
  ],
  rotina: {
    id: 'r1',
    titulo: 'Orçamento rápido',
    versao: 1,
    situacao: 'ativa',
    motivoDaSaida: null,
  },
  selecaoDeRotina: { motivo: 'indicada' },
  regrasDoDono: { instrucoes: true },
  faq: [],
  dadosFixos: [],
  catalogo: [{ id: null, titulo: 'Corte' }],
  precedencia: {
    resultado: 'perguntar',
    divergencias: [
      {
        tipo: 'prazo',
        superior: { fonte: 'dono', ref: 'Instruções' },
        inferior: { fonte: 'documento', ref: 'Tabela de preços' },
        vencedora: 'dono',
      },
    ],
  },
  travaComercial: {
    resultado: 'regenerada',
    regeneracoes: 1,
    violacoes: [{ tipo: 'preco', trecho: 'custa R$ 10', regra: 'sem_fonte' }],
  },
};

test('cenário pronto, por que o bot respondeu, voltar a um turno e reiniciar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const pedidos = await mockApi(page, [
    { ...RESPOSTA, fonte: FONTE, ferramentas: [{ nome: 'criar_negocio', situacao: 'sugerida' }] },
    { ...TRANSBORDO, motivo: 'afirmacao_sem_fonte' },
  ]);

  await page.goto('/atendimento/configuracoes/simulador');

  const campo = page.getByRole('textbox', { name: 'Mensagem do cliente' });
  const conversa = page.getByRole('log', { name: 'Mensagens do teste' });

  await expect(page.getByText('Começar de um cenário')).toBeVisible();
  await page.getByRole('button', { name: 'Usar este cenário: Pergunta de preço' }).click();

  await expect(campo).toHaveValue('Quanto custa o serviço de vocês?');
  await expect(page.getByText('Cenário: mensagem 1 de 2')).toBeVisible();
  // Escolher o cenário não envia nada.
  expect(pedidos).toHaveLength(0);

  await campo.press('Enter');
  await expect(conversa.getByText('O corte custa R$ 50,00.')).toBeVisible();
  await expect(conversa.getByText(/O bot pediria: criar_negocio/)).toBeVisible();
  await expect(campo).toHaveValue('E tem alguma forma de parcelar?');

  // Por que o bot respondeu isso: o mesmo painel do "Ver fonte".
  await page.getByRole('button', { name: 'Por que o bot respondeu isso: mensagem 1' }).click();

  const painel = page.getByRole('dialog', { name: 'Por que o bot respondeu isso' });

  await expect(painel.getByText('Tabela de preços', { exact: true })).toBeVisible();
  await expect(painel.getByText('página 2')).toBeVisible();
  await expect(painel.getByText('Corte masculino a partir de R$ 50,00.')).toBeVisible();
  await expect(painel.getByText('Orçamento rápido')).toBeVisible();
  await expect(painel.getByText('Quando as fontes divergem')).toBeVisible();
  await expect(painel.getByText('Conferência de valores, prazos e itens')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(painel).toHaveCount(0);

  await campo.press('Enter');

  await expect(
    conversa.getByText('Transbordo: o bot passaria a conversa para uma pessoa'),
  ).toBeVisible();

  await expect(
    conversa.getByText('A resposta citava valor, prazo ou item sem fonte.'),
  ).toBeVisible();

  // Voltar ao 2º turno: a conversa fica só com o 1º e a mensagem volta ao campo.
  await page.getByRole('button', { name: 'Voltar a este turno: mensagem 2' }).click();
  await expect(campo).toHaveValue('E tem alguma forma de parcelar?');

  await expect(
    conversa.getByText('Transbordo: o bot passaria a conversa para uma pessoa'),
  ).toHaveCount(0);

  await expect(conversa.getByText('O corte custa R$ 50,00.')).toHaveCount(1);
  expect(pedidos).toHaveLength(2);

  await page.getByRole('button', { name: 'Reiniciar' }).click();
  await expect(page.getByText(/Nenhuma mensagem ainda/)).toBeVisible();
  await expect(campo).toHaveValue('');
});

test('no celular, cenários e ações do turno não rolam para o lado', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page, [{ ...RESPOSTA, fonte: FONTE }]);

  await page.goto('/atendimento/configuracoes/simulador');
  await page.getByRole('button', { name: 'Usar este cenário: Saudação' }).click();
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page.getByRole('button', { name: /Voltar a este turno/ })).toBeVisible();

  const semRolagem = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  );

  expect(semRolagem).toBe(true);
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
