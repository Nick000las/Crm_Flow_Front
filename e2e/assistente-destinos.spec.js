import { expect, test } from '@playwright/test';

const usuario = (role) => ({
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['crm'],
  featuresAtivas: ['crm.assistente'],
});

const pipelines = [
  {
    id: 'p-vendas',
    nome: 'Vendas',
    tipo: 'sales',
    position: 0,
    padrao: true,
    ativo: true,
    visivelOperador: true,
    oportunidades: 0,
    automacao: {
      ativa: false,
      origemId: null,
      statusInicial: null,
      regraDoDono: 'criador',
      donoId: null,
    },
    status: [
      { id: 's1', key: 'novo', label: 'Novo', category: 'aberto', ativo: true, color: null },
      {
        id: 's2',
        key: 'proposta',
        label: 'Proposta',
        category: 'aberto',
        ativo: true,
        color: null,
      },
      { id: 's3', key: 'ganho', label: 'Ganho', category: 'ganho', ativo: true, color: null },
    ],
  },
  {
    id: 'p-diretoria',
    nome: 'Diretoria',
    tipo: 'sales',
    position: 1,
    padrao: false,
    ativo: true,
    visivelOperador: false,
    oportunidades: 0,
    automacao: {
      ativa: false,
      origemId: null,
      statusInicial: null,
      regraDoDono: 'criador',
      donoId: null,
    },
    status: [
      { id: 's4', key: 'novo', label: 'Novo', category: 'aberto', ativo: true, color: null },
    ],
  },
];

const acoesInicial = [
  { acao: 'lead_qualificado', label: 'Lead qualificado', destino: null },
  { acao: 'pedido_de_orcamento', label: 'Pedido de orçamento', destino: null },
];

/**
 * API em memória: sessão, pipelines, ações do Assistente e destinos (`GET`, `PUT`, `DELETE`).
 * `destinosIniciais` deixa montar o estado salvo antes de abrir a tela.
 */
async function mockApi(page, role = 'DONO', destinosIniciais = acoesInicial) {
  const user = usuario(role);
  let acoes = destinosIniciais;
  const chamadas = [];

  const responder = (route, json, status = 200) => route.fulfill({ status, json });

  await page.route('**/api/**', async (route) => {
    const requisicao = route.request();
    const path = new URL(requisicao.url()).pathname.replace(/^\/api/, '');
    const metodo = requisicao.method();
    const corpo = requisicao.postDataJSON?.() ?? null;
    const acaoDaRota = path.startsWith('/crm/configuracoes/assistente/destinos/')
      ? decodeURIComponent(path.split('/').pop())
      : null;

    if (path === '/auth/session') {
      return responder(
        route,
        new URL(requisicao.url()).searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'test-access-token', user },
      );
    }

    if (path === '/notificacoes') {
      return responder(route, { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 });
    }

    if (path === '/notificacoes/nao-lidas') {
      return responder(route, { total: 0 });
    }

    if (path === '/me') {
      return responder(route, user);
    }

    if (path === '/crm/configuracoes/pipelines' && metodo === 'GET') {
      return responder(route, pipelines);
    }

    if (path === '/crm/configuracoes/assistente/acoes' && metodo === 'GET') {
      return responder(route, {
        liberaveis: [{ acao: 'pessoa.criar', label: 'Criar pessoas', permitido: false }],
        proibidas: [],
      });
    }

    if (path === '/crm/configuracoes/assistente/destinos' && metodo === 'GET') {
      return responder(route, { acoes });
    }

    if (acaoDaRota && metodo === 'PUT') {
      chamadas.push({ metodo, acao: acaoDaRota, corpo });

      const pipeline = pipelines.find((item) => item.id === corpo.pipelineId);
      const etapa = pipeline?.status.find((item) => item.key === corpo.statusKey);

      acoes = acoes.map((item) =>
        item.acao === acaoDaRota
          ? {
              ...item,
              destino: {
                pipelineId: corpo.pipelineId,
                statusKey: corpo.statusKey,
                valido: Boolean(pipeline?.ativo && pipeline.visivelOperador && etapa),
                causa: null,
                atualizadoEm: '2026-12-07T10:00:00.000Z',
              },
            }
          : item,
      );

      return responder(route, { acoes });
    }

    if (acaoDaRota && metodo === 'DELETE') {
      chamadas.push({ metodo, acao: acaoDaRota });
      acoes = acoes.map((item) => (item.acao === acaoDaRota ? { ...item, destino: null } : item));

      return responder(route, { acoes });
    }

    return responder(route, []);
  });

  return chamadas;
}

test('DONO escolhe pipeline e etapa aberta, salva e depois remove o destino', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/crm/configuracoes/assistente');

  const lead = page.getByRole('group', { name: 'Lead qualificado' });

  await expect(lead.getByText('Não configurado', { exact: true })).toBeVisible();

  // Só pipeline ativo e visível ao operador aparece; o oculto não entra no seletor.
  await lead.getByRole('combobox', { name: /Funil/ }).click();
  await expect(page.getByRole('option', { name: 'Vendas' })).toBeVisible();
  await expect(page.getByRole('option', { name: /Diretoria/ })).toHaveCount(0);
  await page.getByRole('option', { name: 'Vendas' }).click();

  // Só etapas abertas: "Ganho" não aparece.
  await lead.getByRole('combobox', { name: /Etapa/ }).click();
  await expect(page.getByRole('option', { name: 'Proposta' })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Ganho' })).toHaveCount(0);
  await page.getByRole('option', { name: 'Proposta' }).click();

  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect(lead.getByText('Válido')).toBeVisible();
  await expect(page.getByText('Configurações do Assistente salvas.')).toBeVisible();

  expect(chamadas[0]).toEqual({
    metodo: 'PUT',
    acao: 'lead_qualificado',
    corpo: { pipelineId: 'p-vendas', statusKey: 'proposta' },
  });

  // Remover pede confirmação e volta a "não configurado".
  await lead.getByRole('button', { name: 'Remover destino' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Remover' }).click();

  await expect(lead.getByText('Não configurado', { exact: true })).toBeVisible();
  expect(chamadas[1]).toEqual({ metodo: 'DELETE', acao: 'lead_qualificado' });
});

test('destino salvo que deixou de valer mostra a causa em português', async ({ page }) => {
  await mockApi(page, 'DONO', [
    {
      acao: 'lead_qualificado',
      label: 'Lead qualificado',
      destino: {
        pipelineId: 'p-diretoria',
        statusKey: 'novo',
        valido: false,
        causa: 'pipeline_oculto',
        atualizadoEm: '2026-12-07T10:00:00.000Z',
      },
    },
    { acao: 'pedido_de_orcamento', label: 'Pedido de orçamento', destino: null },
  ]);

  await page.goto('/crm/configuracoes/assistente');

  const lead = page.getByRole('group', { name: 'Lead qualificado' });

  await expect(lead.getByText('Não vale')).toBeVisible();

  await expect(
    lead.getByText(
      'O funil está oculto para o operador. O Assistente só usa funil visível ao operador.',
    ),
  ).toBeVisible();

  // O pipeline salvo continua no seletor, marcado, para o dono ver o que trocar.
  await expect(lead.getByRole('combobox', { name: /Funil/ })).toContainText(
    'Diretoria (oculto ao operador)',
  );
});
