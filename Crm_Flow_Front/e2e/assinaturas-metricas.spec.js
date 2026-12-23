/**
 * @file Métricas das assinaturas (M9.7) no módulo e no painel do MASTER, com a API simulada.
 */
import { expect, test } from '@playwright/test';

const NO_MODULO = '/assinaturas/metricas';
const NO_ADMIN = '/admin/metricas';
const nada = { clientes: 0, mrrCentavos: 0 };

const mesDe = (mes, mudancas = {}) => ({
  mes,
  fechado: true,
  parcial: false,
  mrrCentavos: 80000,
  arrCentavos: 960000,
  clientes: 3,
  arpaCentavos: 26667,
  ltvCentavos: null,
  inadimplentes: { clientes: 1, mrrCentavos: 10000 },
  pausadas: { clientes: 1, mrrCentavos: 30000 },
  suspensas: nada,
  emTrial: 0,
  gratuitas: 1,
  porPlano: [
    { planoId: 'p1', nome: 'Pro', clientes: 2, mrrCentavos: 70000 },
    { planoId: 'p2', nome: 'Básico', clientes: 1, mrrCentavos: 10000 },
  ],
  movimento: {
    inicialCentavos: 80000,
    novos: nada,
    migrados: nada,
    reativacoes: nada,
    retomadas: nada,
    expansao: nada,
    contracao: nada,
    paradas: nada,
    cancelamentos: nada,
  },
  churnDeReceitaPercentual: 0,
  nrrPercentual: 100,
  churnDeClientes: { base: 4, cancelados: 0, percentual: 0 },
  entraramESairam: 0,
  vencimentos: {
    vencidoCentavos: 120000,
    emDiaCentavos: 50000,
    recuperadoComAvisoCentavos: 20000,
    recuperadoSemAvisoCentavos: 10000,
    emAbertoCentavos: 40000,
    inadimplenciaPercentual: 33.33,
  },
  ...mudancas,
});

const ATUAL = mesDe('2027-04', {
  fechado: false,
  mrrCentavos: 100000,
  arrCentavos: 1200000,
  clientes: 4,
  arpaCentavos: 25000,
  nrrPercentual: 112.5,
  movimento: {
    ...mesDe('2027-04').movimento,
    novos: { clientes: 1, mrrCentavos: 5000 },
    migrados: { clientes: 1, mrrCentavos: 5000 },
    expansao: { clientes: 1, mrrCentavos: 20000 },
    cancelamentos: { clientes: 1, mrrCentavos: 10000 },
  },
  churnDeReceitaPercentual: 12.5,
  churnDeClientes: { base: 4, cancelados: 1, percentual: 25 },
  entraramESairam: 2,
});
const METRICAS = {
  hoje: '2027-04-10',
  historicoDesde: '2026-12-23',
  empresasSemAssinatura: 7,
  atraso: [
    { de: 1, ate: 15, cobrancas: 2, valorCentavos: 60000 },
    { de: 16, ate: 30, cobrancas: 0, valorCentavos: 0 },
    { de: 31, ate: 60, cobrancas: 1, valorCentavos: 15000 },
    { de: 61, ate: 90, cobrancas: 0, valorCentavos: 0 },
    { de: 91, ate: null, cobrancas: 1, valorCentavos: 9000 },
  ],
  meses: [
    mesDe('2026-12', { parcial: true }),
    mesDe('2027-01'),
    mesDe('2027-02'),
    mesDe('2027-03'),
    ATUAL,
  ],
};
const UM_MES = {
  ...METRICAS,
  hoje: '2026-12-23',
  empresasSemAssinatura: 0,
  atraso: METRICAS.atraso.map((faixa) => ({ ...faixa, cobrancas: 0, valorCentavos: 0 })),
  meses: [
    mesDe('2026-12', {
      fechado: false,
      parcial: true,
      nrrPercentual: null,
      churnDeReceitaPercentual: null,
      churnDeClientes: { base: 0, cancelados: 0, percentual: null },
    }),
  ],
};

/** `resposta`: a de métricas, nas duas rotas; uma função recebe a vez (1, 2…). */
async function mockApi(page, { role = 'DONO', resposta = { json: METRICAS } } = {}) {
  const user = {
    id: 'u1',
    nome: 'Maria Silva',
    email: 'maria@example.test',
    role,
    tenantId: role === 'MASTER' ? null : 't1',
    modulosAtivos: ['crm', 'assinaturas'],
    featuresAtivas: [],
  };
  const pedidos = [];

  await page.route('**/api/**', (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api/, '');

    if (path === NO_MODULO || path === NO_ADMIN) {
      pedidos.push(path + url.search);

      return route.fulfill(typeof resposta === 'function' ? resposta(pedidos.length) : resposta);
    }

    const doAdmin = url.searchParams.get('scope') === 'admin';
    const fixas = {
      '/auth/session':
        doAdmin === (role === 'MASTER')
          ? { accessToken: 'token', user }
          : { accessToken: null, user: null },
      '/me': user,
      '/auth/me': user,
      '/notificacoes': { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 },
      '/health': { status: 'ok', service: 'api', uptimeSeconds: 1, modules: ['crm'] },
    };

    return route.fulfill({ json: fixas[path] ?? [] });
  });

  return pedidos;
}

const cartao = (page, rotulo) =>
  page
    .getByRole('region', { name: /de 20\d\d$/ })
    .getByRole('listitem')
    .filter({ has: page.getByText(rotulo, { exact: true }) });

