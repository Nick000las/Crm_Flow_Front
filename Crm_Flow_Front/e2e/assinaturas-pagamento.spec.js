import { expect, test } from '@playwright/test';

const COBRANCA = {
  id: 'b1',
  tipo: 'periodo',
  periodoInicio: '2026-04-10',
  periodoFim: '2026-05-10',
  vencimento: '2026-04-10',
  vencimentoOriginal: null,
  adiavelAte: '2099-06-09',
  valorCentavos: 15000,
  descontoCentavos: 0,
  aPagarCentavos: 15000,
  reembolsadoCentavos: 0,
  reembolsos: [],
  estado: 'aberta',
  pagamento: null,
  criadaEm: '2026-04-10T12:00:00.000Z',
  itens: [{ tipo: 'plano', descricao: 'Básico', quantidade: 1, valorCentavos: 15000 }],
};
const PAGA = {
  ...COBRANCA,
  id: 'b2',
  estado: 'paga',
  adiavelAte: null,
  pagamento: {
    pagoEm: '2026-03-11',
    forma: 'transferencia',
    observacao: 'Pago no balcão',
    registradoEm: '2026-03-11T14:03:00.000Z',
  },
};
const ASSINATURA = {
  id: 's1',
  cliente: { id: 'c1', nome: 'Estúdio Exemplo' },
  situacao: 'inadimplente',
  plano: { id: 'p1', versaoId: 'p1-v1', numero: 1, nome: 'Básico' },
  ciclo: 'mensal',
  addons: [],
  valorCentavos: 15000,
  trialAte: null,
  periodo: { inicio: '2026-04-10', renovaEm: '2026-05-10' },
  diaVencimento: 10,
  ajusteCentavos: 0,
  emAbertoCentavos: 15000,
  inadimplenteDesde: '2026-04-14',
  suspensaEm: null,
  suspensaPor: null,
  cupom: null,
  troca: null,
  pausa: null,
  cancelamento: null,
  canceladaEm: null,
  criadaEm: '2026-04-10T12:00:00.000Z',
  proximaCobranca: null,
};
const SUSPENSA = {
  ...ASSINATURA,
  situacao: 'suspensa',
  suspensaEm: '2026-04-27T11:00:00.000Z',
  suspensaPor: 'regua',
};
const EM_DIA = {
  ...ASSINATURA,
  situacao: 'ativa',
  emAbertoCentavos: 0,
  inadimplenteDesde: null,
};
const DETALHE = '/assinaturas/assinaturas/s1';
const PAGAR = `${DETALHE}/cobrancas/b1/pagamento`;
const pagina = (itens) => ({ itens, total: itens.length, page: 1, perPage: 25 });
const erro = (status, code, message, fields, details) => ({
  status,
  json: { statusCode: status, error: { code, message, fields, details } },
});

