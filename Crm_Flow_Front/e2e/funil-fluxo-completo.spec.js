/**
 * @file E2E de ponta a ponta do funil (S2-008 e S2-009, T12): o DONO cria um funil por modelo (até 4
 * cliques), o editor abre, adiciona (até 3 cliques) e renomeia uma etapa, tenta desativar uma etapa
 * em uso e move os negócios, e reabre o editor pelo lápis do quadro; o OPERADOR vê o editor só
 * leitura. Back falso com estado, sem servidor real.
 */
import { expect, test } from '@playwright/test';

import { etapa, resposta, respostaDoQuadro, semAutomacao, usuario } from './helpers/funil';

const modelo = {
  id: 'renovacao',
  nome: 'Renovação',
  efeito: 'Acompanha o cliente até a renovação do contrato.',
  tipo: 'vendas',
  etapas: [
    { nome: 'Novo', cor: null, categoria: 'aberto', probabilidade: 10, diasParaEsfriar: null },
    { nome: 'Proposta', cor: null, categoria: 'aberto', probabilidade: 50, diasParaEsfriar: null },
    { nome: 'Ganho', cor: null, categoria: 'ganho', probabilidade: 100, diasParaEsfriar: null },
  ],
};

const funilBase = (id, nome, padrao, status, extra = {}) => ({
  id,
  nome,
  tipo: 'sales',
  position: padrao ? 0 : 1,
  padrao,
  ativo: true,
  visivelOperador: true,
  oportunidades: 0,
  automacao: semAutomacao,
  status,
  ...extra,
});

/** Back falso com estado: o funil criado nasce com 2 negócios em "Proposta". */
function mockApi(page, role) {
  const user = usuario(role);
  const chamadas = [];
  const lista = [
    funilBase('p1', 'Vendas', true, [
      etapa('a1', 'novo', 'Novo', 'aberto', { probabilidadePadrao: 10 }),
      etapa('a2', 'ganho', 'Ganho', 'ganho', { probabilidadePadrao: 100 }),
    ]),
    funilBase(
      'p2',
      'Pós-venda',
      false,
      [etapa('b1', 'entrada', 'Entrada', 'aberto'), etapa('b2', 'ok', 'Concluído', 'ganho')],
      {
        automacao: {
          ativa: true,
          origemId: 'p1',
          statusInicial: 'entrada',
          regraDoDono: 'person_owner',
          donoId: null,
        },
      },
    ),
  ];
  const doNovo = () => lista.find((item) => item.id === 'p3');

  page.route('**/api/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname.replace(/^\/api/, '');
    const corpo = req.postDataJSON?.() ?? null;
    const base = '/crm/configuracoes/pipelines/p3/status';

    if (req.method() !== 'GET' && path.startsWith('/crm/configuracoes/pipelines')) {
      chamadas.push({ metodo: req.method(), path, corpo });
    }

    if (path === '/auth/session') {
      return route.fulfill(resposta({ accessToken: 'test-access-token', user }));
    }

    if (path === '/me') {
      return route.fulfill(resposta(user));
    }

    if (path === '/crm/usuarios') {
      return route.fulfill(resposta([{ id: 'u1', nome: 'Dora Dona' }]));
    }

    if (path === '/crm/configuracoes/pipelines/modelos') {
      return route.fulfill(resposta({ limite: 5, usados: lista.length, modelos: [modelo] }));
    }

    if (req.method() === 'POST' && path === '/crm/configuracoes/pipelines') {
      lista.push(
        funilBase('p3', corpo.nome, false, [
          etapa('c1', 'novo', 'Novo', 'aberto', { position: 0, probabilidadePadrao: 10 }),
          etapa('c2', 'proposta', 'Proposta', 'aberto', {
            position: 1,
            probabilidadePadrao: 50,
            usos: 2,
          }),
          etapa('c3', 'ganho', 'Ganho', 'ganho', { position: 2, probabilidadePadrao: 100 }),
        ]),
      );

      return route.fulfill(resposta({ id: 'p3', nome: corpo.nome }));
    }

    if (path === '/crm/configuracoes/pipelines') {
      return route.fulfill(resposta(lista));
    }

    if (path === '/crm/configuracoes/listas') {
      return route.fulfill(resposta({ status: [], motivo_perda: [] }));
    }

    if (req.method() === 'POST' && path === base) {
      const nova = etapa(`n${doNovo().status.length}`, 'nova', corpo.label, 'aberto', {
        probabilidadePadrao: corpo.probabilidadePadrao ?? 10,
      });

      doNovo().status.push(nova);

      return route.fulfill(resposta(nova));
    }

    if (req.method() === 'PUT' && path === `${base}/ordem`) {
      doNovo().status.sort((a, b) => corpo.ids.indexOf(a.id) - corpo.ids.indexOf(b.id));

      return route.fulfill(resposta(doNovo().status));
    }

    if (req.method() === 'PUT' && path.startsWith(`${base}/`)) {
      const alvo = doNovo().status.find((item) => path.endsWith(`/${item.id}`));

      Object.assign(alvo, corpo);

      return route.fulfill(resposta(alvo));
    }

    if (req.method() === 'POST' && path.endsWith('/mover-negocios')) {
      doNovo().status.find((item) => path.includes(`/${item.id}/`)).usos = 0;

      return route.fulfill(resposta({ movidos: 2, ignorados: 0, falhas: [] }));
    }

    const alvo = lista.find((item) => path.includes(`/quadros/crm_oportunidades/${item.id}/`));

    return route.fulfill(resposta(respostaDoQuadro(path, alvo?.status)));
  });

  return { chamadas };
}