for (const [quem, role, rota] of [
  ['DONO', 'DONO', NO_MODULO],
  ['OPERADOR', 'OPERADOR', NO_MODULO],
  ['MASTER', 'MASTER', NO_ADMIN],
]) {
  test(`${quem} vê os números do mês, o movimento, os planos e a inadimplência`, async ({
    page,
  }) => {
    const pedidos = await mockApi(page, { role });

    await page.goto(rota);
    await expect(page.getByRole('heading', { level: 1, name: 'Métricas' })).toBeVisible();

    await expect(
      page.getByText('7 empresas em uso não têm assinatura e não entram nestes números.'),
    ).toBeVisible();

    await expect(page.getByRole('link', { name: 'Métricas' }).first()).toBeVisible();
    expect(new Set(pedidos)).toEqual(new Set([`${rota}?meses=12`]));

    await expect(cartao(page, 'MRR')).toContainText(/R\$\s1\.000,00/);
    await expect(cartao(page, 'MRR')).toContainText(/\+R\$\s200,00/);
    await expect(cartao(page, 'Churn de clientes')).toContainText('+25 p.p.');
    await expect(cartao(page, 'Churn de clientes')).toContainText('1 de 4 clientes');
    await expect(cartao(page, 'NRR')).toContainText('112,5%');
    await expect(cartao(page, 'LTV')).toContainText('—');
    await expect(cartao(page, 'LTV')).not.toContainText('R$');

    const movimento = page.getByRole('table', { name: 'O que entrou e saiu do MRR' });
    const atual = movimento.getByRole('row').nth(1);

    await expect(atual).toContainText('Em andamento');
    await expect(atual).toContainText(/\+R\$\s50,00/);
    await expect(movimento.getByRole('columnheader', { name: 'Migrados' })).toBeVisible();
    await expect(atual).toContainText(/−R\$\s100,00/);
    await expect(atual).toContainText('2 entraram e saíram no mês');
    await expect(movimento.getByRole('row').last()).toContainText('Incompleto');

    await expect(page.getByRole('list', { name: 'MRR por plano' })).toContainText(
      '2 clientes, 70% do MRR',
    );

    await expect(page.getByRole('list', { name: 'Atraso de hoje por faixa' })).toContainText(
      'Mais de 90 dias',
    );

    const vencimentos = page.getByRole('table', { name: 'Vencimentos por mês' });

    await expect(
      vencimentos.getByRole('columnheader', { name: 'Pago depois do aviso' }),
    ).toBeVisible();

    await expect(vencimentos.getByRole('row').nth(2)).toContainText('33,33%');
    await expect(page.getByRole('img', { name: /^Gráfico do/ })).toHaveCount(2);
    await expect(page.getByText(/graças ao aviso/)).toHaveCount(0);
  });
}

test('o gráfico mostra os números do mês ao passar o mouse', async ({ page }) => {
  await mockApi(page);
  await page.goto(NO_MODULO);

  const grafico = page.getByRole('img', { name: /^Gráfico do MRR/ });

  await expect(grafico.locator('.recharts-bar-rectangle')).toHaveCount(5);
  await grafico.locator('.recharts-bar-rectangle').last().hover();
  await expect(grafico.getByText('abril de 2027, em andamento')).toBeVisible();
  await expect(grafico.getByText(/^\+R\$\s250,00$/)).toBeVisible();
});

test('com um mês só, diz desde quando há histórico e não compara', async ({ page }) => {
  await mockApi(page, { resposta: { json: UM_MES } });
  await page.goto(NO_MODULO);
  await expect(page.getByText(/^O histórico começa em 23\/12\/2026/)).toBeVisible();
  await expect(cartao(page, 'NRR')).toContainText('—');
  await expect(page.getByText(/^Comparado com/)).toHaveCount(0);
  await expect(page.getByRole('img', { name: /^Gráfico/ })).toHaveCount(0);
  await expect(page.getByText('Nenhuma cobrança em atraso hoje.')).toBeVisible();
  await expect(page.getByText(/em uso não t/)).toHaveCount(0);
});

test('MASTER: o 404 diz que o módulo está desligado', async ({ page }) => {
  await mockApi(page, {
    role: 'MASTER',
    resposta: {
      status: 404,
      json: { statusCode: 404, error: { code: 'NOT_FOUND', message: 'Não está ligado' } },
    },
  });

  await page.goto(NO_ADMIN);
  await expect(page.getByText('Módulo de assinaturas desligado')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

for (const [role, rota] of [
  ['DONO', NO_MODULO],
  ['MASTER', NO_ADMIN],
]) {
  test(`${role}: se a atualização falha, os números continuam na tela`, async ({ page }) => {
    let cair = false;

    await mockApi(page, {
      role,
      resposta: () =>
        cair
          ? {
              status: 422,
              json: { statusCode: 422, error: { code: 'ERRO', message: 'Falhou agora' } },
            }
          : { json: METRICAS },
    });

    await page.goto(rota);
    await expect(cartao(page, 'MRR')).toBeVisible();
    cair = true;
    await page.getByRole('button', { name: 'Atualizar' }).click();
    await expect(page.getByText('Não foi possível atualizar as métricas')).toBeVisible();
    await expect(cartao(page, 'MRR')).toContainText(/R\$\s1\.000,00/);
  });
}

test('VENDEDOR não entra', async ({ page }) => {
  const pedidos = await mockApi(page, { role: 'VENDEDOR' });

  await page.goto(NO_MODULO);
  await expect(page).toHaveURL(/\/dashboard$/);
  expect(pedidos).toEqual([]);
});
