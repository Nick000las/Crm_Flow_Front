/**
 * @file E2E do diálogo "Novo funil" por modelo (S2-008 e S2-017, T5): meta de 4 cliques (abrir,
 * escolher o modelo, confirmar o nome, criar), abre o editor do novo funil, limite do plano vindo da
 * API e erro 400 de `modeloId`. Back falso, sem servidor real.
 */
import { expect, test } from '@playwright/test';

const usuario = (role) => ({
  id: 'u1',
  nome: 'Dora Dona',
  email: 'dora@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['crm', 'kanban'],
  featuresAtivas: ['crm.layout', 'crm.regras'],
});

const semAutomacao = {
  ativa: false,
  origemId: null,
  statusInicial: null,
  regraDoDono: 'person_owner',
  donoId: null,
};
const etapa = (id, key, label, category) => ({
  id,
  key,
  label,
  category,
  ativo: true,
  color: null,
  usos: 0,
  position: 0,
});
const funil = (id, nome, tipo, padrao) => ({
  id,
  nome,
  tipo,
  position: padrao ? 0 : 1,
  padrao,
  ativo: true,
  visivelOperador: true,
  oportunidades: 0,
  automacao: semAutomacao,
  status: [etapa(`${id}-1`, 'novo', 'Novo', 'aberto')],
});

const modelos = [
  {
    id: 'vendas',
    nome: 'Vendas',
    efeito: 'Acompanha o negócio do primeiro contato até o fechamento.',
    tipo: 'vendas',
    etapas: [
      { nome: 'Novo', cor: '#3b82f6', categoria: 'aberto', probabilidade: 10, diasParaEsfriar: 7 },
      {
        nome: 'Proposta',
        cor: '#f59e0b',
        categoria: 'aberto',
        probabilidade: 50,
        diasParaEsfriar: 7,
      },
      {
        nome: 'Ganho',
        cor: '#16a34a',
        categoria: 'ganho',
        probabilidade: 100,
        diasParaEsfriar: null,
      },
    ],
  },
  {
    id: 'pos-venda',
    nome: 'Pós-venda',
    efeito: 'Cuida do cliente depois que ele comprou.',
    tipo: 'atendimento',
    etapas: [
      { nome: 'Entrada', cor: null, categoria: 'aberto', probabilidade: 10, diasParaEsfriar: null },
      {
        nome: 'Concluído',
        cor: null,
        categoria: 'ganho',
        probabilidade: 100,
        diasParaEsfriar: null,
      },
    ],
  },
];

/** `opcoes`: `limite`, `usados`, `erroDoPost` (corpo `error.fields`). */
function mockApi(page, { limite = 5, usados = 2, erroDoPost = null } = {}) {
  const user = usuario('DONO');
  const lista = [funil('p1', 'Vendas', 'sales', true), funil('p2', 'Pós-venda', 'service', false)];
  const chamadas = [];
  const ok = (data) => ({ json: { statusCode: 200, data } });

  page.route('**/api/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname.replace(/^\/api/, '');

    if (path === '/auth/session') {
      return route.fulfill(ok({ accessToken: 'test-access-token', user }));
    }

    if (path === '/me') {
      return route.fulfill(ok(user));
    }

    if (path === '/crm/configuracoes/pipelines/modelos') {
      return route.fulfill(ok({ limite, usados: lista.length + (usados - 2), modelos }));
    }

    if (req.method() === 'POST' && path === '/crm/configuracoes/pipelines') {
      chamadas.push(req.postDataJSON());

      if (erroDoPost) {
        return route.fulfill({
          status: 400,
          json: { statusCode: 400, error: { message: 'Dados inválidos', fields: erroDoPost } },
        });
      }

      const criado = funil('p3', req.postDataJSON().nome, 'sales', false);

      lista.push(criado);

      return route.fulfill(ok({ id: criado.id, nome: criado.nome }));
    }

    if (path === '/crm/configuracoes/pipelines') {
      return route.fulfill(ok(lista));
    }

    let data = [];

    if (path.endsWith('/colunas')) {
      data = [];
    } else if (path.endsWith('/cards/busca')) {
      data = { proximoCursor: null, itens: [] };
    } else if (path.endsWith('/resumo')) {
      data = { total: 0, soma: 0 };
    } else if (path.startsWith('/notificacoes')) {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/crm/configuracoes/listas') {
      data = { status: [], motivo_perda: [] };
    }

    return route.fulfill(ok(data));
  });

  return { chamadas };
}

const novoFunil = (page) => page.getByRole('dialog', { name: 'Novo funil' });

