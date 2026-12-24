/**
 * @file E2E do painel do negócio (S2-013): o clique no card do quadro (e na linha da lista) abre o
 * painel por cima, sem sair de Negócios, com o resumo da pessoa; edição rápida que atualiza o
 * card; link direto; Esc e o voltar do navegador fecham; a ficha completa continua a um clique; e
 * o OPERADOR sem os campos que o papel não vê. Mede os cliques da meta (ver o resumo = 1; editar
 * a pessoa e fechar <= 4). Back falso com estado, sem servidor real.
 */
import { expect, test } from '@playwright/test';

import { etapa, resposta, semAutomacao, usuario } from './helpers/funil';

const VERSAO = '2026-12-10T12:00:00.000Z';
const NOVA_VERSAO = '2026-12-10T12:05:00.000Z';

const funis = [
  {
    id: 'p1',
    nome: 'Vendas',
    tipo: 'sales',
    position: 0,
    padrao: true,
    ativo: true,
    visivelOperador: true,
    oportunidades: 1,
    automacao: semAutomacao,
    status: [
      etapa('a1', 'novo', 'Novo', 'aberto'),
      etapa('a2', 'proposta', 'Proposta', 'aberto'),
      etapa('a3', 'ganho', 'Ganho', 'ganho'),
    ],
  },
  {
    id: 'p2',
    nome: 'Pós-venda',
    tipo: 'service',
    position: 1,
    padrao: false,
    ativo: true,
    visivelOperador: true,
    oportunidades: 0,
    automacao: semAutomacao,
    status: [etapa('b1', 'aguardando', 'Aguardando início', 'aberto')],
  },
];

const campo = (chave, label, tipo, ordem) => ({
  chave,
  label,
  tipo,
  camada: 1,
  obrigatorio: false,
  ordem,
  coluna: chave,
  acesso: 'edit',
});

const camposDoDono = [
  campo('nome', 'Nome', 'texto', 1),
  campo('telefone', 'Telefone', 'telefone', 2),
  campo('email', 'E-mail', 'email', 3),
  { ...campo('status', 'Status', 'selecao', 4), coluna: 'status' },
  campo('valor', 'Valor', 'monetario', 5),
  campo('probabilidadeFechamento', 'Probabilidade', 'numero', 6),
];

// O OPERADOR do teste não vê Valor, Probabilidade nem Status.
const camposDoOperador = camposDoDono.slice(0, 3);

const leadDe = (extra = {}) => ({
  id: 'lead-o1',
  nome: 'Ana Souza',
  email: 'ana@exemplo.test',
  telefone: '11999990000',
  usuario_responsavel_id: 'u1',
  origem_codigo: 'site-botao',
  origem_detalhe: null,
  ultima_interacao_em: '2026-12-09T12:00:00.000Z',
  updated_at: VERSAO,
  created_at: '2026-12-01T12:00:00.000Z',
  ciclo_de_vida: 'oportunidade',
  oportunidades_abertas: 1,
  ...extra,
});

const evento = (id, tipo, criadoEm) => ({
  id,
  tipo,
  categorias: [],
  autor: { id: 'u1', nome: 'Dora Dona', papel: 'DONO' },
  criadoEm,
  detalhes: {},
  diff: [],
});

const oportunidadeDe = (role) => ({
  id: 'o1',
  leadId: 'lead-o1',
  pipelineId: 'p1',
  origemId: null,
  titulo: 'Contrato anual',
  responsavelId: 'u1',
  arquivadaEm: null,
  origemReabertaEm: null,
  criadaEm: '2026-12-01T12:00:00.000Z',
  atualizadaEm: VERSAO,
  pessoaNome: 'Ana Souza',
  funilNome: 'Vendas',
  ultimaInteracaoEm: '2026-12-09T12:00:00.000Z',
  ...(role === 'OPERADOR'
    ? {}
    : {
        status: 'novo',
        categoria: 'aberto',
        etapaNome: 'Novo',
        valor: 1500,
        probabilidadeEfetiva: 40,
        probabilidadeFechamento: null,
      }),
});

/**
 * @param {import('@playwright/test').Page} page
 * @param {{ role?: string, vinculado?: boolean }} [opcoes]
 */
