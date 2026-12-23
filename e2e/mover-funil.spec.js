/**
 * @file E2E de "Mover para outro funil" no card do quadro (S2-015): o caminho comum (Vendas →
 * Pós-venda) em até 3 cliques, da abertura do menu até confirmar; outro funil com etapa perdida e
 * motivo; conflito de versão (409) que mantém o card; e o OPERADOR sem funil visível para onde
 * mover. Back falso com estado, sem servidor real.
 */
import { expect, test } from '@playwright/test';

import { etapa, resposta, respostaDoQuadro, semAutomacao, usuario } from './helpers/funil';

const VERSAO = '2026-12-10T12:00:00.000Z';

const funil = (id, nome, tipo, padrao, status) => ({
  id,
  nome,
  tipo,
  position: padrao ? 0 : 1,
  padrao,
  ativo: true,
  visivelOperador: true,
  oportunidades: 1,
  automacao: semAutomacao,
  status,
});

const funisDoTenant = () => [
  funil('p1', 'Vendas', 'sales', true, [
    etapa('a1', 'novo', 'Novo', 'aberto'),
    etapa('a2', 'ganho', 'Ganho', 'ganho'),
    etapa('a3', 'perdido', 'Perdido', 'perdido'),
  ]),
  funil('p2', 'Pós-venda', 'service', false, [
    etapa('b1', 'aguardando', 'Aguardando início', 'aberto'),
    etapa('b2', 'concluido', 'Concluído', 'ganho'),
    etapa('b3', 'cancelado', 'Cancelado', 'perdido'),
  ]),
  funil('p3', 'Recompra', 'sales', false, [
    etapa('c1', 'novo_2', 'Contato', 'aberto'),
    etapa('c2', 'ganho_2', 'Ganho', 'ganho'),
    etapa('c3', 'perdido_2', 'Perdido', 'perdido'),
  ]),
];

const campoMotivo = {
  chave: 'motivoPerda',
  label: 'Motivo da perda',
  tipo: 'selecao',
  camada: 2,
  obrigatorio: false,
  ordem: 1,
  lista: 'motivo_perda',
  opcoes: ['preco'],
  opcoesLista: [{ key: 'preco', label: 'Preço', color: null, ativo: true }],
};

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

/**
 * Back falso com estado: `cards[funil][etapa]`. `conflito` faz o mover-funil responder 409.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ role?: string, funis?: ReturnType<typeof funisDoTenant>, conflito?: boolean }} [opcoes]
 */
function mockApi(page, { role = 'DONO', funis = funisDoTenant(), conflito = false } = {}) {
  const user = usuario(role);
  const cards = { p1: { novo: [cardDe('d1', 'Ana Souza')] }, p2: {}, p3: {} };
  const pedidos = [];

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
      return route.fulfill(resposta([campoMotivo]));
    }

    if (path === '/crm/configuracoes/pipelines') {
      return route.fulfill(resposta(funis));
    }

    const mover = path.match(/^\/crm\/oportunidades\/([^/]+)\/mover-funil$/);

    if (req.method() === 'POST' && mover) {
      pedidos.push({ id: mover[1], corpo });

      if (conflito) {
        return route.fulfill({
          status: 409,
          json: {
            statusCode: 409,
            data: null,
            error: {
              code: 'RESOURCE_CONFLICT',
              message: 'Este negócio foi alterado por outra pessoa. Carregue a versão atual.',
            },
          },
        });
      }

      const card = cards.p1.novo.find((item) => item.entidadeId === mover[1]);

      cards.p1.novo = cards.p1.novo.filter((item) => item !== card);
      cards[corpo.pipelineId][corpo.status] = [card];

      return route.fulfill(
        resposta({
          id: card.entidadeId,
          leadId: card.leadId,
          pipelineId: corpo.pipelineId,
          pipelineAnteriorId: 'p1',
          status: corpo.status,
          atualizadaEm: '2026-12-10T12:05:00.000Z',
          avisos: [],
        }),
      );
    }

    const alvo = funis.find((item) => path.includes(`/quadros/crm_oportunidades/${item.id}/`));

    if (alvo && path.endsWith('/cards/busca')) {
      const itens = cards[alvo.id][corpo?.colunaRef] ?? [];

      return route.fulfill(resposta({ proximoCursor: null, itens }));
    }

    if (alvo && path.endsWith('/resumo')) {
      const total = (cards[alvo.id][corpo?.colunaRef] ?? []).length;

      return route.fulfill(resposta({ total, soma: null }));
    }

    return route.fulfill(resposta(respostaDoQuadro(path, alvo?.status)));
  });

  return { pedidos };
}

const coluna = (page, nome) => page.getByRole('region', { name: nome });

