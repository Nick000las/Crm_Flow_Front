/**
 * @file E2E da aba "O que o bot pode fazer" das Configurações do Atendimento (S2-A08/S2-A10), com a API mockada:
 * muda o nível de uma ação, mostra o teto, liga o modo observação, valida o teto de desconto,
 * volta o nível se o back recusar e esconde os controles do OPERADOR. S3-A07: o nível "Bloqueado",
 * a explicação de cada nível e o preço e o desconto como assuntos com nível próprio.
 */
import { expect, test } from '@playwright/test';

const usuario = (role) => ({
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.ia'],
});

const comAcessoAoCrm = (user) => ({
  ...user,
  modulosAtivos: [...user.modulosAtivos, 'crm'],
  featuresAtivas: [...user.featuresAtivas, 'crm.assistente'],
});

const ITENS = [
  {
    nome: 'mover_etapa',
    titulo: 'Mover o negócio de etapa',
    explicacao: 'Leva o negócio para outra etapa do funil.',
    reversivel: true,
    autonomiaPadrao: 'sombra',
    autonomiaMaxima: 'autonomo',
    autonomia: 'desligado',
    limite: null,
    casosQuePedemAprovacao: 'Marcar Ganho ou Perdido sempre pede sua aprovação.',
    concedeDesconto: false,
    bloqueio: null,
  },
  {
    nome: 'marcar_ganho',
    titulo: 'Marcar o negócio como ganho',
    explicacao: 'Fecha a venda no funil.',
    reversivel: false,
    autonomiaPadrao: 'sombra',
    autonomiaMaxima: 'sombra',
    autonomia: 'sombra',
    limite: 'irreversivel',
    casosQuePedemAprovacao: null,
    concedeDesconto: false,
    bloqueio: null,
  },
  {
    nome: 'dar_desconto',
    titulo: 'Oferecer desconto',
    explicacao: 'Propõe um desconto ao cliente.',
    reversivel: true,
    autonomiaPadrao: 'sombra',
    autonomiaMaxima: 'autonomo',
    autonomia: 'desligado',
    limite: null,
    casosQuePedemAprovacao: null,
    concedeDesconto: true,
    bloqueio: 'sem_teto_de_desconto',
  },
  {
    nome: 'informar_preco',
    titulo: 'Informar preço',
    explicacao: 'Diz ao cliente o preço do catálogo, seguindo a política de preço de cada item.',
    reversivel: true,
    autonomiaPadrao: 'autonomo',
    autonomiaMaxima: 'autonomo',
    autonomia: 'autonomo',
    limite: null,
    casosQuePedemAprovacao: null,
    concedeDesconto: false,
    bloqueio: null,
    tipo: 'assunto',
    niveis: ['autonomo', 'bloqueado'],
    padrao: true,
    semTetoParaFazerSozinho: false,
  },
];

/** API em memória, no contrato do back (`/atendimento/configuracao/ferramentas` e vizinhos). */
async function mockApi(
  page,
  { role = 'DONO', itens = ITENS, recusarNivel = false, comCrm = false } = {},
) {
  const user = comCrm ? comAcessoAoCrm(usuario(role)) : usuario(role);
  const noCrm = { acao: 'oportunidade.mover', label: 'Mover oportunidades', permitido: false };
  const estado = {
    itens: structuredClone(itens),
    observacao: { ligado: false, atualizadoEm: null, atualizadoPor: null },
    tetoDeDesconto: {
      percentualMaximo: null,
      porProduto: [],
      atualizadoEm: null,
      atualizadoPor: null,
    },
  };
  const gravacoes = { nivel: [], observacao: [], teto: [], crm: [] };
  const corpo = () => ({
    ...estado,
    itens: estado.itens.map((item) => ({
      ...item,
      bloqueio:
        item.concedeDesconto && estado.tetoDeDesconto.percentualMaximo === null
          ? 'sem_teto_de_desconto'
          : null,
    })),
  });

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const escrita = request.method() === 'PUT';
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/crm/configuracoes/assistente/acoes') {
      if (escrita) {
        gravacoes.crm.push(request.postDataJSON());
        noCrm.permitido = true;
      }

      data = { liberaveis: [{ ...noCrm }], proibidas: [] };
    } else if (path === '/atendimento/configuracao/bot') {
      data = { ligado: true, canais: [] };
    } else if (path === '/atendimento/configuracao/ferramentas/historico') {
      data = {
        itens: [
          {
            id: 'h1',
            ferramenta: 'mover_etapa',
            de: 'desligado',
            para: 'sombra',
            por: { id: 'u1', nome: 'Maria Silva' },
            em: new Date(2026, 11, 11, 14, 30).toISOString(),
          },
        ],
      };
    } else if (path === '/atendimento/configuracao/ferramentas') {
      data = corpo();
    } else if (path.startsWith('/atendimento/configuracao/ferramentas/') && escrita) {
      const nome = path.split('/').pop();
      const { autonomia } = request.postDataJSON();

      gravacoes.nivel.push({ nome, autonomia });

      if (recusarNivel) {
        await route.fulfill({
          status: 400,
          json: {
            statusCode: 400,
            error: {
              code: 'VALIDATION_ERROR',
              message:
                'Esta ferramenta sempre pede aprovação. Escolha "Pede minha aprovação" ou "Nunca faz"',
            },
          },
        });

        return;
      }

      Object.assign(
        estado.itens.find((item) => item.nome === nome),
        { autonomia, padrao: false },
      );

      data = corpo();
    } else if (path === '/atendimento/configuracao/observacao' && escrita) {
      const pedido = request.postDataJSON();

      gravacoes.observacao.push(pedido);
      estado.observacao.ligado = pedido.ligado;
      data = corpo();
    } else if (path === '/atendimento/configuracao/teto-desconto' && escrita) {
      const pedido = request.postDataJSON();

      gravacoes.teto.push(pedido);
      estado.tetoDeDesconto.percentualMaximo = pedido.percentualMaximo;
      data = corpo();
    }

    await route.fulfill({ json: data });
  });

  return gravacoes;
}

