/**
 * @file E2E da seção Autonomia das Configurações do Atendimento (S2-A08/S2-A10), com a API mockada:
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
async function mockApi(page, { role = 'DONO', itens = ITENS, recusarNivel = false } = {}) {
  const user = usuario(role);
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
  const gravacoes = { nivel: [], observacao: [], teto: [] };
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

const grupo = (page, titulo) => page.getByRole('radiogroup', { name: titulo });

test('muda o nível de uma ação e a tela reflete', async ({ page }) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/autonomia');

  const mover = grupo(page, 'Mover o negócio de etapa');

  await expect(mover.getByRole('radio', { name: 'Nunca faz' })).toBeChecked();
  await expect(page.getByText('Marcar Ganho ou Perdido sempre pede sua aprovação.')).toBeVisible();

  await mover.getByRole('radio', { name: 'Pede minha aprovação' }).click();

  await expect(mover.getByRole('radio', { name: 'Pede minha aprovação' })).toBeChecked();
  expect(gravacoes.nivel).toEqual([{ nome: 'mover_etapa', autonomia: 'sombra' }]);

  await page.getByText('Últimas mudanças').click();

  await expect(
    page.getByText(
      'Maria Silva mudou Mover o negócio de etapa de Nunca faz para Pede minha aprovação · 11/12 14:30',
    ),
  ).toBeVisible();
});

test('as setas do teclado trocam o nível dentro do grupo', async ({ page }) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/autonomia');

  const mover = grupo(page, 'Mover o negócio de etapa');

  await mover.getByRole('radio', { name: 'Nunca faz' }).focus();
  await page.keyboard.press('ArrowUp');

  await expect(mover.getByRole('radio', { name: 'Bloqueado' })).toBeChecked();
  expect(gravacoes.nivel).toEqual([{ nome: 'mover_etapa', autonomia: 'bloqueado' }]);
});

test('ação com teto não deixa escolher "Faz sozinho" e explica o motivo', async ({ page }) => {
  await mockApi(page);
  await page.goto('/atendimento/configuracoes/autonomia');

  const ganho = grupo(page, 'Marcar o negócio como ganho');

  await expect(ganho.getByRole('radio', { name: 'Faz sozinho' })).toBeDisabled();
  await expect(ganho.getByRole('radio', { name: 'Pede minha aprovação' })).toBeEnabled();

  await expect(
    page.getByText(/não pode ser desfeita, então sempre pede sua aprovação/),
  ).toBeVisible();
});

test('liga o modo observação e mostra o aviso', async ({ page }) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/autonomia');

  await expect(page.getByText('Modo observação ligado', { exact: true })).toHaveCount(0);
  await expect(page.getByText(/consome créditos de IA/)).toBeVisible();

  await page.getByRole('switch', { name: 'Modo observação' }).click();

  await expect(page.getByText('Modo observação ligado', { exact: true })).toBeVisible();
  expect(gravacoes.observacao).toEqual([{ ligado: true }]);
});

test('valida e grava o teto de desconto, e libera a ação de desconto', async ({ page }) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/autonomia');

  const campo = page.getByLabel('Desconto máximo (%)');
  const salvar = page.getByRole('button', { name: 'Salvar teto' });
  const desconto = grupo(page, 'Oferecer desconto');

  await expect(salvar).toBeDisabled();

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
  await expect(desconto.getByRole('radio', { name: 'Faz sozinho' })).toBeEnabled();
});

test('ação de desconto sem teto só aceita "Bloqueado" e "Nunca faz" e leva ao campo do teto', async ({
  page,
}) => {
  await mockApi(page);
  await page.goto('/atendimento/configuracoes/autonomia');

  const desconto = grupo(page, 'Oferecer desconto');

  await expect(desconto.getByRole('radio', { name: 'Faz sozinho' })).toBeDisabled();
  await expect(desconto.getByRole('radio', { name: 'Pede minha aprovação' })).toBeDisabled();
  await expect(desconto.getByRole('radio', { name: 'Bloqueado' })).toBeEnabled();
  await expect(desconto.getByRole('radio', { name: 'Nunca faz' })).toBeEnabled();

  await page.getByRole('button', { name: 'Ir para o teto de desconto' }).click();
  await expect(page.getByLabel('Desconto máximo (%)')).toBeFocused();
});

test('S3-A07: explica cada nível e o preço vira assunto com "Faz sozinho" e "Bloqueado"', async ({
  page,
}) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/autonomia');

  await expect(page.getByText('O que cada nível faz')).toBeVisible();
  await expect(page.getByText(/passa a conversa para a equipe na hora/)).toBeVisible();
  await expect(page.getByText(/continua a conversa normalmente/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Preço e desconto' })).toBeVisible();

  const preco = grupo(page, 'Informar preço');

  await expect(preco.getByRole('radio')).toHaveCount(2);
  await expect(preco.getByRole('radio', { name: 'Faz sozinho' })).toBeChecked();

  await expect(
    page.getByText('Você ainda não escolheu: vale o que já acontece hoje.'),
  ).toBeVisible();

  await preco.getByRole('radio', { name: 'Bloqueado' }).click();

  await expect(preco.getByRole('radio', { name: 'Bloqueado' })).toBeChecked();
  await expect(page.getByText('Informar preço: Bloqueado.')).toBeVisible();
  expect(gravacoes.nivel).toEqual([{ nome: 'informar_preco', autonomia: 'bloqueado' }]);
});

test('quando o back recusa, o nível volta e a mensagem aparece', async ({ page }) => {
  await mockApi(page, { recusarNivel: true });
  await page.goto('/atendimento/configuracoes/autonomia');

  const mover = grupo(page, 'Mover o negócio de etapa');

  await mover.getByRole('radio', { name: 'Faz sozinho' }).click();

  await expect(page.getByText(/Esta ferramenta sempre pede aprovação/)).toBeVisible();
  await expect(mover.getByRole('radio', { name: 'Nunca faz' })).toBeChecked();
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
    page.getByText('Só o proprietário da conta altera a autonomia do bot.'),
  ).toBeVisible();

  await expect(page.getByRole('switch', { name: 'Modo observação' })).toBeDisabled();

  await expect(
    grupo(page, 'Mover o negócio de etapa').getByRole('radio', { name: 'Pede minha aprovação' }),
  ).toBeDisabled();

  await expect(page.getByRole('button', { name: 'Salvar teto' })).toHaveCount(0);
  expect(gravacoes.nivel).toEqual([]);
});

test('o OPERADOR não chega à tela de autonomia', async ({ page }) => {
  await mockApi(page, { role: 'OPERADOR' });
  await page.goto('/atendimento/configuracoes/autonomia');

  await expect(page).not.toHaveURL(/\/autonomia/);
  await expect(page.getByRole('radio')).toHaveCount(0);
  await expect(page.getByRole('switch')).toHaveCount(0);
});

test('no celular não há rolagem horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await mockApi(page);
  await page.goto('/atendimento/configuracoes/autonomia');

  await expect(page.getByRole('radiogroup', { name: 'Mover o negócio de etapa' })).toBeVisible();

  const semRolagem = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  );

  expect(semRolagem).toBe(true);
});
