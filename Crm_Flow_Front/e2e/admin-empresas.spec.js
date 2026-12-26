import { expect, test } from '@playwright/test';

const MASTER = { id: 'm1', nome: 'Master', email: 'master@example.test', role: 'MASTER' };
const CANCELADA = {
  id: 't1',
  nome: 'Clínica Ágil',
  subdomain: 'clinica-agil',
  status: 'cancelado',
  modulosContratados: ['crm'],
  featuresAtivas: [],
  origemCobranca: 'manual',
  fusoHorario: 'America/Sao_Paulo',
  trialAte: null,
  limiteEmailsDia: 200,
  criadoEm: '2026-11-01T12:00:00.000Z',
  statusAlteradoEm: '2026-11-10T12:00:00.000Z',
};
const MUDANCA = {
  trialDias: 14,
  avisoDias: 3,
  motivo: 'Ajuste combinado com o comercial',
  autorId: 'm1',
  autorEmail: null,
  criadoEm: '2026-12-20T15:00:00.000Z',
};
const EMPRESA = '/admin/tenants/t1';
const MOTIVO = 'Pedido do cliente por e-mail';
const erro = (status, code, message, fields) => ({
  status,
  json: { statusCode: status, error: { code, message, fields } },
});

/** API em memória. `respostas`: por `MÉTODO caminho`; uma função recebe a vez. */
async function mockApi(page, respostas = {}) {
  const chamadas = [];
  const fixas = {
    'GET /auth/session': { accessToken: 'token', user: MASTER },
    'GET /me': { user: MASTER },
    'GET /admin/modules': [{ key: 'crm', name: 'CRM', requer: [] }],
    [`GET ${EMPRESA}`]: CANCELADA,
    'GET /admin/tenants': [CANCELADA],
    'GET /admin/trial': { trialDias: 14, avisoDias: 3, historico: [] },
  };

  await page.route('**/api/**', (route) => {
    const requisicao = route.request();
    const url = new URL(requisicao.url());
    const chave = `${requisicao.method()} ${url.pathname.replace(/^\/api/, '')}`;

    if (chave.endsWith('/auth/session') && url.searchParams.get('scope') !== 'admin') {
      return route.fulfill({ json: { accessToken: null, user: null } });
    }

    chamadas.push({
      chave,
      corpo: requisicao.postDataJSON(),
      tipo: requisicao.headers()['content-type'],
    });

    const propria = respostas[chave];
    const vez = chamadas.filter((c) => c.chave === chave).length;
    const resposta = typeof propria === 'function' ? propria(vez) : propria;

    return route.fulfill(resposta ?? { json: fixas[chave] ?? [] });
  });

  return (chave) => chamadas.filter((c) => c.chave === chave);
}