/** API em memória. `respostas`: por `MÉTODO caminho`, no lugar da padrão. */
async function mockApi(page, { role = 'DONO', assinatura = ASSINATURA, respostas = {} } = {}) {
  const user = {
    id: 'u1',
    nome: 'Maria Silva',
    email: 'maria@example.test',
    role,
    tenantId: 't1',
    modulosAtivos: ['crm', 'assinaturas'],
    featuresAtivas: [],
  };
  const chamadas = [];
  let regra = null;

  await page.route('**/api/**', (route) => {
    const requisicao = route.request();
    const url = new URL(requisicao.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = requisicao.method();
    const corpo = requisicao.postDataJSON?.() ?? null;
    const ok = (json) => route.fulfill({ status: 200, json });

    chamadas.push({ metodo, path, corpo, busca: decodeURIComponent(url.search) });

    if (respostas[`${metodo} ${path}`]) {
      return route.fulfill(respostas[`${metodo} ${path}`]);
    }

    switch (`${metodo} ${path}`) {
      case 'GET /auth/session':
        return ok(
          url.searchParams.get('scope') === 'admin'
            ? { accessToken: null, user: null }
            : { accessToken: 'token', user },
        );
      case 'GET /me':
      case 'GET /auth/me':
        return ok(user);
      case 'GET /notificacoes':
        return ok({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 });
      case 'GET /assinaturas/opcoes':
        return ok({
          formasPagamento: ['pix'],
          formasDoPagamento: ['pix', 'boleto', 'transferencia', 'cartao', 'outro'],
          ciclos: ['mensal', 'anual'],
          situacoesDaAssinatura: ['trial', 'ativa', 'inadimplente', 'suspensa', 'cancelada'],
          permissoes: { editarAssinatura: role === 'DONO' },
        });
      case 'GET /assinaturas/assinaturas':
        return ok(pagina([assinatura]));
      case `GET ${DETALHE}`:
        return ok(assinatura);
      case `GET ${DETALHE}/cobrancas`:
        return ok(pagina([COBRANCA, PAGA]));
      case `GET ${DETALHE}/eventos`:
        return ok(
          pagina([
            {
              id: '1',
              tipo: 'aviso_enviado',
              dados: { atraso: 3, destinatarios: 2 },
              autor: null,
              criadoEm: '2026-04-13T12:00:00.000Z',
            },
          ]),
        );
      case `POST ${PAGAR}`:
        return ok(EM_DIA);
      case 'GET /regras':
        return ok(regra && url.searchParams.get('tipo') === regra.tipo ? [regra] : []);

      case 'POST /regras':
        regra = { id: 'r1', ...corpo, dados: undefined, rascunho: corpo.dados, versaoAtiva: null };

        return ok(regra);
      case 'GET /regras/r1/previa':
        return ok({
          sensivel: true,
          texto: 'O cliente é avisado por e-mail no vencimento.',
          exemplo: {
            vencimento: '2027-04-10',
            avisos: ['2027-04-10', '2027-04-13'],
            inadimplenteEm: '2027-04-14',
            suspensaEm: null,
          },
          previaHash: 'hash-1',
        });

      case 'POST /regras/r1/ativar':
        regra = { ...regra, rascunho: null, versaoAtiva: 1 };

        return ok(regra);
      default:
        return ok([]);
    }
  });

  return chamadas;
}

const corpos = (chamadas, metodo, path) =>
  chamadas.filter((item) => item.metodo === metodo && item.path === path).map((c) => c.corpo);
const botao = (page, name) => page.getByRole('button', { name });

test('lista: selo, valor em aberto e os atalhos de filtro', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/assinaturas/assinaturas');

  const tabela = page.getByRole('table');

  await expect(tabela.getByText('Inadimplente', { exact: true })).toBeVisible();
  await expect(tabela.getByRole('columnheader', { name: 'Em aberto' })).toBeVisible();
  await expect(tabela.getByText(/^R\$\s150,00$/)).toBeVisible();

  await botao(page, 'Suspensas').click();
  await expect.poll(() => chamadas.at(-1).busca).toContain('situacao=suspensa');
  await expect(botao(page, 'Suspensas')).toHaveAttribute('aria-pressed', 'true');
  await botao(page, 'Suspensas').click();
  await expect(page).not.toHaveURL(/situacao/);
});

test('pagar: mostra o total, confere a tela, manda sem valor e usa a resposta', async ({
  page,
}) => {
  const chamadas = await mockApi(page);

  await page.goto(DETALHE);
  await expect(page.getByText('Em atraso desde 14/04/2026.')).toBeVisible();
  await expect(botao(page, 'Pausar')).toHaveCount(0);
  await expect(botao(page, 'Trocar plano')).toBeVisible();
  // Só na que está em aberto.
  await expect(botao(page, /^Registrar pagamento/)).toHaveCount(1);
  await botao(page, /^Registrar pagamento/).click();

  const dialog = page.getByRole('dialog');

  await expect(dialog.getByText(/^R\$\s150,00$/)).toBeVisible();
  await expect(dialog.getByLabel(/valor/i)).toHaveCount(0);

  await dialog.getByLabel('Pago em').fill('2099-01-01');
  await dialog.getByRole('button', { name: 'Confirmar pagamento' }).click();
  await expect(dialog.getByText('não pode estar no futuro')).toBeVisible();
  await expect(dialog.getByText('Escolha a forma de pagamento.')).toBeVisible();
  expect(corpos(chamadas, 'POST', PAGAR)).toEqual([]);

  await dialog.getByLabel('Pago em').fill('2026-04-12');
  await dialog.getByRole('combobox', { name: 'Forma' }).click();
  await page.getByRole('option', { name: 'Transferência' }).click();
  await dialog.getByRole('button', { name: 'Confirmar pagamento' }).click();

  await expect(page.getByText('Pagamento registrado.', { exact: true })).toBeVisible();
  await expect(page.getByText('Em atraso desde', { exact: false })).toHaveCount(0);

  expect(corpos(chamadas, 'POST', PAGAR)).toEqual([
    { pagoEm: '2026-04-12', forma: 'transferencia' },
  ]);
});

