/**
 * @file E2E da etapa Entrada opcional (S2-016): o toggle "Etapa Entrada" na aba Etapas do editor
 * (liga, desliga com confirmação quando há negócios e mostra a mensagem do back), a coluna Entrada
 * no quadro com "Aceitar" (move para a próxima etapa aberta) e "Descartar" (arquiva, com
 * confirmação) e o OPERADOR só lendo. Back falso com estado, sem servidor real.
 */
import { expect, test } from '@playwright/test';

import { etapa, resposta, respostaDoQuadro, semAutomacao, usuario } from './helpers/funil';

const VERSAO = '2026-12-10T12:00:00.000Z';

const cardDe = (id, titulo) => ({
  entidadeId: id,
  leadId: `lead-${id}`,
  titulo,
  atualizadoEm: VERSAO,
  rotaFicha: `/crm/leads/lead-${id}`,
  podeMover: true,
  subtitulo: [],
  destaques: [],
  selos: [],
});

const entradaLigada = () => etapa('e1', 'entrada', 'Entrada', 'aberto', { usos: 1 });

/** `comEntrada`: o funil já nasce com a Entrada ligada; `erroAoDesligar`: o back recusa com 409. */
function mockApi(page, { role = 'DONO', comEntrada = false, erroAoDesligar = null } = {}) {
  const user = usuario(role);
  const chamadas = [];
  const cards = { entrada: [cardDe('d1', 'Ana Souza'), cardDe('d2', 'Bruno Lima')], novo: [] };
  const vendas = {
    id: 'p1',
    nome: 'Vendas',
    tipo: 'sales',
    position: 0,
    padrao: true,
    ativo: true,
    visivelOperador: true,
    oportunidades: 2,
    automacao: semAutomacao,
    entrada: comEntrada ? { ativa: true, key: 'entrada' } : { ativa: false, key: null },
    status: [
      ...(comEntrada ? [entradaLigada()] : []),
      etapa('a1', 'novo', 'Novo', 'aberto', { probabilidadePadrao: 10 }),
      etapa('a2', 'ganho', 'Ganho', 'ganho', { probabilidadePadrao: 100 }),
    ],
  };

  page.route('**/api/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname.replace(/^\/api/, '');
    const corpo = req.postDataJSON?.() ?? null;

    if (path === '/auth/session') {
      return route.fulfill(resposta({ accessToken: 'test-access-token', user }));
    }

    if (path === '/me') {
      return route.fulfill(resposta(user));
    }

    if (path === '/crm/usuarios') {
      return route.fulfill(resposta([{ id: 'u1', nome: 'Dora Dona' }]));
    }

    if (path === '/crm/leads/fields') {
      return route.fulfill(resposta([]));
    }

    if (path === '/crm/configuracoes/pipelines/modelos') {
      return route.fulfill(resposta({ limite: 5, usados: 1, modelos: [] }));
    }

    if (req.method() === 'PUT' && path === '/crm/configuracoes/pipelines/p1') {
      chamadas.push({ metodo: 'PUT', path, corpo });

      if (corpo.entradaAtiva === false && erroAoDesligar) {
        return route.fulfill({
          status: 409,
          json: { statusCode: 409, error: { message: erroAoDesligar } },
        });
      }

      if (corpo.entradaAtiva) {
        vendas.entrada = { ativa: true, key: 'entrada' };

        vendas.status = [
          etapa('e1', 'entrada', 'Entrada', 'aberto', { usos: 0 }),
          ...vendas.status,
        ];
      } else {
        vendas.entrada = { ativa: false, key: 'entrada' };
        vendas.status = vendas.status.filter((item) => item.key !== 'entrada');
      }

      return route.fulfill(resposta(vendas));
    }

    if (req.method() === 'PATCH' && path.endsWith('/mover')) {
      chamadas.push({ metodo: 'PATCH', path, corpo });

      const id = path.match(/cards\/([^/]+)\/mover/)[1];
      const card = cards.entrada.find((item) => item.entidadeId === id);

      cards.entrada = cards.entrada.filter((item) => item !== card);
      cards.novo = [card];

      return route.fulfill(
        resposta({
          entidadeId: id,
          colunaRef: corpo.colunaDestino,
          conflito: false,
          avisos: [],
          atualizadoEm: VERSAO,
          saiuDoFiltro: false,
        }),
      );
    }

    if (req.method() === 'POST' && path.endsWith('/arquivar')) {
      chamadas.push({ metodo: 'POST', path });

      const id = path.match(/oportunidades\/([^/]+)\/arquivar/)[1];

      cards.entrada = cards.entrada.filter((item) => item.entidadeId !== id);

      return route.fulfill(resposta({ id, arquivadaEm: VERSAO }));
    }

    if (path === '/crm/configuracoes/pipelines') {
      return route.fulfill(resposta([vendas]));
    }

    if (path === '/crm/configuracoes/listas') {
      return route.fulfill(resposta({ status: [], motivo_perda: [] }));
    }

    if (path.endsWith('/cards/busca')) {
      return route.fulfill(resposta({ proximoCursor: null, itens: cards[corpo?.colunaRef] ?? [] }));
    }

    if (path.endsWith('/resumo')) {
      return route.fulfill(resposta({ total: (cards[corpo?.colunaRef] ?? []).length, soma: null }));
    }

    return route.fulfill(resposta(respostaDoQuadro(path, vendas.status)));
  });

  return { chamadas };
}

const editor = (page) => page.getByRole('dialog', { name: 'Funil Vendas' });
const coluna = (page, nome) => page.getByRole('region', { name: nome });

