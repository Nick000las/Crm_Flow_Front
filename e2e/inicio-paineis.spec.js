/**
 * @file E2E dos painéis do Início com a API simulada: carregando, com dados no fuso da empresa, vazio,
 * erro com nova tentativa e o recorte do OPERADOR.
 */
import { expect, test } from '@playwright/test';

import { dadosDaTela, usuarioDasTelas } from './helpers/api-das-telas';
import { resposta } from './helpers/funil';

/** 23/12 às 23h30 em São Paulo; em Lisboa (o aparelho) já é dia 24, e em Manaus ainda são 22h30. */
const AGORA = '2026-12-24T02:30:00.000Z';

const DADOS = {
  '/crm/forecast/oportunidades': {
    itens: [
      {
        id: 'o1',
        leadId: 'l1',
        pessoa: 'Clara Nunes',
        dataPrevistaFechamento: '2026-12-20',
        statusLabel: 'Proposta',
        valor: 900,
      },
    ],
    total: 1,
    pagina: 1,
    tamanho: 5,
  },
};

const VAZIOS = {
  '/atendimento/conversas/contagens': {
    minhas: 0,
    semDono: 0,
    comBot: 0,
    aguardandoHumano: 0,
    aguardandoAprovacao: 0,
    encerradas: 0,
  },
  '/crm/forecast/oportunidades': { itens: [], total: 0, pagina: 1, tamanho: 5 },
  '/crm/leads/search': { itens: [], total: 0, pagina: 1, tamanho: 5 },
  '/crm/configuracoes/pipelines': [],
  '/kanban/boards': [],
};

async function abrir(
  page,
  { user = usuarioDasTelas, dados = DADOS, fuso, antes, falhar = null } = {},
) {
  const estado = { pedidos: [], falhar };

  await page.clock.setFixedTime(new Date(AGORA));

  await page.route(
    ({ pathname }) => pathname.startsWith('/api/'),
    async (route) => {
      const req = route.request();
      const { pathname, searchParams } = new URL(req.url());
      const path = pathname.replace(/^\/api/, '');
      const corpo = req.method() === 'GET' ? null : req.postDataJSON();

      estado.pedidos.push({ path, params: Object.fromEntries(searchParams), corpo });
      await antes?.(path);

      if (estado.falhar === path) {
        return route.fulfill({
          status: 403,
          json: { statusCode: 403, error: { code: 'FORBIDDEN', message: 'Sem acesso.' } },
        });
      }

      if (path === '/auth/session' && searchParams.get('scope') !== 'admin') {
        return route.fulfill(resposta({ accessToken: 'test-access-token', user }));
      }

      if (path === '/me') {
        return route.fulfill(resposta(user));
      }

      const data = dados[path] ?? dadosDaTela(path, searchParams, corpo);

      if (path === '/agenda/quadro' && fuso) {
        return route.fulfill(
          resposta({
            ...data,
            fuso,
            reservas:
              searchParams.get('data') === '2026-12-23'
                ? [
                    {
                      id: 'r1',
                      estado: 'confirmada',
                      inicio: '2026-12-24T02:45:00.000Z',
                      fim: '2026-12-24T03:15:00.000Z',
                      pessoaNome: 'Maria Souza',
                      servicoNome: 'Corte',
                      recursoNome: 'Bia',
                    },
                  ]
                : [],
          }),
        );
      }

      return route.fulfill(resposta(data));
    },
  );

  await page.goto('/');

  return estado;
}

const painel = (page, titulo) => page.getByRole('region', { name: titulo, exact: true });