for (const [caso, resposta, texto] of [
  [
    '400 no dia',
    erro(400, 'VALIDATION_ERROR', 'Dados inválidos', { pagoEm: ['Dia recusado'] }),
    'Dia recusado',
  ],
  [
    '409 na cobrança',
    erro(409, 'RESOURCE_CONFLICT', 'Esta cobrança não está em aberto', {
      cobranca: ['Esta cobrança não está em aberto'],
    }),
    'Esta cobrança não está em aberto',
  ],
  ['404', erro(404, 'RESOURCE_NOT_FOUND', 'Cobrança não encontrada'), 'Cobrança não encontrada'],
  ['403', erro(403, 'FORBIDDEN', 'Sem permissão'), 'Sem permissão'],
]) {
  test(`pagar: ${caso} aparece no diálogo e a assinatura é relida`, async ({ page }) => {
    const chamadas = await mockApi(page, { respostas: { [`POST ${PAGAR}`]: resposta } });
    const leituras = () => chamadas.filter((c) => c.metodo === 'GET' && c.path === DETALHE).length;

    await page.goto(DETALHE);
    await botao(page, /^Registrar pagamento/).click();

    const dialog = page.getByRole('dialog');

    await dialog.getByRole('combobox', { name: 'Forma' }).click();
    await page.getByRole('option', { name: 'Pix' }).click();

    const antes = leituras();

    await dialog.getByRole('button', { name: 'Confirmar pagamento' }).click();
    await expect(dialog.getByText(texto).first()).toBeVisible();
    await expect.poll(leituras).toBeGreaterThan(antes);
  });
}

test('suspensa pelo MASTER: pagar não promete a volta', async ({ page }) => {
  await mockApi(page, {
    assinatura: {
      ...SUSPENSA,
      pausa: { em: null, voltaEm: null },
      cancelamento: { em: '2026-05-10', motivo: 'Fechou' },
    },
    respostas: {
      [`POST ${PAGAR}`]: { json: { ...SUSPENSA, inadimplenteDesde: null, suspensaPor: 'master' } },
    },
  });

  await page.goto(DETALHE);
  await expect(page.getByText(/^Suspensa desde/)).toBeVisible();
  await expect(page.getByText('Volta quando não houver mais nada vencido.')).toBeVisible();
  await expect(page.getByText('Próximo período')).toHaveCount(0);
  await expect(botao(page, /^(Trocar plano|Pausar|Retomar|Desfazer pausa)/)).toHaveCount(0);
  // O selo é "suspensa", mas o cancelamento está agendado.
  await expect(botao(page, 'Desfazer cancelamento')).toBeVisible();

  await botao(page, /^Registrar pagamento/).click();
  await page.getByRole('dialog').getByRole('combobox', { name: 'Forma' }).click();
  await page.getByRole('option', { name: 'Pix' }).click();
  await botao(page, 'Confirmar pagamento').click();

  await expect(
    page.getByText(
      'Pagamento registrado. A empresa foi suspensa pela Matiz e só volta pelo painel do MASTER.',
    ),
  ).toBeVisible();
});

test('cancelar a suspensa vale na hora, e avisa do acesso e dos 30 dias', async ({ page }) => {
  await mockApi(page, { assinatura: SUSPENSA });
  await page.goto(DETALHE);
  await botao(page, 'Cancelar').click();

  const dialog = page.getByRole('dialog');

  await expect(dialog.getByText(/perde o acesso.*30 dias para exportar/)).toBeVisible();
  await expect(dialog.getByText(/^Vale agora/)).toBeVisible();
  await expect(dialog.getByRole('combobox', { name: 'Quando' })).toHaveCount(0);
});