test('o DONO liga a etapa Entrada na aba Etapas e ela aparece fixa no início', async ({ page }) => {
  const { chamadas } = mockApi(page);

  await page.goto('/kanban/pipeline/p1?editar=funil');

  const painel = editor(page);

  await expect(painel.getByText('Este funil não tem etapa Entrada.')).toHaveCount(0);
  await painel.getByRole('switch', { name: 'Etapa Entrada' }).click();

  await expect(painel.getByRole('list', { name: 'Entrada, fixa no início' })).toBeVisible();
  await expect(painel.getByText(/Fixa no início/)).toBeVisible();

  expect(chamadas).toEqual([
    { metodo: 'PUT', path: '/crm/configuracoes/pipelines/p1', corpo: { entradaAtiva: true } },
  ]);

  // A Entrada não aparece de novo entre as etapas comuns, que podem ser reordenadas.
  await expect(
    painel
      .getByRole('list', { name: 'Etapas de Vendas' })
      .getByRole('button', { name: /^Renomear/ }),
  ).toHaveText(['Novo']);
});

test('desligar com negócios na Entrada pede confirmação e explica para onde eles vão', async ({
  page,
}) => {
  const { chamadas } = mockApi(page, { comEntrada: true });

  await page.goto('/kanban/pipeline/p1?editar=funil');
  await editor(page).getByRole('switch', { name: 'Etapa Entrada' }).click();

  const confirmar = page.getByRole('alertdialog', { name: 'Desligar a etapa Entrada?' });

  await expect(confirmar.getByText(/1 negócio na Entrada/)).toBeVisible();
  await expect(confirmar.getByText(/vão para a próxima etapa aberta/)).toBeVisible();
  expect(chamadas).toHaveLength(0);

  await confirmar.getByRole('button', { name: 'Desligar Entrada' }).click();

  await expect(confirmar).toBeHidden();

  expect(chamadas).toEqual([
    { metodo: 'PUT', path: '/crm/configuracoes/pipelines/p1', corpo: { entradaAtiva: false } },
  ]);

  await expect(editor(page).getByRole('list', { name: 'Entrada, fixa no início' })).toHaveCount(0);
});

test('o back recusa desligar sem outra etapa aberta e a mensagem que ensina aparece', async ({
  page,
}) => {
  mockApi(page, {
    comEntrada: true,
    erroAoDesligar: 'Crie uma etapa aberta para receber os negócios da Entrada.',
  });

  await page.goto('/kanban/pipeline/p1?editar=funil');
  await editor(page).getByRole('switch', { name: 'Etapa Entrada' }).click();

  await page
    .getByRole('alertdialog', { name: 'Desligar a etapa Entrada?' })
    .getByRole('button', { name: 'Desligar Entrada' })
    .click();

  await expect(
    page.getByText('Crie uma etapa aberta para receber os negócios da Entrada.').first(),
  ).toBeVisible();
});

test('no quadro, Aceitar leva o negócio para a próxima etapa aberta', async ({ page }) => {
  const { chamadas } = mockApi(page, { comEntrada: true });

  await page.goto('/kanban/pipeline/p1');
  await expect(coluna(page, 'Entrada').getByText('Ana Souza')).toBeVisible();
  await expect(coluna(page, 'Entrada').getByText('Bruno Lima')).toBeVisible();

  await coluna(page, 'Entrada').getByRole('button', { name: 'Aceitar Ana Souza' }).click();

  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toBeVisible();
  await expect(coluna(page, 'Entrada').getByText('Ana Souza')).toHaveCount(0);
  expect(chamadas).toHaveLength(1);

  expect(chamadas[0]).toMatchObject({
    metodo: 'PATCH',
    path: '/kanban/quadros/crm_oportunidades/p1/cards/d1/mover',
    corpo: { colunaDestino: 'novo' },
  });
});

test('no quadro, Descartar confirma e arquiva (não marca perdido)', async ({ page }) => {
  const { chamadas } = mockApi(page, { comEntrada: true });

  await page.goto('/kanban/pipeline/p1');
  await coluna(page, 'Entrada').getByRole('button', { name: 'Descartar Bruno Lima' }).click();

  const confirmar = page.getByRole('alertdialog', { name: 'Descartar “Bruno Lima”?' });

  await expect(confirmar.getByText(/não conta como perdido/)).toBeVisible();
  expect(chamadas).toHaveLength(0);

  await confirmar.getByRole('button', { name: 'Descartar' }).click();

  await expect(page.getByText('"Bruno Lima" descartado e arquivado.')).toBeVisible();
  await expect(coluna(page, 'Entrada').getByText('Bruno Lima')).toHaveCount(0);
  expect(chamadas).toEqual([{ metodo: 'POST', path: '/crm/oportunidades/d2/arquivar' }]);
});

test('sem Entrada ligada o quadro não tem os botões Aceitar e Descartar', async ({ page }) => {
  mockApi(page);

  await page.goto('/kanban/pipeline/p1');
  await expect(coluna(page, 'Novo')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Aceitar|^Descartar/ })).toHaveCount(0);
});

test('o OPERADOR vê a Entrada só leitura no editor', async ({ page }) => {
  const { chamadas } = mockApi(page, { role: 'OPERADOR', comEntrada: true });

  await page.goto('/crm/configuracoes/pipelines?pipeline=p1&editar=funil');
  await expect(editor(page).getByRole('list', { name: 'Entrada, fixa no início' })).toBeVisible();
  await expect(editor(page).getByRole('switch', { name: 'Etapa Entrada' })).toHaveCount(0);
  expect(chamadas).toHaveLength(0);
});
