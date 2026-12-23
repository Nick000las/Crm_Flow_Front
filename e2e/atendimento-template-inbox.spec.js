/**
 * @file E2E do envio de template pelo inbox (S1-F04) com a API mockada: com a janela fechada,
 * escolher um aprovado, ver a categoria e o custo (S1-F05), preencher o que o CRM não preenche e
 * enviar; e a recusa de marketing no opt-out.
 */
import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  nome: 'Olívia Operadora',
  email: 'olivia@example.test',
  role: 'OPERADOR',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.inbox'],
};

const BRUNO = '22222222-2222-4222-8222-222222222222';
const RETORNO = '33333333-3333-4333-8333-333333333333';
const OFERTA = '44444444-4444-4444-8444-444444444444';

const template = (extras) => ({
  idioma: 'pt_BR',
  cabecalho: null,
  rodape: null,
  variaveis: [],
  botoes: [],
  ...extras,
});

const TEMPLATES = [
  template({
    id: RETORNO,
    nome: 'retorno',
    categoria: 'utility',
    corpo: 'Olá {{1}}, podemos falar às {{2}}?',
    variaveis: [
      { posicao: 1, campo: 'nome' },
      { posicao: 2, campo: null },
    ],
  }),
  template({ id: OFERTA, nome: 'oferta', categoria: 'marketing', corpo: 'Aproveite a oferta.' }),
];

async function mockApi(page) {
  const em = new Date(Date.now() - 26 * 3_600_000).toISOString();
  const estado = { envios: [], mensagens: [] };
  const conversa = {
    id: BRUNO,
    status: 'aberta',
    modoIa: 'shadow',
    canal: { id: 'canal-1', nome: 'WhatsApp Vendas', tipo: 'whatsapp' },
    contato: { id: 'contato-1', nomePerfil: 'Bruno Lima', telefone: '+5511999990000' },
    pessoa: null,
    responsavel: null,
    ultimaMensagem: {
      id: 'm0',
      direcao: 'entrada',
      tipo: 'texto',
      resumo: 'Ainda tem vaga?',
      statusEntrega: null,
      envioEstado: null,
      em,
    },
    atividadeEm: em,
    criadaEm: em,
    janelaAbertaAte: new Date(Date.now() - 2 * 3_600_000).toISOString(),
    transbordo: null,
    rascunhoPendenteId: null,
  };

  await page.routeWebSocket(/\/socket\.io\//, () => {});

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const base = `/atendimento/conversas/${BRUNO}`;
    let data = [];
    let status = 200;

    if (path === '/auth/session') {
      data =
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/conversas') {
      data = { itens: [conversa], proximoCursor: null };
    } else if (path === '/atendimento/conversas/contagens') {
      data = { minhas: 0, semDono: 1, comBot: 0, aguardandoHumano: 0, encerradas: 0 };
    } else if (path === base) {
      data = conversa;
    } else if (path === `${base}/mensagens`) {
      data = { itens: estado.mensagens, proximoCursor: null };
    } else if (path === `${base}/historico`) {
      data = { itens: [] };
    } else if (path === `${base}/lida`) {
      data = { marcada: true };
    } else if (path === `${base}/templates`) {
      data = TEMPLATES;
    } else if (path === `${base}/templates/${RETORNO}/previa`) {
      data = { categoria: 'utility', valores: { 1: 'Bruno' }, pendentes: [2] };
    } else if (path === `${base}/templates/${OFERTA}/previa`) {
      await route.fulfill({
        status: 422,
        json: {
          statusCode: 422,
          error: {
            code: 'MARKETING_RECUSADO',
            message: 'O cliente pediu para não receber mensagens de marketing.',
            details: { motivo: 'opt_out' },
          },
        },
      });

      return;
    } else if (path === `${base}/templates/${RETORNO}/enviar`) {
      estado.envios.push(request.postDataJSON());

      estado.mensagens = [
        {
          id: 'm1',
          direcao: 'saida',
          tipo: 'template',
          tipoExterno: null,
          conteudo: 'Olá Bruno, podemos falar às 10h?',
          transcricao: null,
          template: { nome: 'retorno' },
          midia: null,
          autor: { tipo: 'atendente', usuarioId: user.id, nome: user.nome },
          statusEntrega: null,
          envioEstado: 'pendente',
          erroCodigo: null,
          erroMotivo: null,
          respondendoA: null,
          criadaEm: new Date().toISOString(),
        },
      ];

      data = { mensagemId: 'm1', envioEstado: 'pendente', erroMotivo: null };
      status = 201;
    }

    await route.fulfill({ status, json: { statusCode: status, data } });
  });

  return estado;
}

async function abrirDialogo(page) {
  const estado = await mockApi(page);

  await page.goto('/atendimento/inbox');
  await page.getByRole('link', { name: /Bruno Lima/ }).click();

  const conversa = page.locator(`[data-conversa-aberta="${BRUNO}"]`);

  await expect(conversa.getByLabel('Resposta')).toBeDisabled();
  await conversa.getByRole('button', { name: 'Enviar mensagem aprovada' }).click();

  return { estado, conversa, dialog: page.getByRole('dialog') };
}

test('fora da janela: escolhe o template, preenche e envia', async ({ page }) => {
  const { estado, conversa, dialog } = await abrirDialogo(page);

  await dialog.getByLabel('Mensagem aprovada', { exact: true }).selectOption(RETORNO);

  await expect(dialog.getByText('Categoria: Utilidade')).toBeVisible();
  await expect(dialog.getByText(/9 vezes a utilidade/)).toBeVisible();
  await expect(dialog.getByLabel('Variável {{1}}')).toHaveValue('Bruno');

  const enviar = dialog.getByRole('button', { name: 'Enviar ao cliente' });

  await expect(enviar).toBeDisabled();
  await dialog.getByLabel('Variável {{2}}').fill('10h');

  await expect(dialog.getByRole('region', { name: 'Prévia' })).toContainText(
    'Olá Bruno, podemos falar às 10h?',
  );

  await enviar.click();

  await expect(dialog).toBeHidden();
  await expect(conversa.getByText('Olá Bruno, podemos falar às 10h?')).toBeVisible();
  expect(estado.envios).toEqual([{ valoresManuais: { 2: '10h' } }]);
});

test('marketing no opt-out: mostra a categoria, o custo e a recusa, sem enviar', async ({
  page,
}) => {
  const { estado, dialog } = await abrirDialogo(page);

  await dialog.getByLabel('Mensagem aprovada', { exact: true }).selectOption(OFERTA);

  await expect(dialog.getByText('Categoria: Marketing')).toBeVisible();
  await expect(dialog.getByText(/9 vezes uma de utilidade/)).toBeVisible();

  await expect(
    dialog.getByText('O cliente pediu para não receber mensagens de marketing.'),
  ).toBeVisible();

  await expect(dialog.getByRole('button', { name: 'Enviar ao cliente' })).toBeDisabled();
  expect(estado.envios).toEqual([]);
});