test('OPERADOR vê o pagamento e o histórico, sem poder registrar', async ({ page }) => {
  await mockApi(page, { role: 'OPERADOR' });
  await page.goto(DETALHE);
  await page.getByText('Paga', { exact: true }).click();
  await expect(page.getByText('Pago em 11/03/2026 · Transferência')).toBeVisible();
  await expect(botao(page, /^Registrar pagamento/)).toHaveCount(0);
  await page.getByRole('tab', { name: 'Histórico' }).click();
  await expect(page.getByText('3 dias de atraso · 2 destinatários')).toBeVisible();
});

test('régua: desligada, configura, vê a prévia e liga; sem suspender, vai null', async ({
  page,
}) => {
  const chamadas = await mockApi(page);

  await page.goto('/assinaturas/regras');
  await expect(page.getByText('Régua desligada')).toBeVisible();
  await botao(page, 'Configurar a régua').click();

  const dialog = page.getByRole('dialog');

  await dialog.getByLabel('Suspender com quantos dias de atraso').fill('7');
  await dialog.getByRole('button', { name: 'Salvar e ver prévia' }).click();

  await expect(
    dialog.getByText('depois da carência e do último aviso', { exact: false }),
  ).toBeVisible();

  expect(corpos(chamadas, 'POST', '/regras')).toEqual([]);

  await dialog.getByRole('combobox', { name: 'O que fazer' }).click();
  await page.getByRole('option', { name: 'Avisar e marcar como inadimplente' }).click();
  await expect(dialog.getByLabel('Suspender com quantos dias de atraso')).toHaveCount(0);
  await dialog.getByLabel('Avisar por e-mail em').fill('3, 0');
  await dialog.getByRole('button', { name: 'Salvar e ver prévia' }).click();
  await expect(page.getByText('10/04/2027, 13/04/2027')).toBeVisible();
  await botao(page, 'Confirmar e ativar').click();
  await expect(page.getByText('Régua ligada')).toBeVisible();

  expect(corpos(chamadas, 'POST', '/regras')).toEqual([
    {
      tipo: 'assinaturas.regua',
      nome: 'Atraso e suspensão',
      dados: {
        carenciaDias: 3,
        avisos: [0, 3],
        acaoFinal: 'marcar',
        suspensaoDias: null,
        horaDosAvisos: 8,
      },
    },
  ]);

  expect(corpos(chamadas, 'POST', '/regras/r1/ativar')).toEqual([{ previaHash: 'hash-1' }]);
});

test('régua: o erro da API aparece no campo', async ({ page }) => {
  await mockApi(page, {
    respostas: {
      'POST /regras': erro(400, 'VALIDATION_ERROR', 'Dados inválidos', {
        'dados.suspensaoDias': ['Recusado pela API'],
      }),
    },
  });

  await page.goto('/assinaturas/regras');
  await botao(page, 'Configurar a régua').click();
  await botao(page, 'Salvar e ver prévia').click();
  await expect(page.getByText('Recusado pela API').first()).toBeVisible();
  await expect(page.getByLabel('Suspender com quantos dias de atraso')).toBeFocused();
});