const editor = (page, nome) => page.getByRole('dialog', { name: nome });

test('o DONO cria um funil por modelo, edita as etapas, move negócios e reabre pelo lápis', async ({
  page,
}) => {
  const { chamadas } = mockApi(page, 'DONO');
  let criar = 0;
  let adicionar = 0;
  const contar = (tipo) => (tipo === 'criar' ? (criar += 1) : (adicionar += 1));

  // 1. Novo funil por modelo: abrir (1), escolher o modelo (2), criar (3) <= 4 cliques.
  await page.goto('/crm/configuracoes/pipelines?pipeline=p1');
  contar('criar');
  await page.getByRole('button', { name: 'Novo funil' }).click();

  const novo = page.getByRole('dialog', { name: 'Novo funil' });

  contar('criar');
  await novo.getByRole('radio', { name: /Renovação/ }).click();
  contar('criar');
  await novo.getByRole('button', { name: 'Criar funil' }).click();

  await expect(page).toHaveURL(/\?pipeline=p3&editar=funil$/);

  const painel = editor(page, 'Funil Renovação');

  await expect(painel).toBeVisible();
  expect(chamadas[0]).toMatchObject({ metodo: 'POST', corpo: { modeloId: 'renovacao' } });
  expect(criar).toBeLessThanOrEqual(4);

  // 2. Adicionar etapa: "+" (1) e "Adicionar etapa" (2) <= 3 cliques; renomear em seguida.
  adicionar += 1;
  await painel.getByRole('button', { name: 'Inserir etapa depois de Novo' }).click();
  await page.getByLabel('Nome da etapa').fill('Qualificação');
  adicionar += 1;
  await page.getByRole('button', { name: 'Adicionar etapa' }).click();

  const nomes = painel
    .getByRole('list', { name: 'Etapas de Renovação' })
    .getByRole('button', { name: /^Renomear/ });

  await expect(nomes).toHaveText(['Novo', 'Qualificação', 'Proposta']);
  expect(adicionar).toBeLessThanOrEqual(3);

  await painel.getByRole('button', { name: 'Renomear etapa Qualificação' }).click();
  await painel.getByLabel('Nome da etapa Qualificação').fill('Diagnóstico');
  await page.keyboard.press('Enter');
  await expect(nomes).toHaveText(['Novo', 'Diagnóstico', 'Proposta']);

  // 3. Ganho fica fixo no fim; etapa em uso não desativa sem mover os negócios.
  await expect(
    painel.getByRole('region', { name: 'Etapas finais' }).getByText('Ganho').first(),
  ).toBeVisible();

  await painel.getByRole('button', { name: 'Desativar etapa Proposta' }).click();

  const emUso = page.getByRole('dialog', { name: 'Desativar etapa em uso' });

  await expect(emUso.getByText(/2 negócios no quadro/)).toBeVisible();
  await expect(emUso.getByRole('button', { name: 'Desativar etapa' })).toHaveCount(0);

  await emUso.getByRole('combobox', { name: 'Etapa de destino' }).click();
  await page.getByRole('option', { name: 'Novo' }).click();
  await emUso.getByRole('button', { name: 'Mover negócios para…' }).click();
  await expect(emUso.getByText('2 negócios movidos.')).toBeVisible();
  await emUso.getByRole('button', { name: 'Desativar etapa' }).click();

  await expect(emUso).toBeHidden();
  await expect(painel.getByRole('button', { name: 'Reativar etapa Proposta' })).toBeVisible();
  expect(chamadas.at(-1)).toMatchObject({ metodo: 'PUT', corpo: { ativo: false } });

  // 4. Fecha e reabre pelo lápis do quadro do funil criado.
  await page.keyboard.press('Escape');
  await expect(painel).toBeHidden();

  await page.goto('/kanban/pipeline/p3');
  await expect(page.getByRole('heading', { name: 'Diagnóstico' })).toBeVisible();
  await page.getByRole('button', { name: 'Editar funil' }).click();
  await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=p3&editar=funil$/);
  await expect(editor(page, 'Funil Renovação')).toBeVisible();

  await expect(
    editor(page, 'Funil Renovação').getByRole('button', { name: 'Renomear etapa Diagnóstico' }),
  ).toBeVisible();
});