async function mockApi(page, { role = 'DONO', vinculado = true } = {}) {
  const user = usuario(role);
  const estado = { lead: leadDe(), puts: [], painelLido: 0 };
  const campos = role === 'OPERADOR' ? camposDoOperador : camposDoDono;
  const card = {
    entidadeId: 'o1',
    leadId: 'lead-o1',
    titulo: 'Ana Souza',
    tituloOportunidade: 'Contrato anual',
    atualizadoEm: VERSAO,
    rotaFicha: '/crm/oportunidades/o1',
    podeMover: true,
    subtitulo: [],
    destaques: [],
    selos: [],
  };
  const negocio = {
    ...oportunidadeDe(role),
    status: 'novo',
    categoria: 'aberto',
    etapaNome: 'Novo',
    valor: 1500,
    probabilidadeEfetiva: 40,
  };

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api/, '');

    if (path === '/auth/session') {
      return route.fulfill(resposta({ accessToken: 'test-access-token', user }));
    }

    if (path === '/auth/preferencias') {
      return route.fulfill(resposta({ menu: { recolhido: false, gruposAbertos: [] } }));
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
      return route.fulfill(resposta(funis));
    }

    if (path.endsWith('/colunas')) {
      return route.fulfill(
        resposta(
          funis[0].status.map(({ key, label, category }) => ({
            ref: key,
            nome: label,
            categoria: category,
            ativa: true,
          })),
        ),
      );
    }

    if (path.endsWith('/cards/busca')) {
      const corpo = req.postDataJSON();
      const nome = estado.lead.nome;

      return route.fulfill(
        resposta({
          proximoCursor: null,
          itens: corpo.colunaRef === 'novo' ? [{ ...card, titulo: nome }] : [],
        }),
      );
    }

    if (path.endsWith('/resumo')) {
      return route.fulfill(resposta({ total: 1, soma: null }));
    }

    if (path === '/crm/oportunidades') {
      return route.fulfill(
        resposta({
          itens: [{ ...negocio, pessoaNome: estado.lead.nome, excluidaEm: null }],
          total: 1,
          pagina: 1,
          tamanho: 25,
        }),
      );
    }

    if (path === '/crm/oportunidades/o1') {
      estado.painelLido += 1;

      return route.fulfill(
        resposta({
          oportunidade: { ...oportunidadeDe(role), pessoaNome: estado.lead.nome },
          pessoa: estado.lead,
          proximaTarefa: {
            id: 'a1',
            tipo: 'ligacao',
            titulo: 'Ligar para fechar',
            agendadaPara: '2026-12-12T13:00:00.000Z',
            autor: null,
          },
          historico: {
            vinculado,
            itens: [evento('e1', 'oportunidade_criada', '2026-12-01T12:00:00.000Z')],
          },
        }),
      );
    }

    if (path === '/crm/leads/lead-o1' && req.method() === 'PUT') {
      const corpo = req.postDataJSON();

      estado.puts.push(corpo);
      estado.lead = { ...estado.lead, ...corpo, updated_at: NOVA_VERSAO };

      return route.fulfill(resposta(estado.lead));
    }

    if (path === '/crm/leads/lead-o1') {
      return route.fulfill(resposta(estado.lead));
    }

    if (path.startsWith('/notificacoes')) {
      return route.fulfill(resposta({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 }));
    }

    return route.fulfill(resposta([]));
  });

  return estado;
}

const painel = (page) => page.getByRole('dialog', { name: 'Contrato anual' });
const cardDoQuadro = (page) => page.getByRole('button', { name: 'Ana Souza', exact: true });

test('um clique no card mostra o resumo da pessoa, sem sair do quadro', async ({ page }) => {
  await mockApi(page);
  await page.goto('/crm/negocios?pipeline=p1');

  let cliques = 0;

  cliques += 1;
  await cardDoQuadro(page).click();

  await expect(page).toHaveURL(/\/crm\/negocios\/oportunidades\/o1\?pipeline=p1$/);

  const dialogo = painel(page);

  await expect(dialogo).toBeVisible();
  await expect(dialogo.getByText('Vendas', { exact: true })).toBeVisible();
  await expect(dialogo.getByText('R$ 1.500,00')).toBeVisible();
  await expect(dialogo.getByText('40%')).toBeVisible();

  await expect(
    dialogo.getByText('11999990000').or(dialogo.getByText('(11) 99999-0000')),
  ).toBeVisible();

  await expect(dialogo.getByText('ana@exemplo.test')).toBeVisible();
  await expect(dialogo.getByText('Dora Dona').first()).toBeVisible();
  await expect(dialogo.getByText('Ligar para fechar')).toBeVisible();
  await expect(dialogo.getByText('Negócio criado')).toBeVisible();
  await expect(dialogo.getByText('Deste negócio')).toBeVisible();
  // O quadro continua atrás: não saiu de Negócios.
  await expect(page.getByRole('region', { name: 'Novo', includeHidden: true })).toBeAttached();
  // Só Funil e Etapa na tela.
  await expect(dialogo.getByText(/pipeline|status/i)).toHaveCount(0);

  expect(cliques).toBe(1);
});

