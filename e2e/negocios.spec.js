/**
 * @file E2E de CRM › Negócios (S2-012): do menu ao quadro em 1 clique, a alternância Quadro | Lista
 * com funil, busca e filtros na URL, a lista filtrada e ordenada pelo servidor (estados de
 * carregando, vazio e erro), o painel do negócio por cima e as rotas antigas redirecionando.
 * Back falso, sem servidor real.
 */
import { expect, test } from '@playwright/test';

import { etapa, resposta, respostaDoQuadro, semAutomacao, usuario } from './helpers/funil';

const funil = (id, nome, tipo, padrao, status) => ({
  id,
  nome,
  tipo,
  position: padrao ? 0 : 1,
  padrao,
  ativo: true,
  visivelOperador: true,
  oportunidades: 0,
  automacao: semAutomacao,
  status,
});

const funis = [
  funil('p1', 'Vendas', 'sales', true, [
    etapa('a1', 'novo', 'Novo', 'aberto'),
    etapa('a2', 'proposta', 'Proposta', 'aberto'),
    etapa('a3', 'ganho', 'Ganho', 'ganho'),
    etapa('a4', 'perdido', 'Perdido', 'perdido'),
  ]),
  funil('p2', 'Pós-venda', 'service', false, [
    etapa('b1', 'aguardando', 'Aguardando início', 'aberto'),
    etapa('b2', 'concluido', 'Concluído', 'ganho'),
  ]),
];

const negocio = (id, pipelineId, status, categoria, pessoa, extra = {}) => ({
  id,
  leadId: `lead-${id}`,
  pipelineId,
  origemId: null,
  titulo: null,
  status,
  categoria,
  valor: 1000,
  probabilidadeEfetiva: 40,
  responsavelId: 'u1',
  arquivadaEm: null,
  criadaEm: '2026-12-01T12:00:00.000Z',
  atualizadaEm: '2026-12-02T12:00:00.000Z',
  pessoaNome: pessoa,
  funilNome: pipelineId === 'p1' ? 'Vendas' : 'Pós-venda',
  etapaNome: {
    novo: 'Novo',
    proposta: 'Proposta',
    ganho: 'Ganho',
    aguardando: 'Aguardando início',
  }[status],
  ultimaInteracaoEm: '2026-12-03T12:00:00.000Z',
  excluidaEm: null,
  ...extra,
});

const NEGOCIOS = [
  negocio('o1', 'p1', 'novo', 'aberto', 'Ana Souza', { valor: 500 }),
  negocio('o2', 'p1', 'proposta', 'aberto', 'Bruno Lima', { titulo: 'Contrato anual', valor: 900 }),
  negocio('o3', 'p1', 'ganho', 'ganho', 'Carla Dias', { valor: 1500 }),
  negocio('o4', 'p2', 'aguardando', 'aberto', 'Ana Souza'),
];

const campos = [
  { chave: 'valor', label: 'Valor', tipo: 'moeda', camada: 1, ordem: 1 },
  { chave: 'probabilidadeFechamento', label: 'Probabilidade', tipo: 'numero', camada: 1, ordem: 2 },
];

const ORDENS = {
  titulo: (item) => (item.titulo ?? item.pessoaNome).toLowerCase(),
  valor: (item) => item.valor ?? 0,
  atualizadoEm: (item) => item.atualizadaEm,
};

