/**
 * @file Simplificação das telas de Início, CRM e Quadros: uma tela de quadros, cadastro de lead
 * enxuto, negócio sem dados completado em vez de duplicado, barra única do Assistente e listas em
 * cartões no celular.
 */
import { expect, test } from '@playwright/test';

import { etapa, semAutomacao } from './helpers/funil.js';

const campo = (chave, label, tipo, extra = {}) => ({
  id: `f-${chave}`,
  chave,
  coluna: chave,
  label,
  tipo,
  camada: 1,
  ativo: true,
  obrigatorio: false,
  visibilidade: { create_form: true, detail: true, table: true, filter: true },
  ...extra,
});
const CAMPOS = [
  campo('nome', 'Nome', 'texto', { obrigatorio: true }),
  campo('email', 'E-mail', 'email'),
  campo('telefone', 'Telefone', 'telefone'),
  campo('status', 'Etapa', 'selecao'),
  campo('ultimaInteracaoEm', 'Última interação', 'data', { coluna: 'ultima_interacao_em' }),
  campo('valor', 'Valor', 'monetario'),
  campo('motivoPerda', 'Motivo da perda', 'selecao', { camada: 2, coluna: 'motivo_perda' }),
];
const LEAD = {
  id: 'l1',
  nome: 'Ana Souza',
  telefone: '11999990000',
  email: 'ana@exemplo.test',
  status: 'novo',
  valor: null,
  usuario_responsavel_id: null,
  updated_at: '2026-12-01T12:00:00.000Z',
};
const FUNIL = {
  id: 'p1',
  nome: 'Vendas',
  tipo: 'sales',
  padrao: true,
  ativo: true,
  visivelOperador: true,
  oportunidades: 1,
  automacao: semAutomacao,
  status: [etapa('s1', 'novo', 'Novo', 'aberto'), etapa('s2', 'ganho', 'Ganho', 'ganho')],
};
const NEGOCIO_VAZIO = {
  id: 'o1',
  leadId: 'l1',
  pipelineId: 'p1',
  origemId: null,
  titulo: null,
  status: 'novo',
  categoria: 'aberto',
  valor: null,
  probabilidadeFechamento: null,
  probabilidadeEfetiva: 10,
  dataPrevistaFechamento: null,
  responsavelId: null,
  arquivadaEm: null,
  atualizadaEm: '2026-12-01T12:00:00.000Z',
};
const QUADRO = { id: 'b1', nome: 'Operação', boardType: 'trabalho', canEdit: true };

async function mockApi(page, { role = 'DONO', features = [], modulos = [] } = {}) {
  const chamadas = [];
  let quadros = [{ ...QUADRO, totalParticipantes: 2 }];
  const user = {
    id: 'u1',
    nome: 'Dora Dona',
    email: 'dora@example.test',
    role,
    tenantId: 't1',
    modulosAtivos: ['crm', 'kanban_universal', ...modulos],
    featuresAtivas: features,
  };

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname.replace(/^\/api/, '');
    const metodo = req.method();
    let data = [];

    if (!['GET', 'HEAD'].includes(metodo) && !path.endsWith('/search')) {
      chamadas.push({ metodo, path, corpo: req.postDataJSON?.() ?? null });
    }

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/crm/leads/fields') {
      data = CAMPOS;
    } else if (path === '/crm/leads/search') {
      data = { itens: [LEAD], total: 1, pagina: 1, tamanho: 25 };
    } else if (path === '/crm/leads/l1') {
      data = LEAD;
    } else if (path === '/crm/leads/l1/oportunidades') {
      data = [NEGOCIO_VAZIO];
    } else if (path === '/crm/configuracoes/pipelines') {
      data = [FUNIL];
    } else if (path === '/crm/configuracoes/pipelines/modelos') {
      data = { modelos: [], limite: 5, usados: 1 };
    } else if (path === '/crm/catalogo') {
      data = { itens: [], truncado: false };
    } else if (path.startsWith('/notificacoes')) {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/crm/oportunidades/o1' && metodo === 'PUT') {
      data = { ...NEGOCIO_VAZIO, ...req.postDataJSON() };
    } else if (path === '/kanban/boards/b1' && metodo === 'DELETE') {
      quadros = [];
    } else if (path === '/kanban/boards') {
      data = quadros;
    } else if (path === '/kanban/boards/b1/membros' || path === '/kanban/membros') {
      data = [{ id: 'u1', nome: 'Dora Dona', ativo: true, permissao: 'editor' }];
    }

    await route.fulfill({ json: { statusCode: 200, data } });
  });

  return chamadas;
}

