/**
 * @file E2E de "Ganhou e Perdeu em um gesto" (S2-014): as faixas que aparecem ao arrastar um card,
 * ganhar em 1 gesto, perder em 1 gesto + 2 cliques (motivo e confirmar), cancelar, funil antigo com
 * várias etapas finais, o filtro "Ganhos / Perdidos" e o OPERADOR. Back falso com estado.
 */
import { expect, test } from '@playwright/test';

import { etapa, resposta, semAutomacao, usuario } from './helpers/funil';

const VERSAO = '2026-12-10T12:00:00.000Z';

const funil = (status) => ({
  id: 'p1',
  nome: 'Vendas',
  tipo: 'sales',
  position: 0,
  padrao: true,
  ativo: true,
  visivelOperador: true,
  oportunidades: 2,
  automacao: semAutomacao,
  status,
});

const FUNIL_COMUM = [
  etapa('a1', 'novo', 'Novo', 'aberto'),
  etapa('a2', 'proposta', 'Proposta', 'aberto'),
  etapa('a3', 'ganho', 'Ganho', 'ganho'),
  etapa('a4', 'perdido', 'Perdido', 'perdido'),
];

// Funil antigo: etapas finais de sobra, e uma desativada que ainda tem negócio.
const FUNIL_ANTIGO = [
  etapa('b1', 'novo', 'Novo', 'aberto'),
  etapa('b2', 'ganho_velho', 'Ganho antigo', 'ganho', { ativo: false }),
  etapa('b3', 'ganho', 'Ganho', 'ganho'),
  etapa('b4', 'ganho_2', 'Ganho 2', 'ganho'),
  etapa('b5', 'perdido', 'Perdido', 'perdido'),
  etapa('b6', 'perdido_2', 'Perdido 2', 'perdido'),
];

const campoMotivo = (acesso = 'edit') => ({
  chave: 'motivoPerda',
  label: 'Motivo da perda',
  tipo: 'selecao',
  camada: 2,
  obrigatorio: false,
  ordem: 1,
  lista: 'motivo_perda',
  acesso,
  opcoes: ['preco', 'concorrente'],
  opcoesLista: [
    { key: 'preco', label: 'Preço', color: null, ativo: true },
    { key: 'concorrente', label: 'Concorrente', color: null, ativo: true },
  ],
});

const cardDe = (id, titulo, podeMover = true) => ({
  entidadeId: id,
  leadId: `lead-${id}`,
  titulo,
  atualizadoEm: VERSAO,
  rotaFicha: `/crm/leads/lead-${id}`,
  podeMover,
  subtitulo: [],
  destaques: [],
  selos: [],
});

/**
 * Back falso com estado: `cards[coluna]`. `exigeMotivo` recusa o mover para perdido sem motivo,
 * como a regra de fábrica.
 *
 * @param {import('@playwright/test').Page} page
 */