test('Vendas → Pós-venda em 3 cliques, da abertura do menu até confirmar', async ({ page }) => {
  const { pedidos } = mockApi(page);
  let cliques = 0;
  const clicar = async (alvo) => {
    cliques += 1;
    await alvo.click();
  };

  await page.goto('/kanban/pipeline/p1');
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toBeVisible();

  await clicar(page.getByRole('button', { name: 'Mover Ana Souza' }));
  await clicar(page.getByRole('menuitem', { name: 'Mover para outro funil…' }));

  const dialogo = page.getByRole('dialog', { name: 'Mover para outro funil' });

  // O destino comum já vem marcado: de Vendas, o Pós-venda na primeira etapa aberta.
  await expect(dialogo.getByRole('radio', { name: 'Pós-venda' })).toHaveAttribute(
    'aria-checked',
    'true',
  );

  await expect(dialogo.getByRole('radio', { name: 'Aguardando início' })).toHaveAttribute(
    'aria-checked',
    'true',
  );

  // Só Funil e Etapa na tela.
  await expect(dialogo.getByText(/pipeline|status/i)).toHaveCount(0);

  await clicar(dialogo.getByRole('button', { name: 'Mover' }));

  await expect(dialogo).toBeHidden();
  await expect(page.getByText('Negócio movido para Pós-venda › Aguardando início.')).toBeVisible();
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toHaveCount(0);

  expect(cliques).toBeLessThanOrEqual(3);

  expect(pedidos).toEqual([
    {
      id: 'd1',
      corpo: { pipelineId: 'p2', status: 'aguardando', expectedUpdatedAt: VERSAO },
    },
  ]);

  // O quadro de destino mostra o negócio.
  await page.goto('/kanban/pipeline/p2');
  await expect(coluna(page, 'Aguardando início').getByText('Ana Souza')).toBeVisible();
});

test('outro funil e etapa perdida pedem o motivo, que vai junto', async ({ page }) => {
  const { pedidos } = mockApi(page);
  let cliques = 0;
  const clicar = async (alvo) => {
    cliques += 1;
    await alvo.click();
  };

  await page.goto('/kanban/pipeline/p1');
  await clicar(page.getByRole('button', { name: 'Mover Ana Souza' }));
  await clicar(page.getByRole('menuitem', { name: 'Mover para outro funil…' }));

  const dialogo = page.getByRole('dialog', { name: 'Mover para outro funil' });

  // Escolher outro funil: 1 clique a mais, e a etapa volta à primeira aberta dele.
  await clicar(dialogo.getByRole('radio', { name: 'Recompra' }));

  await expect(dialogo.getByRole('radio', { name: 'Contato' })).toHaveAttribute(
    'aria-checked',
    'true',
  );

  const comOutroFunil = cliques + 1;

  await clicar(dialogo.getByRole('radio', { name: 'Perdido' }));
  await clicar(dialogo.getByRole('combobox', { name: 'Motivo da perda' }));
  await clicar(page.getByRole('option', { name: 'Preço' }));
  await clicar(dialogo.getByRole('button', { name: 'Mover' }));

  await expect(dialogo).toBeHidden();

  expect(pedidos.at(-1).corpo).toEqual({
    pipelineId: 'p3',
    status: 'perdido_2',
    motivoPerda: 'preco',
    expectedUpdatedAt: VERSAO,
  });

  // Abrir o menu + item + funil + Mover = 4; depois de aberto o menu, 3.
  expect(comOutroFunil).toBe(4);
});

test('conflito de versão (409) mostra o aviso e o card fica no quadro', async ({ page }) => {
  mockApi(page, { conflito: true });

  await page.goto('/kanban/pipeline/p1');
  await page.getByRole('button', { name: 'Mover Ana Souza' }).click();
  await page.getByRole('menuitem', { name: 'Mover para outro funil…' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Mover para outro funil' });

  await dialogo.getByRole('button', { name: 'Mover' }).click();

  await expect(dialogo.getByText(/alterado por outra pessoa/).first()).toBeVisible();
  await expect(dialogo).toBeVisible();

  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toBeVisible();
});

test('OPERADOR sem outro funil visível não vê "Mover para outro funil…"', async ({ page }) => {
  // A listagem do back já tira o funil oculto do OPERADOR: só sobra Vendas.
  mockApi(page, { role: 'OPERADOR', funis: [funisDoTenant()[0]] });

  await page.goto('/kanban/pipeline/p1');
  await page.getByRole('button', { name: 'Mover Ana Souza' }).click();

  await expect(page.getByRole('menuitem', { name: 'Ganho' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Mover para outro funil…' })).toHaveCount(0);
});