test('editar a pessoa e fechar em 4 cliques atualiza o card do quadro', async ({ page }) => {
  const estado = await mockApi(page);

  await page.goto('/crm/negocios?pipeline=p1');

  let cliques = 0;
  const clicar = async (alvo) => {
    cliques += 1;
    await alvo.click();
  };

  await clicar(cardDoQuadro(page));

  const dialogo = painel(page);

  await clicar(dialogo.getByRole('button', { name: 'Editar lead' }));
  await dialogo.getByLabel('Nome').fill('Ana Souza Lima');
  await clicar(dialogo.getByRole('button', { name: 'Salvar alterações' }));

  await expect(dialogo.getByText('Dados do lead salvos.')).toBeVisible();
  expect(estado.puts).toEqual([{ nome: 'Ana Souza Lima', expectedUpdatedAt: VERSAO }]);

  await clicar(dialogo.getByRole('button', { name: 'Fechar', exact: true }));
  await expect(dialogo).toBeHidden();
  await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=p1$/);
  await expect(page.getByRole('button', { name: 'Ana Souza Lima', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ana Souza Lima', exact: true })).toBeFocused();

  expect(cliques).toBeLessThanOrEqual(4);
});

test('a linha da lista abre o mesmo painel e o foco volta à linha', async ({ page }) => {
  await mockApi(page);
  await page.goto('/crm/negocios?visao=lista&pipeline=p1');

  await page.getByRole('link', { name: 'Abrir Contrato anual' }).click();
  await expect(page).toHaveURL(/\/crm\/negocios\/oportunidades\/o1\?visao=lista&pipeline=p1$/);
  await expect(painel(page)).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/crm\/negocios\?visao=lista&pipeline=p1$/);
  await expect(painel(page)).toBeHidden();
  await expect(page.getByRole('link', { name: 'Abrir Contrato anual' })).toBeFocused();
});

test('link direto abre o painel sobre o quadro; Esc leva a Negócios', async ({ page }) => {
  await mockApi(page);
  await page.goto('/crm/negocios/oportunidades/o1?pipeline=p1');

  await expect(painel(page)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Novo', includeHidden: true })).toBeAttached();

  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=p1$/);
  await expect(painel(page)).toBeHidden();
});

test('a rota profunda do back (/crm/oportunidades/:id) abre o painel dentro de Negócios', async ({
  page,
}) => {
  await mockApi(page);
  await page.goto('/crm/oportunidades/o1?pipeline=p1');

  await expect(page).toHaveURL(/\/crm\/negocios\/oportunidades\/o1\?pipeline=p1$/);
  await expect(painel(page)).toBeVisible();
});

test('o voltar do navegador fecha o painel e devolve o quadro', async ({ page }) => {
  await mockApi(page);
  await page.goto('/crm/negocios?pipeline=p1');

  await cardDoQuadro(page).click();
  await expect(painel(page)).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=p1$/);
  await expect(painel(page)).toBeHidden();
  await expect(page.getByRole('region', { name: 'Novo' })).toBeVisible();
});

test('"Abrir ficha completa" leva à ficha da pessoa por cima de Negócios', async ({ page }) => {
  await mockApi(page);
  await page.goto('/crm/negocios?pipeline=p1');

  await cardDoQuadro(page).click();
  await painel(page).getByRole('button', { name: 'Mais ações do negócio' }).click();
  await page.getByRole('menuitem', { name: 'Abrir ficha completa' }).click();

  await expect(page).toHaveURL(/\/crm\/negocios\/leads\/lead-o1\?pipeline=p1$/);
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog').getByText('Ana Souza').first()).toBeVisible();
});

test('"Mover para…" e "Mover para outro funil…" estão no painel', async ({ page }) => {
  await mockApi(page);
  await page.goto('/crm/negocios?pipeline=p1');

  await cardDoQuadro(page).click();
  await painel(page).getByRole('button', { name: 'Mover para…' }).click();

  await expect(page.getByRole('menuitem', { name: 'Proposta' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Novo' })).toHaveCount(0);

  await page.getByRole('menuitem', { name: 'Mover para outro funil…' }).click();
  await expect(page.getByRole('dialog', { name: 'Mover para outro funil' })).toBeVisible();
});

test('sem vínculo, o histórico é o da pessoa e a legenda diz isso', async ({ page }) => {
  await mockApi(page, { vinculado: false });
  await page.goto('/crm/negocios/oportunidades/o1?pipeline=p1');

  await expect(painel(page).getByText('Do lead')).toBeVisible();
});

test('o OPERADOR não vê valor, probabilidade nem etapa que o papel não vê', async ({ page }) => {
  await mockApi(page, { role: 'OPERADOR' });
  await page.goto('/crm/negocios/oportunidades/o1?pipeline=p1');

  const dialogo = painel(page);

  await expect(dialogo.getByText('Ana Souza').first()).toBeVisible();
  await expect(dialogo.getByText('Vendas', { exact: true }).first()).toBeVisible();
  await expect(dialogo.getByText('Valor', { exact: true })).toHaveCount(0);
  await expect(dialogo.getByText('Probabilidade', { exact: true })).toHaveCount(0);
  await expect(dialogo.getByText('Etapa', { exact: true })).toHaveCount(0);
  await expect(dialogo.getByText(/R\$/)).toHaveCount(0);
  await expect(dialogo.getByRole('button', { name: 'Mover para…' })).toHaveCount(0);
});