function mockApi(
  page,
  { role = 'DONO', status = FUNIL_COMUM, exigeMotivo = true, campos = [campoMotivo()] } = {},
) {
  const user = usuario(role);
  const cards = {
    novo: [cardDe('d1', 'Ana Souza'), cardDe('d2', 'Bruno Lima', role !== 'OPERADOR')],
    ganho: status === FUNIL_ANTIGO ? [cardDe('d9', 'Carla Antiga')] : [],
  };
  const pedidos = [];
  const buscas = [];
  const categoriaDe = (ref) => status.find((item) => item.key === ref)?.category;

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
      return route.fulfill(resposta(campos));
    }

    if (path === '/crm/configuracoes/pipelines') {
      return route.fulfill(resposta([funil(status)]));
    }

    if (!path.includes('/quadros/crm_oportunidades/p1/')) {
      return route.fulfill(
        resposta(
          path.startsWith('/notificacoes')
            ? { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 }
            : [],
        ),
      );
    }

    if (path.endsWith('/colunas')) {
      return route.fulfill(
        resposta(
          status.map(({ key, label, category, ativo }) => ({
            ref: key,
            nome: label,
            categoria: category,
            ativa: ativo,
          })),
        ),
      );
    }

    const mover = path.match(/\/cards\/([^/]+)\/mover$/);

    if (req.method() === 'PATCH' && mover) {
      pedidos.push({ id: mover[1], corpo });

      if (
        exigeMotivo &&
        categoriaDe(corpo.colunaDestino) === 'perdido' &&
        !corpo.campos?.motivoPerda
      ) {
        return route.fulfill({
          status: 400,
          json: {
            statusCode: 400,
            data: null,
            error: {
              code: 'CAMPOS_OBRIGATORIOS',
              message: 'Preencha os campos obrigatórios.',
              fields: { motivoPerda: ['Motivo da perda é obrigatório'] },
            },
          },
        });
      }

      const origem = Object.keys(cards).find((ref) =>
        cards[ref].some((item) => item.entidadeId === mover[1]),
      );
      const card = cards[origem].find((item) => item.entidadeId === mover[1]);

      cards[origem] = cards[origem].filter((item) => item !== card);
      cards[corpo.colunaDestino] = [card, ...(cards[corpo.colunaDestino] ?? [])];

      return route.fulfill(
        resposta({
          entidadeId: mover[1],
          colunaRef: corpo.colunaDestino,
          conflito: false,
          avisos: [],
          atualizadoEm: '2026-12-10T12:05:00.000Z',
          saiuDoFiltro: false,
        }),
      );
    }

    // O back de verdade limita a `categoriaDaEtapa`; o falso faz o mesmo.
    const filtrada = (ref) => {
      const categorias = corpo?.filtros?.categoriaDaEtapa;

      return !categorias || categorias.includes(categoriaDe(ref));
    };

    if (path.endsWith('/cards/busca')) {
      buscas.push(corpo);

      return route.fulfill(
        resposta({
          proximoCursor: null,
          itens: filtrada(corpo.colunaRef) ? (cards[corpo.colunaRef] ?? []) : [],
        }),
      );
    }

    if (path.endsWith('/resumo')) {
      return route.fulfill(
        resposta({
          total: filtrada(corpo.colunaRef) ? (cards[corpo.colunaRef] ?? []).length : 0,
          soma: null,
        }),
      );
    }

    return route.fulfill(resposta([]));
  });

  return { pedidos, buscas };
}

const coluna = (page, nome) => page.getByRole('region', { name: nome, exact: true });
const faixa = (page, tipo) => page.locator(`[data-faixa="${tipo}"]`);

/** Pega o card, arrasta até o centro da faixa e solta: o gesto único. */
async function arrastarParaFaixa(page, titulo, tipo, { soltar = true } = {}) {
  const card = page.getByRole('button', { name: titulo, exact: true });
  const origem = await card.boundingBox();

  await page.mouse.move(origem.x + 20, origem.y + 10);
  await page.mouse.down();
  await page.mouse.move(origem.x + 60, origem.y + 40, { steps: 4 });

  // A faixa só existe durante o arraste: espera ela aparecer antes de medir o destino.
  await expect(faixa(page, tipo)).toBeVisible();

  const alvo = await faixa(page, tipo).boundingBox();

  await page.mouse.move(alvo.x + alvo.width / 2, alvo.y + alvo.height / 2, { steps: 12 });
  await page.waitForTimeout(50);

  if (soltar) {
    await page.mouse.up();
  }
}