const nivel = (page, titulo) => page.getByRole('combobox', { name: titulo });
const opcao = (seletor, nome) => seletor.getByRole('option', { name: nome });
const abrir = (page, nome) =>
  page
    .locator(`[data-acao="${nome}"]`)
    .getByRole('button', { name: /^O que faz/ })
    .click();

test('muda o nível de uma ação e a tela reflete', async ({ page }) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/autonomia');

  const mover = nivel(page, 'Mover o negócio de etapa');

  await expect(mover).toHaveValue('desligado');
  await abrir(page, 'mover_etapa');
  await expect(page.getByText('Marcar Ganho ou Perdido sempre pede sua aprovação.')).toBeVisible();

  await mover.selectOption('sombra');

  await expect(mover).toHaveValue('sombra');
  expect(gravacoes.nivel).toEqual([{ nome: 'mover_etapa', autonomia: 'sombra' }]);

  await page.getByText('Últimas mudanças').click();

  await expect(
    page.getByText(
      'Maria Silva mudou Mover o negócio de etapa de Nunca faz para Pede minha aprovação · 11/12 14:30',
    ),
  ).toBeVisible();
});

test('avisa na linha quando falta liberar a ação no CRM, e só libera com o clique', async ({
  page,
}) => {
  const itens = [{ ...ITENS[0], autonomia: 'sombra', acaoC2: 'oportunidade.mover' }];
  const gravacoes = await mockApi(page, { itens, comCrm: true });

  await page.goto('/atendimento/configuracoes/autonomia');

  const linha = page.locator('[data-acao="mover_etapa"]');

  await expect(linha).toContainText('Falta liberar esta ação no CRM');
  await nivel(page, 'Mover o negócio de etapa').selectOption('bloqueado');
  await expect(linha).not.toContainText('Falta liberar');
  await nivel(page, 'Mover o negócio de etapa').selectOption('sombra');
  expect(gravacoes.crm).toEqual([]);

  await linha.getByRole('button', { name: 'Liberar agora' }).click();
  await expect(linha).not.toContainText('Falta liberar');
  expect(gravacoes.crm).toEqual([{ acoes: { 'oportunidade.mover': true } }]);
});

test('sem modo automático, "Faz sozinho" não é oferecido, e o teto é explicado', async ({
  page,
}) => {
  await mockApi(page);
  await page.goto('/atendimento/configuracoes/autonomia');

  const ganho = nivel(page, 'Marcar o negócio como ganho');

  await expect(opcao(ganho, 'Faz sozinho')).toHaveCount(0);
  await expect(opcao(ganho, 'Pede minha aprovação')).toBeEnabled();

  await abrir(page, 'marcar_ganho');

  await expect(
    page.getByText(/não pode ser desfeita, então sempre pede sua aprovação/),
  ).toBeVisible();
});

test('liga o modo observação e mostra o aviso', async ({ page }) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/autonomia');

  await expect(page.getByText('Modo observação ligado', { exact: true })).toHaveCount(0);
  await expect(page.getByText(/Ainda assim gasta IA/)).toBeVisible();

  await page.getByRole('switch', { name: 'Modo observação' }).click();

  await expect(page.getByText('Modo observação ligado', { exact: true })).toBeVisible();
  expect(gravacoes.observacao).toEqual([{ ligado: true }]);
});