test('cria por modelo em 4 cliques (renomeando) e abre o editor do novo funil', async ({
  page,
}) => {
  const { chamadas } = mockApi(page);
  let cliques = 0;
  const clicar = async (alvo) => {
    cliques += 1;
    await alvo.click();
  };

  await page.goto('/crm/configuracoes/pipelines?pipeline=p1');
  await expect(page.getByText('2 de 5 funis').first()).toBeVisible();

  const inicio = Date.now();

  await clicar(page.getByRole('button', { name: 'Novo funil' }));

  const dialogo = novoFunil(page);

  await expect(
    dialogo.getByText('Crie outro funil só se a forma de vender for diferente'),
  ).toBeVisible();

  await expect(dialogo.getByText('Acompanha o negócio do primeiro contato')).toBeVisible();
  await expect(dialogo.getByRole('combobox')).toHaveCount(0);

  await clicar(dialogo.getByRole('radio', { name: /Pós-venda/ }));
  await expect(dialogo.getByLabel(/Nome do funil/)).toHaveValue('Pós-venda');

  await expect(dialogo.getByRole('radio', { name: /Pós-venda/ })).toHaveAttribute(
    'aria-checked',
    'true',
  );

  // O nome é editável: renomear custa mais 1 clique (o do campo), o 4º da meta.
  await clicar(dialogo.getByLabel(/Nome do funil/));
  await dialogo.getByLabel(/Nome do funil/).fill('Renovação');

  await clicar(dialogo.getByRole('button', { name: 'Criar funil' }));

  await expect(page).toHaveURL(/\?pipeline=p3&editar=funil$/);
  await expect(page.getByRole('dialog', { name: 'Funil Renovação' })).toBeVisible();

  expect(chamadas).toEqual([{ nome: 'Renovação', modeloId: 'pos-venda' }]);
  expect(cliques).toBe(4);
  expect(Date.now() - inicio).toBeLessThan(60_000);
});

test('sem editar o nome são só 3 cliques e o corpo vai com o nome do modelo', async ({ page }) => {
  const { chamadas } = mockApi(page);

  await page.goto('/crm/configuracoes/pipelines');
  await page.getByRole('button', { name: 'Novo funil' }).click();

  await novoFunil(page)
    .getByRole('radio', { name: /Vendas/ })
    .click();

  await novoFunil(page).getByRole('button', { name: 'Criar funil' }).click();

  await expect(page).toHaveURL(/pipeline=p3&editar=funil/);
  expect(chamadas).toEqual([{ nome: 'Vendas', modeloId: 'vendas' }]);
});

test('o cartão mostra o resumo das etapas e criar sem modelo ensina o que falta', async ({
  page,
}) => {
  const { chamadas } = mockApi(page);

  await page.goto('/crm/configuracoes/pipelines');
  await page.getByRole('button', { name: 'Novo funil' }).click();

  const dialogo = novoFunil(page);
  const vendas = dialogo.getByRole('radio', { name: /Vendas/ });

  await expect(vendas.getByRole('listitem')).toHaveText(['Novo', 'Proposta', 'Ganho']);

  await dialogo.getByRole('button', { name: 'Criar funil' }).click();
  await expect(dialogo.getByText('Escolha um modelo para o funil')).toBeVisible();
  await expect(dialogo.getByText('Informe o nome do funil')).toBeVisible();
  expect(chamadas).toHaveLength(0);
});

test('no limite do plano o criar fica desabilitado com a mensagem que ensina', async ({ page }) => {
  mockApi(page, { limite: 4, usados: 4 });

  await page.goto('/crm/configuracoes/pipelines');
  await expect(page.getByText('4 de 4 funis').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Novo funil' })).toBeDisabled();
  await expect(page.getByText(/plano permite mais funis/).first()).toBeAttached();
  await expect(page.getByText(/Vendas e Atendimento/)).toHaveCount(0);
});

test('erro 400 de modeloId aparece no diálogo e não fecha', async ({ page }) => {
  mockApi(page, { erroDoPost: { modeloId: 'Modelo de funil desconhecido' } });

  await page.goto('/crm/configuracoes/pipelines');
  await page.getByRole('button', { name: 'Novo funil' }).click();

  const dialogo = novoFunil(page);

  await dialogo.getByRole('radio', { name: /Vendas/ }).click();
  await dialogo.getByRole('button', { name: 'Criar funil' }).click();

  await expect(dialogo.getByText('Modelo de funil desconhecido')).toBeVisible();
  await expect(dialogo).toBeVisible();
});

test('limite atingido no back (400 em pipeline) mostra a mensagem pronta', async ({ page }) => {
  mockApi(page, { erroDoPost: { pipeline: 'O plano permite no máximo 5 funis.' } });

  await page.goto('/crm/configuracoes/pipelines');
  await page.getByRole('button', { name: 'Novo funil' }).click();

  const dialogo = novoFunil(page);

  await dialogo.getByRole('radio', { name: /Vendas/ }).click();
  await dialogo.getByRole('button', { name: 'Criar funil' }).click();

  await expect(dialogo.getByText('O plano permite no máximo 5 funis.')).toBeVisible();
});