test('o tutorial do editor abre dentro do painel e percorre os passos', async ({ page }) => {
  mockApi(page, 'DONO');
  await page.goto('/kanban/pipeline/p1?editar=funil');
  await expect(editor(page, 'Funil Vendas')).toBeVisible();

  await page.getByRole('button', { name: 'Ver tutorial do editor' }).click();

  const popover = page.locator('.driver-popover');

  await expect(popover.getByText('Editor de funil').first()).toBeVisible();
  await expect(popover.getByText('1 de 6')).toBeVisible();

  await popover.getByRole('button', { name: 'Próximo' }).click();
  await expect(popover.getByText('Quatro abas')).toBeVisible();
});

test('o OPERADOR vê o editor só leitura em todas as abas', async ({ page }) => {
  const { chamadas } = mockApi(page, 'OPERADOR');

  await page.goto('/crm/configuracoes/pipelines?pipeline=p2&editar=funil');

  const painel = editor(page, 'Funil Pós-venda');

  await expect(painel).toBeVisible();
  await expect(painel.getByText('Etapas na ordem do funil, somente leitura.')).toBeVisible();
  await expect(painel.getByRole('button', { name: /^Inserir etapa/ })).toHaveCount(0);
  await expect(painel.getByRole('button', { name: /^Desativar etapa/ })).toHaveCount(0);

  await painel.getByRole('tab', { name: 'Cartão' }).click();

  await expect(
    painel.getByRole('link', { name: 'Configurações → Layout do lead' }),
  ).toHaveAttribute('href', '/crm/configuracoes/layout');

  await painel.getByRole('tab', { name: 'Automações' }).click();
  await expect(painel.getByText(/Venda ganha em Vendas cria um negócio em Entrada/)).toBeVisible();

  await expect(painel.getByRole('link', { name: 'Vendas' })).toHaveAttribute(
    'href',
    '/crm/negocios?pipeline=p1',
  );

  await expect(painel.getByText(/próximo passo/i)).toHaveCount(0);

  await painel.getByRole('tab', { name: 'Acesso' }).click();
  await expect(painel.getByText('Este funil é visível para operadores.')).toBeVisible();
  await expect(painel.getByRole('switch')).toHaveCount(0);
  expect(chamadas).toHaveLength(0);
});

test('o DONO altera a visibilidade na aba Acesso', async ({ page }) => {
  const { chamadas } = mockApi(page, 'DONO');

  await page.goto('/crm/configuracoes/pipelines?pipeline=p2&editar=funil');

  const painel = editor(page, 'Funil Pós-venda');

  await painel.getByRole('tab', { name: 'Acesso' }).click();
  await painel.getByRole('switch', { name: 'Visível para operadores' }).click();
  await expect.poll(() => chamadas.at(-1)?.corpo).toEqual({ visivelOperador: false });
});