test('MASTER: o 409 oferece as cobranças, e escolher preenche; o autor automático é Sistema', async ({
  page,
}) => {
  const user = { id: 'm1', nome: 'Master', email: 'm@example.test', role: 'MASTER' };
  const enviados = [];

  await page.route('**/api/**', (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api/, '');

    if (route.request().method() === 'POST' && path === '/admin/tenants/t9/pagamentos') {
      enviados.push(route.request().postDataJSON());

      if (enviados.length === 1) {
        return route.fulfill(
          erro(
            409,
            'RESOURCE_CONFLICT',
            'Precisa ser uma cobrança em aberto',
            { valorCentavos: ['Precisa ser uma cobrança em aberto'] },
            { cobrancas: [{ id: 'b1', valorCentavos: 123456, vencimento: '2026-04-10' }] },
          ),
        );
      }

      return enviados.length === 2
        ? route.fulfill(
            erro(409, 'DUPLICATE_WARNING', 'Pode ser repetido', undefined, { duplicados: [] }),
          )
        : route.fulfill({ status: 201, json: {} });
    }

    const respostas = {
      '/auth/session':
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: 'token', user }
          : { accessToken: null, user: null },
      '/me': user,
      '/auth/me': user,
      '/health': { status: 'ok', service: 'api', uptimeSeconds: 1, modules: ['crm'] },
      '/admin/tenants/t9': {
        id: 't9',
        nome: 'Empresa',
        subdomain: 'acme',
        status: 'suspenso',
        modulosContratados: ['crm'],
        features: [],
      },
      '/admin/tenants/t9/alteracoes': [
        {
          id: 'x1',
          campo: 'status',
          de: 'active',
          para: 'suspenso',
          motivo: 'Fim da régua',
          autorId: null,
          autorEmail: 'sistema',
          criadoEm: '2026-04-27T11:00:00.000Z',
        },
      ],
    };

    return route.fulfill({ status: 200, json: respostas[path] ?? [] });
  });

  await page.goto('/admin/tenants/t9?aba=pagamentos');
  await botao(page, 'Lançar pagamento').first().click();

  const dialog = page.getByRole('dialog');
  const lancar = dialog.getByRole('button', { name: 'Lançar pagamento' });

  await dialog.getByLabel('Valor').fill('100,00');
  await dialog.getByLabel('Vencimento').fill('2026-04-01');
  await lancar.click();
  await expect(dialog.getByText('Precisa ser uma cobrança em aberto')).toBeVisible();
  await dialog.getByRole('button', { name: /^Usar esta/ }).click();
  await expect(dialog.getByLabel('Valor')).toHaveValue('1234,56');
  await expect(dialog.getByLabel('Vencimento')).toHaveValue('2026-04-10');
  await expect(lancar).toBeFocused();
  // Escolher não lança.
  expect(enviados).toHaveLength(1);

  await lancar.click();
  await page.getByRole('button', { name: 'Lançar mesmo assim' }).click();
  await expect(dialog).toHaveCount(0);

  expect(enviados[2]).toMatchObject({
    valorCentavos: 123456,
    vencimento: '2026-04-10',
    ignorarDuplicados: true,
  });

  await page.getByRole('tab', { name: 'Histórico' }).click();
  await expect(page.getByRole('cell', { name: 'Sistema', exact: true })).toBeVisible();
});

test('régua antiga, sem a hora dos avisos: mostra o padrão e o reenvia', async ({ page }) => {
  const regra = {
    id: 'r9',
    tipo: 'assinaturas.regua',
    nome: 'Atraso e suspensão',
    versaoAtiva: null,
    rascunho: { carenciaDias: 3, avisos: [0, 3], acaoFinal: 'marcar', suspensaoDias: null },
  };
  let recusar = true;
  const chamadas = await mockApi(page, {
    respostas: {
      'GET /regras/r9/previa': erro(500, 'INTERNAL_ERROR', 'Falha'),
      get 'PUT /regras/r9/rascunho'() {
        return recusar
          ? erro(400, 'VALIDATION_ERROR', 'Dados inválidos', {
              'dados.horaDosAvisos': ['Recusado pela API'],
            })
          : { json: regra };
      },
    },
  });

  await page.route('**/api/regras?*', (route) =>
    route.fulfill({
      json: new URL(route.request().url()).searchParams.get('tipo') === regra.tipo ? [regra] : [],
    }),
  );

  await page.goto('/assinaturas/regras');

  const dialog = page.getByRole('dialog');
  const campo = dialog.getByLabel('Hora dos avisos');

  await botao(page.getByRole('region', { name: 'Atraso e suspensão' }), 'Editar').click();
  await expect(campo).toHaveValue('8');
  await campo.fill('21');
  await botao(dialog, 'Salvar e ver prévia').click();
  await expect(campo).toHaveAttribute('aria-invalid', 'true');
  await campo.fill('8');
  await botao(dialog, 'Salvar e ver prévia').click();
  await expect(dialog.getByText('Recusado pela API').first()).toBeVisible();
  await expect(campo).toBeFocused();

  recusar = false;
  await botao(dialog, 'Salvar e ver prévia').click();
  await expect(campo).toHaveCount(0);

  expect(corpos(chamadas, 'PUT', '/regras/r9/rascunho').at(-1).dados).toEqual({
    ...regra.rascunho,
    horaDosAvisos: 8,
  });
});