test('valida e grava o teto de desconto, e libera a ação de desconto', async ({ page }) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/autonomia');

  const campo = page.getByLabel('Desconto máximo (%)');
  const salvar = page.getByRole('button', { name: 'Salvar', exact: true });
  const desconto = nivel(page, 'Oferecer desconto');

  await expect(salvar).toHaveCount(0);

  await campo.fill('150');
  await expect(page.getByText('O teto deve ficar entre 0 e 100.')).toBeVisible();
  await expect(salvar).toBeDisabled();

  await campo.fill('12,345');
  await expect(page.getByText('Use no máximo 2 casas decimais, por exemplo 12,5.')).toBeVisible();

  await campo.fill('12,5');
  await expect(salvar).toBeEnabled();
  await salvar.click();

  await expect(page.getByText('Teto de desconto salvo.')).toBeVisible();
  expect(gravacoes.teto).toEqual([{ percentualMaximo: 12.5 }]);
  await expect(opcao(desconto, 'Pede minha aprovação')).toBeEnabled();
  await expect(opcao(desconto, 'Faz sozinho')).toHaveCount(0);
});

test('ação de desconto sem teto só aceita "Passa para a equipe" e "Nunca faz" e leva ao campo do teto', async ({
  page,
}) => {
  await mockApi(page);
  await page.goto('/atendimento/configuracoes/autonomia');

  const desconto = nivel(page, 'Oferecer desconto');

  await expect(opcao(desconto, 'Faz sozinho')).toHaveCount(0);
  await expect(opcao(desconto, 'Pede minha aprovação')).toBeDisabled();
  await expect(opcao(desconto, 'Passa para a equipe')).toBeEnabled();
  await expect(opcao(desconto, 'Nunca faz')).toBeEnabled();

  await page.getByRole('button', { name: 'Definir o teto' }).click();
  await expect(page.getByLabel('Desconto máximo (%)')).toBeFocused();
});

test('S3-A07: explica cada nível e o preço vira assunto com "Pede minha aprovação" e "Passa para a equipe"', async ({
  page,
}) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/autonomia');

  await page.getByText('O que quer dizer cada opção').click();
  await expect(page.getByText(/não responde e passa a conversa para a equipe/)).toBeVisible();
  await expect(page.getByText(/continua a conversa normalmente/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Orçamento e preço' })).toBeVisible();

  const preco = nivel(page, 'Informar preço');

  await expect(preco.getByRole('option')).toHaveCount(2);
  await expect(preco).toHaveValue('autonomo');
  await expect(preco.locator('option:checked')).toHaveText('Pede minha aprovação');

  await abrir(page, 'informar_preco');

  await expect(
    page.getByText('Você ainda não escolheu: vale o padrão que aparece aqui.'),
  ).toBeVisible();

  await preco.selectOption('bloqueado');

  await expect(preco).toHaveValue('bloqueado');
  await expect(page.getByText('Informar preço: Passa para a equipe.')).toBeVisible();
  expect(gravacoes.nivel).toEqual([{ nome: 'informar_preco', autonomia: 'bloqueado' }]);
});

test('quando o back recusa, o nível volta e a mensagem aparece', async ({ page }) => {
  await mockApi(page, { recusarNivel: true });
  await page.goto('/atendimento/configuracoes/autonomia');

  const mover = nivel(page, 'Mover o negócio de etapa');

  await mover.selectOption('sombra');

  await expect(page.getByText(/Esta ferramenta sempre pede aprovação/)).toBeVisible();
  await expect(mover).toHaveValue('desligado');
});

test('sem ações disponíveis, ensina o que acontece', async ({ page }) => {
  await mockApi(page, { itens: [] });
  await page.goto('/atendimento/configuracoes/autonomia');

  await expect(
    page.getByText('O bot ainda não tem ações disponíveis.', { exact: false }),
  ).toBeVisible();
});

test('o MASTER só lê: vê a nota e os controles ficam desabilitados', async ({ page }) => {
  const gravacoes = await mockApi(page, { role: 'MASTER' });

  await page.goto('/atendimento/configuracoes/autonomia');

  await expect(
    page.getByText('Só o proprietário da conta muda o que o bot pode fazer.'),
  ).toBeVisible();

  await expect(page.getByRole('switch', { name: 'Modo observação' })).toBeDisabled();

  await expect(nivel(page, 'Mover o negócio de etapa')).toBeDisabled();

  await expect(page.getByRole('button', { name: 'Salvar', exact: true })).toHaveCount(0);
  expect(gravacoes.nivel).toEqual([]);
});

test('o OPERADOR não chega à tela de autonomia', async ({ page }) => {
  await mockApi(page, { role: 'OPERADOR' });
  await page.goto('/atendimento/configuracoes/autonomia');

  await expect(page).not.toHaveURL(/\/autonomia/);
  await expect(page.getByRole('switch')).toHaveCount(0);
});

test('no celular não há rolagem horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await mockApi(page);
  await page.goto('/atendimento/configuracoes/autonomia');

  await expect(nivel(page, 'Mover o negócio de etapa')).toBeVisible();

  const semRolagem = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  );

  expect(semRolagem).toBe(true);
});