test('Ganhou e Perdeu só aparecem no arraste; ganho e perda não são colunas', async ({ page }) => {
  mockApi(page);

  await page.goto('/crm/negocios?pipeline=p1');
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toBeVisible();
  await expect(coluna(page, 'Proposta')).toBeVisible();
  await expect(coluna(page, 'Ganho')).toHaveCount(0);
  await expect(coluna(page, 'Perdido')).toHaveCount(0);
  await expect(faixa(page, 'ganhou')).toBeHidden();
  await expect(faixa(page, 'perdeu')).toBeHidden();

  await arrastarParaFaixa(page, 'Ana Souza', 'ganhou', { soltar: false });
  await expect(faixa(page, 'ganhou')).toBeVisible();
  await expect(faixa(page, 'perdeu')).toBeVisible();
  await expect(faixa(page, 'ganhou')).toContainText('Ganhou');
  await expect(faixa(page, 'perdeu')).toContainText('Perdeu');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(faixa(page, 'ganhou')).toBeHidden();

  // Só Funil e Etapa na tela.
  await expect(page.getByText(/pipeline|status/i)).toHaveCount(0);
});

test('ganhar é 1 gesto: soltar em Ganhou move para a etapa de ganho, sem clique', async ({
  page,
}) => {
  const { pedidos } = mockApi(page);
  let cliques = 0;

  page.on('click', () => {
    cliques += 1;
  });

  await page.goto('/crm/negocios?pipeline=p1');
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toBeVisible();

  await arrastarParaFaixa(page, 'Ana Souza', 'ganhou');

  await expect(page.getByText('Ganhou: "Ana Souza" foi para Ganho.')).toBeVisible();
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toHaveCount(0);

  expect(pedidos).toEqual([
    { id: 'd1', corpo: { colunaDestino: 'ganho', expectedUpdatedAt: VERSAO } },
  ]);

  // O mouse.down/up do gesto vira um evento de clique no mesmo elemento só se não houver arraste.
  expect(cliques).toBe(0);
});

test('perder é 1 gesto + 2 cliques: a lista de motivos abre, escolhe e confirma', async ({
  page,
}) => {
  const { pedidos } = mockApi(page);
  let cliques = 0;
  const clicar = async (alvo) => {
    cliques += 1;
    await alvo.click();
  };

  await page.goto('/crm/negocios?pipeline=p1');
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toBeVisible();

  await arrastarParaFaixa(page, 'Ana Souza', 'perdeu');

  const dialogo = page.getByRole('dialog', { name: 'Por que perdeu?' });

  await expect(dialogo).toBeVisible();
  // Nada foi enviado antes do motivo, e o card ainda está na coluna.
  expect(pedidos).toEqual([]);
  await expect(dialogo.getByRole('button', { name: 'Confirmar' })).toBeDisabled();
  // O foco abre dentro da lista de motivos.
  await expect(dialogo.getByRole('radio', { name: 'Preço' })).toBeFocused();
  // O diálogo ainda anima ao abrir: um clique nesse intervalo pode não marcar o motivo.
  await page.waitForTimeout(400);

  await clicar(dialogo.getByText('Preço'));
  await expect(dialogo.getByRole('radio', { name: 'Preço' })).toBeChecked();
  await clicar(dialogo.getByRole('button', { name: 'Confirmar' }));

  await expect(dialogo).toBeHidden();
  await expect(page.getByText('Perdeu: "Ana Souza" foi para Perdido.')).toBeVisible();
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toHaveCount(0);

  expect(pedidos).toEqual([
    {
      id: 'd1',
      corpo: {
        colunaDestino: 'perdido',
        expectedUpdatedAt: VERSAO,
        campos: { motivoPerda: 'preco' },
      },
    },
  ]);

  expect(cliques).toBe(2);
});

test('cancelar a perda não move nada e devolve o foco ao card', async ({ page }) => {
  const { pedidos } = mockApi(page);

  await page.goto('/crm/negocios?pipeline=p1');
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toBeVisible();
  await arrastarParaFaixa(page, 'Ana Souza', 'perdeu');

  const dialogo = page.getByRole('dialog', { name: 'Por que perdeu?' });

  await dialogo.getByText('Concorrente').click();
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();

  await expect(dialogo).toBeHidden();
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ana Souza', exact: true })).toBeFocused();
  expect(pedidos).toEqual([]);

  // Esc também cancela.
  await arrastarParaFaixa(page, 'Ana Souza', 'perdeu');
  await expect(dialogo).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
  expect(pedidos).toEqual([]);
});