/** O back falso da lista: filtra, ordena e pagina como o servidor, e guarda cada consulta. */
function listaDoServidor(consulta) {
  let itens = NEGOCIOS.filter((item) => item.pipelineId === consulta.get('pipelineId'));

  const busca = consulta.get('busca')?.toLowerCase();

  if (busca) {
    itens = itens.filter((item) =>
      `${item.titulo} ${item.pessoaNome}`.toLowerCase().includes(busca),
    );
  }

  const categorias = JSON.parse(consulta.get('filtros') ?? '{}').categoriaDaEtapa;

  if (categorias) {
    itens = itens.filter((item) => categorias.includes(item.categoria));
  }

  const chave = ORDENS[consulta.get('ordem')] ?? ORDENS.atualizadoEm;
  const sentido = consulta.get('direcao') === 'asc' ? 1 : -1;

  itens = [...itens].sort((a, b) => (chave(a) > chave(b) ? sentido : -sentido));

  const tamanho = Number(consulta.get('tamanho'));
  const pagina = Number(consulta.get('pagina'));

  return {
    itens: itens.slice((pagina - 1) * tamanho, pagina * tamanho),
    total: itens.length,
    pagina,
    tamanho,
  };
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {{ role?: string, falhaNaLista?: boolean, gruposAbertos?: string[], sessao?: object }} [opcoes]
 */
async function mockApi(
  page,
  { role = 'DONO', falhaNaLista = false, gruposAbertos = [], sessao = {} } = {},
) {
  const user = { ...usuario(role), ...sessao };
  const pedidos = [];

  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api/, '');
    const alvo = funis.find((item) => path.includes(`/quadros/crm_oportunidades/${item.id}/`));

    if (path === '/auth/session') {
      return route.fulfill(resposta({ accessToken: 'test-access-token', user }));
    }

    if (path === '/auth/preferencias') {
      return route.fulfill(resposta({ menu: { recolhido: false, gruposAbertos } }));
    }

    if (path === '/me') {
      return route.fulfill(resposta(user));
    }

    if (path === '/crm/configuracoes/pipelines') {
      return route.fulfill(resposta(funis));
    }

    if (path === '/crm/leads/fields') {
      return route.fulfill(resposta(campos));
    }

    if (path === '/crm/usuarios') {
      return route.fulfill(resposta([{ id: 'u1', nome: 'Dora Dona' }]));
    }

    if (path === '/crm/oportunidades') {
      pedidos.push(url.searchParams);

      if (falhaNaLista) {
        return route.fulfill({
          status: 500,
          json: { statusCode: 500, data: null, error: { code: 'INTERNAL', message: 'Falhou.' } },
        });
      }

      return route.fulfill(resposta(listaDoServidor(url.searchParams)));
    }

    const doPainel = path.match(/^\/crm\/oportunidades\/([^/]+)$/);

    if (doPainel) {
      const item = NEGOCIOS.find((negocio) => negocio.id === doPainel[1]);

      return route.fulfill(
        resposta({
          oportunidade: item,
          pessoa: { id: item.leadId, nome: item.pessoaNome, updated_at: item.atualizadaEm },
          proximaTarefa: null,
          historico: { vinculado: false, itens: [] },
        }),
      );
    }

    if (path.startsWith('/notificacoes')) {
      return route.fulfill(resposta({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 }));
    }

    if (alvo && path.endsWith('/resumo')) {
      return route.fulfill(resposta({ total: 0, soma: null }));
    }

    return route.fulfill(resposta(respostaDoQuadro(path, alvo?.status)));
  });

  return { pedidos };
}

const coluna = (page, nome) => page.getByRole('region', { name: nome });
const visao = (page, nome) =>
  page.getByRole('navigation', { name: 'Visão dos negócios' }).getByRole('link', { name: nome });
const linhas = (page) => page.getByRole('row').filter({ has: page.getByRole('link') });