async function abrirExclusao(page) {
  await page.goto(EMPRESA);
  await page.getByRole('button', { name: 'Excluir tenant' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Excluir tenant' });

  await expect(dialogo).toBeVisible();

  return {
    dialogo,
    nome: dialogo.getByLabel(/^Digite Clínica Ágil/),
    motivo: dialogo.getByLabel('Motivo'),
    excluir: dialogo.getByRole('button', { name: 'Excluir tenant' }),
  };
}

test('exclusão: o nome errado não sai da tela; o certo vai no corpo com o motivo', async ({
  page,
}) => {
  const pedidos = await mockApi(page, { [`DELETE ${EMPRESA}`]: { status: 204, body: '' } });
  const { dialogo, nome, motivo, excluir } = await abrirExclusao(page);

  await nome.fill('clinica agil');
  await motivo.fill('curto');
  await excluir.click();
  await expect(dialogo.getByText(/^Digite o nome da empresa exatamente/)).toBeVisible();
  await expect(nome).toBeFocused();
  await expect(nome).toHaveAttribute('aria-invalid', 'true');
  await expect(motivo).toHaveAttribute('aria-invalid', 'true');
  expect(pedidos(`DELETE ${EMPRESA}`)).toEqual([]);

  await nome.fill('Clínica Ágil');
  await motivo.fill(MOTIVO);
  await excluir.click();
  await expect(page).toHaveURL(/\/admin\/tenants$/);

  const [pedido, ...outros] = pedidos(`DELETE ${EMPRESA}`);

  expect(outros).toEqual([]);
  expect(pedido.corpo).toEqual({ confirmacaoNome: 'Clínica Ágil', motivo: MOTIVO });
  expect(pedido.tipo).toContain('application/json');
});

test('exclusão: 400 aparece nos campos; 409 de status mostra a mensagem', async ({ page }) => {
  const naoCancelada = 'Cancele a empresa antes de excluir';

  await mockApi(page, {
    [`DELETE ${EMPRESA}`]: (vez) =>
      vez === 1
        ? erro(400, 'VALIDATION_ERROR', 'Dados inválidos', {
            confirmacaoNome: ['O nome mudou no cadastro'],
            motivo: ['Texto inválido'],
          })
        : erro(409, 'RESOURCE_CONFLICT', naoCancelada, { status: [naoCancelada] }),
  });

  const { dialogo, nome, motivo, excluir } = await abrirExclusao(page);

  await nome.fill('Clínica Ágil');
  await motivo.fill(MOTIVO);
  await excluir.click();
  await expect(dialogo.getByText('O nome mudou no cadastro')).toBeVisible();
  await expect(dialogo.getByText('Texto inválido')).toBeVisible();
  await expect(dialogo.getByText('Dados inválidos')).toHaveCount(0);

  await excluir.click();
  await expect(dialogo.getByRole('alert')).toContainText(naoCancelada);
  await expect(dialogo).toBeVisible();
  await expect(nome).toHaveValue('Clínica Ágil');
});

test('exclusão: empresa não cancelada não oferece a ação', async ({ page }) => {
  await mockApi(page, { [`GET ${EMPRESA}`]: { json: { ...CANCELADA, status: 'active' } } });
  await page.goto(EMPRESA);
  await expect(page.getByText(/^Só uma empresa cancelada pode ser excluída/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Excluir tenant' })).toHaveCount(0);
});

test('histórico: a exclusão tem nome legível', async ({ page }) => {
  await mockApi(page, {
    [`GET ${EMPRESA}/alteracoes`]: {
      json: [
        {
          ...MUDANCA,
          id: 'h1',
          campo: 'exclusao',
          de: 'cancelado',
          para: 'excluida',
          motivo: MOTIVO,
        },
      ],
    },
  });

  await page.goto(`${EMPRESA}?aba=historico`);
  await expect(page.getByText('Exclusão da empresa')).toBeVisible();
  await expect(page.getByText('Excluída', { exact: true })).toBeVisible();
});

test('trial: aviso igual à duração é recusado; salvar atualiza o histórico', async ({ page }) => {
  const pedidos = await mockApi(page, {
    'PUT /admin/trial': (vez) =>
      vez === 1
        ? erro(400, 'VALIDATION_ERROR', 'Dados inválidos', { trialDias: ['Recusado pela API'] })
        : {
            json: {
              trialDias: 7,
              avisoDias: 6,
              historico: [{ ...MUDANCA, trialDias: 7, avisoDias: 6, motivo: MOTIVO }],
            },
          },
  });

  await page.goto('/admin/trial');

  const duracao = page.getByLabel('Duração do trial (dias)');
  const aviso = page.getByLabel('Avisar quantos dias antes do fim');
  const salvar = page.getByRole('button', { name: 'Salvar padrão' });

  await expect(duracao).toHaveValue('14');
  await expect(aviso).toHaveValue('3');
  await expect(page.getByText(/Vale só para empresas criadas depois/)).toBeVisible();
  await expect(page.getByText(/Vale para todas as empresas em trial/)).toBeVisible();
  await expect(page.getByText('Ninguém mudou o padrão ainda')).toBeVisible();
  await expect(salvar).toBeDisabled();

  await duracao.fill('7');
  await aviso.fill('7');
  await page.getByLabel('Motivo').fill(MOTIVO);
  await salvar.click();
  await expect(page.getByText('O aviso precisa ser menor que a duração do trial.')).toBeVisible();
  await expect(aviso).toBeFocused();
  expect(pedidos('PUT /admin/trial')).toEqual([]);

  await aviso.fill('6');
  await salvar.click();
  await expect(page.getByText('Recusado pela API')).toBeVisible();
  await expect(duracao).toHaveAttribute('aria-invalid', 'true');

  await salvar.click();
  await expect(page.getByText('Padrão do trial alterado.')).toBeVisible();
  await expect(page.getByRole('row', { name: /7 dias.*6 dias/ })).toContainText(MOTIVO);
  await expect(page.getByLabel('Motivo')).toHaveValue('');
  await expect(salvar).toBeDisabled();

  expect(pedidos('PUT /admin/trial').at(-1).corpo).toEqual({
    trialDias: 7,
    avisoDias: 6,
    motivo: MOTIVO,
  });
});