test('teclado: alça do card, setas até a faixa e Espaço solta', async ({ page }) => {
  const { pedidos } = mockApi(page);

  await page.goto('/crm/negocios?pipeline=p1');
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toBeVisible();

  await page.getByRole('button', { name: 'Arrastar Ana Souza' }).focus();
  await page.keyboard.press('Space');
  await expect(faixa(page, 'ganhou')).toBeVisible();

  // As áreas dos destinos são medidas logo depois de pegar o card: a seta repete até valer.
  await expect(async () => {
    await page.keyboard.press('ArrowDown');
    await expect(page.getByText('Sobre Ganhou.')).toBeAttached({ timeout: 500 });
  }).toPass();

  await page.keyboard.press('Space');

  await expect(page.getByText('Ganhou: "Ana Souza" foi para Ganho.')).toBeVisible();

  expect(pedidos).toEqual([
    { id: 'd1', corpo: { colunaDestino: 'ganho', expectedUpdatedAt: VERSAO } },
  ]);

  // Perdeu pelo teclado: a lista de motivos também se escolhe com setas e Enter.
  await page.getByRole('button', { name: 'Arrastar Bruno Lima' }).focus();
  await page.keyboard.press('Space');
  await expect(faixa(page, 'perdeu')).toBeVisible();

  // As áreas dos destinos são medidas logo depois de pegar o card: a seta repete até valer.
  await expect(async () => {
    await page.keyboard.press('ArrowDown');
    await expect(page.getByText('Sobre Ganhou.')).toBeAttached({ timeout: 500 });
  }).toPass();

  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Sobre Perdeu.')).toBeAttached();
  await page.keyboard.press('Space');

  const dialogo = page.getByRole('dialog', { name: 'Por que perdeu?' });

  await expect(dialogo).toBeVisible();
  // O foco entra na lista de motivos depois de o diálogo abrir; o Espaço só vale depois disso.
  await expect(dialogo.getByRole('radio', { name: 'Preço' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(dialogo.getByRole('radio', { name: 'Preço' })).toBeChecked();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(dialogo.getByRole('button', { name: 'Confirmar' })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(dialogo).toBeHidden();
  expect(pedidos.at(-1).corpo.campos).toEqual({ motivoPerda: 'preco' });
});

test('o menu "Mover para…" segue sendo a alternativa, inclusive para perdido', async ({ page }) => {
  const { pedidos } = mockApi(page);

  await page.goto('/crm/negocios?pipeline=p1');
  await page.getByRole('button', { name: 'Mover Ana Souza' }).click();
  await expect(page.getByRole('menuitem', { name: 'Ganho' })).toBeVisible();
  await page.getByRole('menuitem', { name: 'Perdido' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Por que perdeu?' });

  await dialogo.getByText('Preço').click();
  await dialogo.getByRole('button', { name: 'Confirmar' }).click();
  await expect(dialogo).toBeHidden();
  expect(pedidos.at(-1).corpo.campos).toEqual({ motivoPerda: 'preco' });
});

test('sem lista de motivos (campo desligado), soltar em Perdeu move direto', async ({ page }) => {
  const { pedidos } = mockApi(page, { campos: [], exigeMotivo: false });

  await page.goto('/crm/negocios?pipeline=p1');
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toBeVisible();
  await arrastarParaFaixa(page, 'Ana Souza', 'perdeu');

  await expect(page.getByText('Perdeu: "Ana Souza" foi para Perdido.')).toBeVisible();

  expect(pedidos).toEqual([
    { id: 'd1', corpo: { colunaDestino: 'perdido', expectedUpdatedAt: VERSAO } },
  ]);
});

test('motivo recusado por outra regra cai no formulário de campos obrigatórios', async ({
  page,
}) => {
  mockApi(page, { campos: [campoMotivo('view')], exigeMotivo: true });

  await page.goto('/crm/negocios?pipeline=p1');
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toBeVisible();
  await arrastarParaFaixa(page, 'Ana Souza', 'perdeu');

  // Papel que só vê o campo não escolhe motivo na lista: vale o fluxo de sempre.
  await expect(page.getByRole('dialog', { name: 'Por que perdeu?' })).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Falta preencher para mover' })).toBeVisible();
});

test('funil com várias etapas finais: a faixa usa a primeira ativa, o menu permite as demais', async ({
  page,
}) => {
  const { pedidos } = mockApi(page, { status: FUNIL_ANTIGO });

  await page.goto('/crm/negocios?pipeline=p1');
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toBeVisible();
  await expect(coluna(page, 'Ganho 2')).toHaveCount(0);

  await arrastarParaFaixa(page, 'Ana Souza', 'ganhou');
  await expect(page.getByText('Ganhou: "Ana Souza" foi para Ganho.')).toBeVisible();
  expect(pedidos.at(-1).corpo.colunaDestino).toBe('ganho');

  await page.getByRole('button', { name: 'Mover Bruno Lima' }).click();
  await expect(page.getByRole('menuitem', { name: 'Ganho 2' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Perdido 2' })).toBeVisible();
  // Etapa desativada não é destino.
  await expect(page.getByRole('menuitem', { name: /Ganho antigo/ })).toHaveCount(0);
  await page.getByRole('menuitem', { name: 'Ganho 2' }).click();
  await expect(coluna(page, 'Novo').getByText('Bruno Lima')).toHaveCount(0);
  expect(pedidos.at(-1).corpo.colunaDestino).toBe('ganho_2');
});

test('filtro "Ganhos / Perdidos": só as etapas finais, com os fechados; voltar traz o quadro', async ({
  page,
}) => {
  const { buscas } = mockApi(page, { status: FUNIL_ANTIGO });

  await page.goto('/crm/negocios?pipeline=p1');
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toBeVisible();

  // O quadro de sempre não manda a chave nova (retrocompatível).
  expect(buscas.every((busca) => !busca?.filtros?.categoriaDaEtapa)).toBe(true);

  const filtro = page.getByRole('button', { name: 'Ganhos / Perdidos' });

  await expect(filtro).toHaveAttribute('aria-pressed', 'false');
  await filtro.click();
  await expect(filtro).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/fechados=1/);

  await expect(coluna(page, 'Novo')).toHaveCount(0);
  await expect(coluna(page, 'Ganho').getByText('Carla Antiga')).toBeVisible();
  await expect(coluna(page, 'Perdido')).toBeVisible();
  await expect(coluna(page, 'Ganho antigo')).toBeVisible();
  // Sem "Adicionar" nas etapas finais.
  await expect(page.getByRole('button', { name: /Adicionar em/ })).toHaveCount(0);

  expect(buscas.some((busca) => busca?.filtros?.categoriaDaEtapa?.join() === 'ganho,perdido')).toBe(
    true,
  );

  await filtro.click();
  await expect(coluna(page, 'Novo').getByText('Ana Souza')).toBeVisible();
  await expect(coluna(page, 'Ganho')).toHaveCount(0);
});

test('operador sem permissão de mover: o card não arrasta e as faixas não aparecem', async ({
  page,
}) => {
  const { pedidos } = mockApi(page, { role: 'OPERADOR' });

  await page.goto('/crm/negocios?pipeline=p1');
  await expect(coluna(page, 'Novo').getByText('Bruno Lima')).toBeVisible();

  // Bruno não pode mover: sem alça e sem arraste.
  await expect(page.getByRole('button', { name: 'Arrastar Bruno Lima' })).toHaveCount(0);

  const origem = await page.getByRole('button', { name: 'Bruno Lima', exact: true }).boundingBox();

  await page.mouse.move(origem.x + 20, origem.y + 10);
  await page.mouse.down();
  await page.mouse.move(origem.x + 80, origem.y + 80, { steps: 6 });
  await expect(faixa(page, 'ganhou')).toBeHidden();
  await page.mouse.up();
  expect(pedidos).toEqual([]);
});