test.describe('Painéis do Início', () => {
  test.use({ timezoneId: 'Europe/Lisbon' });

  test('a data, a agenda e os atrasos seguem o fuso que a API devolve', async ({ page }) => {
    const estado = await abrir(page, { fuso: 'America/Manaus' });

    await expect(painel(page, 'Agenda de hoje')).toContainText('Maria Souza');
    await expect(painel(page, 'Agenda de hoje')).toContainText('22:45');
    await expect(page.getByText('Quarta-feira, 23 de dezembro')).toBeVisible();
    await expect(painel(page, 'Negócios atrasados')).toContainText('Venceu há 3 dias');

    const dias = estado.pedidos
      .filter(({ path }) => path === '/agenda/quadro')
      .map(({ params }) => params.data);

    expect(new Set(dias)).toEqual(new Set(['2026-12-24', '2026-12-23']));
  });

  test('sem a agenda contratada, vale o fuso do aparelho', async ({ page }) => {
    const user = { ...usuarioDasTelas, modulosAtivos: ['crm'] };
    const estado = await abrir(page, { user });

    await expect(page.getByText('Quinta-feira, 24 de dezembro')).toBeVisible();
    await expect(painel(page, 'Agenda de hoje')).toHaveCount(0);
    expect(estado.pedidos.some(({ path }) => path === '/agenda/quadro')).toBe(false);
  });

  test('sem o Kanban contratado, some do Início e o endereço volta para cá', async ({ page }) => {
    // Quadro aberto antes de a empresa deixar o módulo: a lembrança fica no navegador.
    await page.addInitScript((escopo) => {
      const quadro = { id: 'board:b1', path: '/kanban?quadro=b1', label: 'Obra', kind: 'board' };

      window.localStorage.setItem(
        `flow:recent-destinations:${escopo}`,
        JSON.stringify([{ ...quadro, visitedAt: 1 }]),
      );
    }, `${usuarioDasTelas.tenantId}:${usuarioDasTelas.id}`);

    const user = { ...usuarioDasTelas, modulosAtivos: ['crm'] };
    const estado = await abrir(page, { user });

    await expect(painel(page, 'Negócios atrasados')).toContainText('Clara Nunes');
    await expect(painel(page, 'Quadros')).toHaveCount(0);

    await page.keyboard.press('Control+k');
    await expect(page.getByRole('option', { name: /Novo lead/ })).toBeVisible();
    await expect(page.getByRole('option', { name: /Obra/ })).toHaveCount(0);

    for (const endereco of ['/kanban', '/kanban?quadro=b1', '/kanban/quadros']) {
      await page.goto(endereco);
      await expect(page).toHaveURL(/\/dashboard$/);
    }

    // O quadro de um funil é do CRM: o link antigo segue valendo.
    await page.goto('/kanban/pipeline/p1');
    await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=p1/);
    expect(estado.pedidos.some(({ path }) => path.startsWith('/kanban/boards'))).toBe(false);
  });
});

test.describe('Painéis do Início: estados', () => {
  test('carregando, cada painel espera sozinho sem dizer que está vazio', async ({ page }) => {
    let liberar;
    const espera = new Promise((resolve) => {
      liberar = resolve;
    });

    await abrir(page, {
      antes: (path) => (path === '/crm/forecast/oportunidades' ? espera : undefined),
    });

    const vencidos = painel(page, 'Negócios atrasados');

    await expect(painel(page, 'Conversas para atender')).toContainText('Cliente 1');
    await expect(vencidos.getByText('Carregando…')).toBeAttached();
    await expect(vencidos).not.toContainText('Nenhum negócio');

    liberar();
    await expect(vencidos).toContainText('Clara Nunes');
  });

  test('vazio, cada painel diz o que não há', async ({ page }) => {
    await abrir(page, { dados: VAZIOS });

    await expect(painel(page, 'Conversas para atender')).toContainText(
      'Nenhuma conversa esperando a equipe.',
    );

    await expect(painel(page, 'Negócios atrasados')).toContainText(
      'Nenhum negócio com a data prevista vencida.',
    );

    await expect(painel(page, 'Agenda de hoje')).toContainText('Nenhum horário marcado para hoje.');
    await expect(painel(page, 'Quadros').getByRole('link', { name: 'Criar quadro' })).toBeVisible();
  });

  test('um painel que falha não derruba os outros e pode tentar de novo', async ({ page }) => {
    const estado = await abrir(page, { falhar: '/crm/forecast/oportunidades' });
    const vencidos = painel(page, 'Negócios atrasados');

    await expect(vencidos.getByRole('alert')).toContainText('Não foi possível carregar.');
    await expect(vencidos).not.toContainText('Nenhum negócio');
    await expect(painel(page, 'Conversas para atender')).toContainText('Cliente 1');

    estado.falhar = null;
    await vencidos.getByRole('button', { name: 'Tentar de novo' }).click();
    await expect(vencidos).toContainText('Clara Nunes');
    await expect(vencidos.getByRole('alert')).toHaveCount(0);
  });

  test('o OPERADOR vê só o que é dele e não importa leads', async ({ page }) => {
    const user = { ...usuarioDasTelas, id: 'u2', nome: 'Otávio', role: 'OPERADOR' };
    const estado = await abrir(page, { user });

    await expect(painel(page, 'Seus negócios atrasados')).toContainText('Clara Nunes');
    await expect(page.getByRole('link', { name: 'Novo lead' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Importar leads' })).toHaveCount(0);

    const pedido = estado.pedidos.find(({ path }) => path === '/crm/forecast/oportunidades');

    expect(pedido.params.responsavelId).toBe('u2');
  });

  test('no celular de 390 px não rola na horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrir(page);
    await expect(painel(page, 'Negócios atrasados')).toContainText('Clara Nunes');

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
  });
});