test('Quadros é uma tela só: configurar e excluir ficam no menu do cartão', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/kanban/quadros');
  await expect(page).toHaveURL(/\/kanban$/);

  const menu = page.getByRole('button', { name: 'Ações do quadro Operação' });

  await menu.click();
  await page.getByRole('menuitem', { name: 'Configurar quadro' }).click();
  await page.getByLabel('Nome do quadro', { exact: true }).fill('Operação do estúdio');
  await page.getByRole('button', { name: 'Salvar quadro' }).click();
  await expect(page.getByText('Quadro salvo.')).toBeVisible();

  await menu.click();
  await page.getByRole('menuitem', { name: 'Excluir quadro' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir quadro' }).click();
  await expect(page.getByText('Nenhum quadro disponível')).toBeVisible();

  expect(chamadas.map(({ metodo, path }) => `${metodo} ${path}`)).toEqual([
    'PATCH /kanban/boards/b1',
    'DELETE /kanban/boards/b1',
  ]);
});

test('OPERADOR não vê importar no início nem menu nos quadros', async ({ page }) => {
  await mockApi(page, { role: 'OPERADOR' });

  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: 'Novo lead' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Importar leads' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Gerenciar quadros' })).toHaveCount(0);

  await page.goto('/kanban');
  await expect(page.getByRole('heading', { name: 'Operação' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Ações do quadro/ })).toHaveCount(0);
});

test('Novo lead pergunta só o contato; os dados de venda ficam no negócio', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/crm/leads/novo');

  const ficha = page.getByRole('dialog', { name: 'Novo lead' });

  await expect(ficha.getByLabel('Telefone')).toBeVisible();

  for (const rotulo of ['Etapa', 'Valor', 'Motivo da perda', 'Última interação']) {
    await expect(ficha.getByText(rotulo, { exact: true })).toHaveCount(0);
  }

  await ficha.getByLabel('Nome').fill('Bia');
  await ficha.getByLabel('Telefone').fill('11999990000');
  await ficha.getByRole('button', { name: 'Criar lead' }).click();
  await expect.poll(() => chamadas.some(({ path }) => path === '/crm/leads')).toBe(true);
});

test('o negócio que nasce vazio com o lead é preenchido, sem criar um segundo', async ({
  page,
}) => {
  const chamadas = await mockApi(page);

  await page.goto('/crm/leads/l1');
  await page.getByRole('tab', { name: 'Negócios' }).click();
  await page.getByRole('button', { name: 'Preencher negócio' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Editar negócio' });

  await dialogo.getByLabel('Título').fill('Pacote de coloração');
  await dialogo.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByText('Negócio salvo.')).toBeVisible();

  expect(chamadas).toHaveLength(1);
  expect(chamadas[0]).toMatchObject({ metodo: 'PUT', path: '/crm/oportunidades/o1' });
});

test('o menu "⋯" de Leads tem importar, exportar e o funil; exportar sem filtro diz isso', async ({
  page,
}) => {
  await mockApi(page);
  await page.goto('/crm');

  await page.getByRole('button', { name: 'Mais ações de leads' }).click();
  await expect(page.getByRole('menuitem', { name: 'Importar' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Ver funil' })).toBeVisible();
  await page.getByRole('menuitem', { name: 'Exportar' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Exportar leads' });

  await expect(dialogo.getByText('(nenhum aplicado)')).toBeVisible();
  await expect(dialogo.getByRole('switch')).toBeDisabled();
});

test('o catálogo do CRM leva direto ao do atendimento para quem pode abri-lo', async ({ page }) => {
  const url = '/crm/configuracoes/catalogo';

  await mockApi(page, {
    features: ['crm.catalogo', 'atendimento.ia'],
    modulos: ['atendimento'],
  });

  await page.goto(url);

  await expect(page).toHaveURL(/\/atendimento\/configuracoes\/catalogo$/);

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await mockApi(page, { features: ['crm.catalogo'] });
  await page.goto(url);
  await expect(page.getByText(/Produtos e serviços que a empresa vende/)).toBeVisible();
  await expect(page).toHaveURL(/\/crm\/configuracoes\/catalogo$/);
});

test.describe('no celular', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('leads viram cartões e as abas da ficha ficam numa linha só, roláveis', async ({ page }) => {
    await mockApi(page, { features: ['crm.atividades', 'crm.formularios'] });
    await page.goto('/crm');

    const cartao = page.getByRole('list', { name: 'Leads' }).getByRole('listitem');

    await expect(cartao).toContainText('(11) 99999-0000');
    await expect(page.getByRole('table')).toHaveCount(0);

    await cartao.getByRole('link', { name: 'Abrir Ana Souza' }).click();

    const abas = page.getByRole('dialog').getByRole('tab');

    await expect(abas).toHaveText(['Dados', 'Negócios', 'Atividades', 'Histórico', 'Formulários']);

    const topos = await abas.evaluateAll((nos) =>
      nos.map((no) => Math.round(no.getBoundingClientRect().top)),
    );

    expect(new Set(topos).size).toBe(1);
    await abas.last().scrollIntoViewIfNeeded();
    await expect(abas.last()).toBeInViewport({ ratio: 1 });
  });
});

test('no tablet, a edição em massa seleciona a página acima dos cartões', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1100 });
  await mockApi(page, { features: ['crm.massa'] });
  await page.goto('/crm');

  const lead = page.getByRole('checkbox', { name: 'Selecionar Ana Souza' });

  await page.getByText('Selecionar os leads desta página').click();
  await expect(lead).toBeChecked();
  await page.getByRole('checkbox', { name: 'Desmarcar os leads desta página' }).click();
  await expect(lead).not.toBeChecked();
});