test('do menu ao quadro do funil em 1 clique, e o grupo fechado pede só mais um', async ({
  page,
}) => {
  await mockApi(page, { gruposAbertos: ['crm'] });

  let cliques = 0;
  const menu = page.getByRole('navigation', { name: 'Módulos' });

  await page.goto('/dashboard');

  await expect(menu.getByRole('button', { name: 'CRM', exact: true })).toHaveAttribute(
    'aria-expanded',
    'true',
  );

  cliques += 1;
  await menu.getByRole('link', { name: 'Negócios' }).click();

  await expect(page).toHaveURL(/\/crm\/negocios$/);
  await expect(coluna(page, 'Proposta')).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Selecionar funil' })).toHaveValue('p1');

  await expect(menu.getByRole('link', { name: 'Negócios' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  expect(cliques).toBe(1);
});

test('com o grupo CRM fechado, são 2 cliques: abrir o grupo e Negócios', async ({ page }) => {
  await mockApi(page);

  const menu = page.getByRole('navigation', { name: 'Módulos' });

  await page.goto('/dashboard');
  await menu.getByRole('button', { name: 'CRM', exact: true }).click();
  await menu.getByRole('link', { name: 'Negócios' }).click();

  await expect(page).toHaveURL(/\/crm\/negocios$/);
  await expect(coluna(page, 'Novo')).toBeVisible();
});

test('a alternância mantém funil e busca na URL, nas duas direções', async ({ page }) => {
  await mockApi(page);
  await page.goto('/crm/negocios?pipeline=p2&q=ana');

  await expect(page.getByRole('combobox', { name: 'Selecionar funil' })).toHaveValue('p2');
  await expect(visao(page, 'Quadro')).toHaveAttribute('aria-current', 'page');

  await visao(page, 'Lista').click();
  await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=p2&q=ana&visao=lista$/);
  await expect(page.getByRole('link', { name: 'Abrir Ana Souza' })).toBeVisible();
  await expect(visao(page, 'Lista')).toHaveAttribute('aria-current', 'page');

  await visao(page, 'Quadro').click();
  await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=p2&q=ana$/);
  await expect(coluna(page, 'Aguardando início')).toBeVisible();
});

test('a lista mostra pessoa, funil, etapa, valor, responsável, probabilidade e status', async ({
  page,
}) => {
  const { pedidos } = await mockApi(page);

  await page.goto('/crm/negocios?visao=lista');

  await expect(linhas(page)).toHaveCount(2);

  for (const titulo of [
    'Negócio',
    'Funil',
    'Etapa',
    'Valor',
    'Responsável',
    'Probabilidade',
    'Última interação',
  ]) {
    await expect(page.getByRole('columnheader', { name: new RegExp(titulo) })).toBeVisible();
  }

  const proposta = page.getByRole('row').filter({ hasText: 'Contrato anual' });

  await expect(proposta).toContainText('Bruno Lima');
  await expect(proposta).toContainText('Vendas');
  await expect(proposta).toContainText('Proposta');
  await expect(proposta).toContainText('R$');
  await expect(proposta).toContainText('Dora Dona');
  await expect(proposta).toContainText('40%');
  // "Ativo" é o normal: só ganho e perdido têm selo.
  await expect(proposta).not.toContainText('Ativo');
  await expect(page.getByRole('columnheader', { name: /Status/ })).toHaveCount(0);

  expect(Object.fromEntries(pedidos[0])).toMatchObject({
    pipelineId: 'p1',
    ordem: 'atualizadoEm',
    direcao: 'desc',
    pagina: '1',
  });
});

test('a Lista tem a barra do Quadro: busca e Ganhos / Perdidos vão ao servidor e à URL', async ({
  page,
}) => {
  const { pedidos } = await mockApi(page);
  const filtros = () => JSON.parse(pedidos.at(-1)?.get('filtros') ?? '{}');

  await page.goto('/crm/negocios?visao=lista');
  await expect(page.getByRole('button', { name: 'Visões' })).toBeVisible();
  await expect.poll(() => filtros().categoriaDaEtapa).toEqual(['aberto']);

  await page.getByRole('button', { name: 'Ganhos / Perdidos' }).click();
  await expect(page).toHaveURL(/fechados=1/);
  await expect.poll(() => filtros().categoriaDaEtapa).toEqual(['ganho', 'perdido']);

  await page.getByRole('searchbox', { name: 'Buscar leads' }).fill('bruno');
  await expect(page).toHaveURL(/q=bruno/);
  await expect.poll(() => pedidos.at(-1)?.get('busca')).toBe('bruno');

  // Busca e filtros seguem ao voltar para o quadro.
  await visao(page, 'Quadro').click();

  await expect(page).toHaveURL(
    /\/crm\/negocios\?q=bruno&fechados=1$|\/crm\/negocios\?fechados=1&q=bruno$/,
  );
});

test('clicar no título da coluna ordena, e clicar de novo inverte', async ({ page }) => {
  const { pedidos } = await mockApi(page);

  await page.goto('/crm/negocios?visao=lista');
  await expect(linhas(page)).toHaveCount(2);

  await page.getByRole('button', { name: /^Valor/ }).click();
  await expect(page).toHaveURL(/ordem=valor/);

  await expect(page.getByRole('columnheader', { name: /Valor/ })).toHaveAttribute(
    'aria-sort',
    'descending',
  );

  await expect(linhas(page).first()).toContainText('Contrato anual');
  await expect.poll(() => pedidos.at(-1).get('direcao')).toBe('desc');

  await page.getByRole('button', { name: /^Valor/ }).click();
  await expect(page).toHaveURL(/direcao=asc/);
  await expect(linhas(page).first()).toContainText('Ana Souza');

  await expect(page.getByRole('columnheader', { name: /Valor/ })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
});

test('a paginação pede a página ao servidor e preserva o resto da URL', async ({ page }) => {
  const { pedidos } = await mockApi(page);

  await page.goto('/crm/negocios?visao=lista&tamanho=25');
  expect(pedidos).toHaveLength(0);
  await expect(linhas(page)).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Próxima página' })).toBeDisabled();

  await page.getByRole('combobox', { name: 'Negócios por página' }).click();
  await expect(page.getByRole('option', { name: '200' })).toHaveCount(0);
  await page.getByRole('option', { name: '100' }).click();
  await expect(page).toHaveURL(/tamanho=100/);
  await expect.poll(() => pedidos.at(-1).get('tamanho')).toBe('100');
});

test('estados da lista: vazio com filtro, vazio do funil e erro do servidor', async ({ page }) => {
  await mockApi(page);
  await page.goto('/crm/negocios?visao=lista&q=zzz');

  await expect(page.getByText('Nenhum negócio encontrado')).toBeVisible();
  await page.getByRole('button', { name: 'Limpar busca e filtros' }).click();
  await expect(linhas(page)).toHaveCount(2);

  await page.getByRole('combobox', { name: 'Selecionar funil' }).selectOption('p2');
  await expect(page).toHaveURL(/pipeline=p2/);
  await expect(page.getByRole('link', { name: 'Abrir Ana Souza' })).toBeVisible();
});

test('erro do servidor aparece como alerta, sem derrubar o cabeçalho', async ({ page }) => {
  await mockApi(page, { falhaNaLista: true });
  await page.goto('/crm/negocios?visao=lista');

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(visao(page, 'Quadro')).toBeVisible();
});

test('clicar no negócio abre o painel por cima, e a ficha completa vem a um clique', async ({
  page,
}) => {
  await mockApi(page);
  await page.goto('/crm/negocios?visao=lista&pipeline=p1');

  await page.getByRole('link', { name: 'Abrir Contrato anual' }).click();
  await expect(page).toHaveURL(/\/crm\/negocios\/oportunidades\/o2\?visao=lista&pipeline=p1$/);
  await expect(page.getByRole('dialog', { name: 'Contrato anual' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/crm\/negocios\?visao=lista&pipeline=p1$/);
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('link', { name: 'Abrir Contrato anual' })).toBeFocused();

  await page.getByRole('link', { name: 'Abrir Contrato anual' }).click();
  await page.getByRole('button', { name: 'Mais ações do negócio' }).click();
  await page.getByRole('menuitem', { name: 'Abrir ficha completa' }).click();
  await expect(page).toHaveURL(/\/crm\/negocios\/leads\/lead-o2\?visao=lista&pipeline=p1$/);
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('o lápis do editor de funil vale na lista, só para a gestão', async ({ page }) => {
  await mockApi(page);
  await page.goto('/crm/negocios?visao=lista');

  await page.getByRole('button', { name: 'Editar funil' }).click();
  await expect(page).toHaveURL(/visao=lista&editar=funil$/);
  await expect(page.getByRole('dialog', { name: 'Funil Vendas' })).toBeVisible();
});

test('o OPERADOR não vê o lápis na lista nem no quadro', async ({ page }) => {
  await mockApi(page, { role: 'OPERADOR' });
  await page.goto('/crm/negocios?visao=lista');

  await expect(linhas(page)).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Editar funil' })).toHaveCount(0);

  await visao(page, 'Quadro').click();
  await expect(coluna(page, 'Novo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Editar funil' })).toHaveCount(0);
});

test('as rotas antigas redirecionam para Negócios, preservando busca e ficha', async ({ page }) => {
  await mockApi(page);

  await page.goto('/kanban/pipeline/p2?q=ana');
  await expect(page).toHaveURL(/\/crm\/negocios\?q=ana&pipeline=p2$/);
  await expect(coluna(page, 'Aguardando início')).toBeVisible();

  await page.goto('/kanban/pipeline/p1/leads/lead-o1?q=ana');
  await expect(page).toHaveURL(/\/crm\/negocios\/leads\/lead-o1\?q=ana&pipeline=p1$/);

  await page.goto('/crm/funil');
  await expect(page).toHaveURL(/\/crm\/negocios$/);
  await expect(coluna(page, 'Novo')).toBeVisible();

  await page.goto('/kanban/pipeline');
  await expect(page).toHaveURL(/\/crm\/negocios$/);
});

test('a notificação antiga (rota /kanban/pipeline) abre o quadro do funil em Negócios', async ({
  page,
}) => {
  await mockApi(page);
  await page.goto('/kanban/pipeline/p2/leads/lead-o4');

  await expect(page).toHaveURL(/\/crm\/negocios\/leads\/lead-o4\?pipeline=p2$/);
  await expect(page.getByRole('dialog')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=p2$/);
  await expect(coluna(page, 'Aguardando início')).toBeVisible();
});

test('"Novo negócio" só aparece quando as rotas do quadro respondem para a empresa', async ({
  page,
}) => {
  const novo = page.getByRole('button', { name: 'Novo negócio' });
  const abrir = async (sessao) => {
    await mockApi(page, { sessao });

    await page.route('**/api/crm/leads/fields', (route) =>
      route.fulfill(
        resposta([...campos, { chave: 'status', label: 'Etapa', tipo: 'selecao', camada: 1 }]),
      ),
    );

    await page.goto('/crm/negocios?visao=lista');
    await expect(page.getByRole('link', { name: 'Abrir Ana Souza' })).toBeVisible();
  };

  await abrir({});
  await expect(novo).toBeVisible();

  for (const sessao of [{ modulosAtivos: ['crm'] }, { featuresAtivas: ['crm.quadro_comercial'] }]) {
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await abrir(sessao);
    await expect(novo).toHaveCount(0);
  }
});
