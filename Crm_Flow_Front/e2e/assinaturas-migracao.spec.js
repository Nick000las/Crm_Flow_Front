/**
 * @file Migração de quem paga por fora (M9.8), com a API simulada: lista, prévia, confirmação, erros e
 * desfazer. O relógio do navegador fica em 10/02/2027.
 */
import { expect, test } from '@playwright/test';

const LISTA = '/assinaturas/migracao';
const DETALHE = '/assinaturas/assinaturas/s1';
const PLANO = {
  id: 'p1',
  nome: 'Básico',
  descricao: null,
  arquivado: false,
  versao: {
    id: 'p1-v1',
    numero: 1,
    mensalCentavos: 30000,
    anualCentavos: 300000,
    limites: {},
    modulos: [],
    trialDias: 0,
    diaVencimento: 10,
    formasPagamento: ['pix'],
  },
};
const PAGAMENTO = {
  valorCentavos: 25000,
  vencimento: '2027-01-31',
  pagoEm: '2027-01-30',
  forma: 'pix',
};
const ITENS = [
  {
    cliente: { id: 'c1', nome: 'Studio Alfa' },
    ultimoPagamento: PAGAMENTO,
    sugestao: {
      diaVencimento: 31,
      primeiroVencimento: { mensal: '2027-02-28', anual: '2028-01-31' },
    },
  },
  { cliente: { id: 'c2', nome: 'Studio Beta' }, ultimoPagamento: null, sugestao: null },
];
const COBRANCA = {
  tipo: 'periodo',
  periodoInicio: '2027-02-28',
  periodoFim: '2027-03-31',
  vencimento: '2027-02-28',
  valorCentavos: 30000,
  itens: [{ tipo: 'plano', descricao: 'Básico', quantidade: 1, valorCentavos: 30000 }],
};
const PREVIA = {
  previaHash: 'hash-1',
  plano: { id: 'p1', versaoId: 'p1-v1', numero: 1, nome: 'Básico' },
  ciclo: 'mensal',
  addons: [],
  valorCentavos: 30000,
  diaVencimento: 31,
  primeiraCobranca: COBRANCA,
  ultimoPagamento: PAGAMENTO,
  vencimentoJaPago: false,
};
const ASSINATURA = {
  id: 's1',
  cliente: { id: 'c1', nome: 'Studio Alfa' },
  situacao: 'ativa',
  plano: PREVIA.plano,
  ciclo: 'mensal',
  addons: [],
  valorCentavos: 30000,
  trialAte: null,
  periodo: { inicio: '2027-01-31', renovaEm: '2027-02-28' },
  diaVencimento: 31,
  ajusteCentavos: 0,
  emAbertoCentavos: 0,
  inadimplenteDesde: null,
  suspensaEm: null,
  suspensaPor: null,
  cupom: null,
  troca: null,
  pausa: null,
  cancelamento: null,
  canceladaEm: null,
  migracao: {
    em: '2027-02-10',
    primeiroVencimento: '2027-02-28',
    desfeita: false,
    podeDesfazer: true,
  },
  criadaEm: '2027-02-10T12:00:00.000Z',
  proximaCobranca: COBRANCA,
};
const DESFEITA = {
  ...ASSINATURA,
  situacao: 'cancelada',
  periodo: null,
  canceladaEm: '2027-02-10',
  cancelamento: { em: '2027-02-10', motivo: 'Cliente errado' },
  proximaCobranca: null,
  migracao: { ...ASSINATURA.migracao, desfeita: true, podeDesfazer: false },
};
const pagina = (itens) => ({ itens, total: itens.length, page: 1, perPage: 25 });
const erro = (status, message, fields) => ({
  status,
  json: {
    statusCode: status,
    error: {
      code: status === 409 ? 'RESOURCE_CONFLICT' : 'VALIDATION_ERROR',
      message,
      fields,
    },
  },
});

/** `respostas`: por `MÉTODO caminho`, no lugar da padrão; função recebe a vez (1, 2…). */
async function mockApi(page, { role = 'DONO', respostas = {}, assinatura = ASSINATURA } = {}) {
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
  let atual = assinatura;

  await page.clock.setFixedTime(new Date('2027-02-10T15:00:00Z'));

  await page.route('**/api/**', (route) => {
    const requisicao = route.request();
    const url = new URL(requisicao.url());
    const path = url.pathname.replace(/^\/api/, '');
    const chave = `${requisicao.method()} ${path}`;

    chamadas.push({ chave, busca: url.search, corpo: requisicao.postDataJSON?.() ?? null });

    const propria = respostas[chave];
    const vez = chamadas.filter((chamada) => chamada.chave === chave).length;
    const resposta = typeof propria === 'function' ? propria(vez) : propria;

    if (resposta) {
      return route.fulfill(resposta);
    }

    if (chave === `POST ${DETALHE}/migracao/desfazer`) {
      atual = DESFEITA;
    }

    const fixas = {
      'GET /auth/session':
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'token', user },
      'GET /me': user,
      'GET /auth/me': user,
      'GET /notificacoes': { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 },
      'GET /assinaturas/opcoes': {
        formasPagamento: ['pix'],
        formasDoPagamento: ['pix'],
        ciclos: ['mensal', 'anual'],
        permissoes: { editarAssinatura: role === 'DONO' },
      },
      'GET /assinaturas/planos': [PLANO],
      'GET /assinaturas/addons': [],
      'GET /assinaturas/cupons': pagina([]),
      'GET /assinaturas/assinaturas': pagina([atual]),
      [`GET ${LISTA}`]: pagina(
        ITENS.filter(({ cliente }) =>
          cliente.nome.toLowerCase().includes((url.searchParams.get('busca') ?? '').toLowerCase()),
        ),
      ),
      [`POST ${LISTA}/previa`]: PREVIA,
      [`POST ${LISTA}`]: atual,
      [`GET ${DETALHE}`]: atual,
      [`POST ${DETALHE}/migracao/desfazer`]: atual,
      [`GET ${DETALHE}/cobrancas`]: pagina([]),
      [`GET ${DETALHE}/eventos`]: pagina([
        {
          id: 'v1',
          tipo: 'migrada',
          dados: { plano: 'Básico', ciclo: 'mensal', primeiroVencimento: '2027-02-28' },
          autor: { nome: 'Maria Silva' },
          criadoEm: '2027-02-10T12:00:00.000Z',
        },
      ]),
      'GET /assinaturas/clientes/c1': {
        id: 'c1',
        nome: 'Studio Alfa',
        endereco: {},
        faltando: [],
        empresa: { id: 'e1', status: 'active', trialAte: null },
      },
    };

    return route.fulfill({ json: fixas[chave] ?? [] });
  });

  return {
    chamadas,
    corpos: (chave) => chamadas.filter((c) => c.chave === chave).map(({ corpo }) => corpo),
  };
}

async function abrir(page, nome = 'Studio Alfa') {
  await page.goto(LISTA);
  await page.getByRole('button', { name: `Migrar: ${nome}` }).click();

  const dialog = page.getByRole('dialog');

  await dialog.getByRole('combobox', { name: 'Plano' }).click();
  await page.getByRole('option', { name: /^Básico/ }).click();

  return dialog;
}

const verPrevia = (dialog) => dialog.getByRole('button', { name: 'Ver prévia' }).click();
const confirmar = (dialog) => dialog.getByRole('button', { name: 'Migrar', exact: true }).click();

test('lista: último pagamento, sugestão, sem sugestão e a busca na API', async ({ page }) => {
  const { chamadas } = await mockApi(page);

  await page.goto(LISTA);

  const linhas = page.getByRole('table', { name: 'Clientes a migrar' }).getByRole('row');

  await expect(linhas.nth(1)).toContainText(/R\$\s250,00/);
  await expect(linhas.nth(1)).toContainText('Vencimento 31/01/2027 · pago em 30/01/2027 · Pix');
  await expect(linhas.nth(1)).toContainText('28/02/2027');
  await expect(linhas.nth(1)).toContainText('No plano anual, 31/01/2028');
  await expect(linhas.nth(2)).toContainText('Nenhum registrado');
  await expect(linhas.nth(2)).toContainText('Sem sugestão');
  await expect(page.getByText(/O sistema não avisa o cliente/)).toBeVisible();

  await page.getByLabel('Buscar cliente').fill('beta');
  await expect(linhas).toHaveCount(2);
  expect(chamadas.at(-1).busca).toBe('?page=1&perPage=25&busca=beta');
  await page.getByLabel('Buscar cliente').fill('nada');
  await expect(page.getByText('Nenhum cliente encontrado')).toBeVisible();
});

test('OPERADOR vê a lista e o detalhe, sem ações', async ({ page }) => {
  await mockApi(page, { role: 'OPERADOR' });
  await page.goto(LISTA);
  await expect(page.getByRole('link', { name: 'Studio Alfa' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Migrar/ })).toHaveCount(0);
  await page.goto(DETALHE);
  await expect(page.getByText('Pago por fora até 28/02/2027.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Desfazer migração' })).toHaveCount(0);
});

test('migra com a data sugerida: manda o dia do cliente e o hash da prévia', async ({ page }) => {
  const { corpos } = await mockApi(page);
  const dialog = await abrir(page);

  await expect(dialog.getByLabel('Próximo vencimento')).toHaveValue('2027-02-28');
  await verPrevia(dialog);
  await expect(dialog.getByText(/^R\$\s250,00$/)).toBeVisible();
  await expect(dialog.getByText('Todo dia 31')).toBeVisible();

  await expect(
    dialog.getByText(/O sistema não avisa o cliente.*Nada é cobrado hoje/),
  ).toBeVisible();

  await expect(dialog.getByRole('alert')).toHaveCount(0);
  await confirmar(dialog);
  await expect(page).toHaveURL(new RegExp(`${DETALHE}$`));

  const pedido = {
    clienteId: 'c1',
    planoId: 'p1',
    ciclo: 'mensal',
    addons: [],
    cupomId: null,
    primeiroVencimento: '2027-02-28',
    diaVencimento: 31,
  };

  expect(corpos(`POST ${LISTA}/previa`)).toEqual([pedido]);
  expect(corpos(`POST ${LISTA}`)).toEqual([{ ...pedido, previaHash: 'hash-1' }]);
});

test('a sugestão acompanha o ciclo; a data escolhida vai sem o dia', async ({ page }) => {
  const { corpos } = await mockApi(page);
  const dialog = await abrir(page);
  const data = dialog.getByLabel('Próximo vencimento');

  await dialog.getByRole('combobox', { name: 'Ciclo' }).click();
  await page.getByRole('option', { name: 'Anual' }).click();
  await expect(data).toHaveValue('2028-01-31');
  await data.fill('2027-03-05');

  await expect(
    dialog.getByText(/passa a vencer no dia 5\. A sugestão era 31\/01\/2028/),
  ).toBeVisible();

  await verPrevia(dialog);
  await expect(dialog.getByText('Confira antes de confirmar')).toBeVisible();

  const [corpo] = corpos(`POST ${LISTA}/previa`);

  expect(corpo).toMatchObject({ ciclo: 'anual', primeiroVencimento: '2027-03-05' });
  expect(corpo).not.toHaveProperty('diaVencimento');
});

test('sem sugestão, a data é obrigatória e tem de ser depois de hoje', async ({ page }) => {
  const { corpos } = await mockApi(page);
  const dialog = await abrir(page, 'Studio Beta');
  const data = dialog.getByLabel('Próximo vencimento');

  await expect(data).toHaveValue('');
  await verPrevia(dialog);
  await expect(dialog.getByText('Informe a data do próximo vencimento.')).toBeVisible();
  await data.fill('2027-02-10');
  await verPrevia(dialog);
  await expect(dialog.getByText('O próximo vencimento precisa ser depois de hoje.')).toBeVisible();
  expect(corpos(`POST ${LISTA}/previa`)).toEqual([]);
});

test('vencimento já pago: avisa com destaque, sem bloquear', async ({ page }) => {
  await mockApi(page, {
    respostas: { [`POST ${LISTA}/previa`]: { json: { ...PREVIA, vencimentoJaPago: true } } },
  });

  const dialog = await abrir(page);

  await verPrevia(dialog);
  await expect(dialog.getByRole('alert')).toContainText('o cliente seria cobrado de novo');
  await expect(dialog.getByRole('alert')).toContainText('100% de desconto');
  await confirmar(dialog);
  await expect(page).toHaveURL(new RegExp(`${DETALHE}$`));
});

test('409 no previaHash: calcula de novo e pede outra confirmação', async ({ page }) => {
  const { corpos } = await mockApi(page, {
    respostas: {
      [`POST ${LISTA}/previa`]: (vez) => ({ json: { ...PREVIA, previaHash: `hash-${vez}` } }),
      [`POST ${LISTA}`]: (vez) =>
        vez === 1 ? erro(409, 'Mudou', { previaHash: ['A prévia mudou'] }) : null,
    },
  });
  const dialog = await abrir(page);

  await verPrevia(dialog);
  await confirmar(dialog);
  await expect(dialog.getByRole('alert')).toContainText('nada foi gravado');
  await confirmar(dialog);
  await expect(page).toHaveURL(new RegExp(`${DETALHE}$`));

  expect(corpos(`POST ${LISTA}`).map(({ previaHash }) => previaHash)).toEqual(['hash-1', 'hash-2']);
});

for (const [campo, status, mensagem] of [
  ['primeiroVencimento', 400, 'O próximo vencimento passa de um ciclo a partir de hoje'],
  ['diaVencimento', 400, 'O dia de vencimento não combina com a data'],
  ['clienteId', 409, 'Só uma empresa ativa pode ser migrada'],
]) {
  test(`${status} em ${campo}: a mensagem aparece no formulário e a lista é relida`, async ({
    page,
  }) => {
    const { corpos } = await mockApi(page, {
      respostas: { [`POST ${LISTA}/previa`]: erro(status, mensagem, { [campo]: [mensagem] }) },
    });
    const dialog = await abrir(page);
    const antes = corpos(`GET ${LISTA}`).length;

    await verPrevia(dialog);
    await expect(dialog.getByText(mensagem).first()).toBeVisible();

    if (campo !== 'clienteId') {
      await expect(dialog.getByLabel('Próximo vencimento')).toHaveAttribute('aria-invalid', 'true');
    }

    await expect.poll(() => corpos(`GET ${LISTA}`).length).toBeGreaterThan(antes);
  });
}

test('detalhe: pago por fora, histórico e desfazer com motivo', async ({ page }) => {
  const { corpos } = await mockApi(page);
  const rota = `POST ${DETALHE}/migracao/desfazer`;

  await page.goto(DETALHE);
  await expect(page.getByText('Pago por fora até 28/02/2027.')).toBeVisible();
  await expect(page.getByText('Primeira cobrança em 28/02/2027.')).toBeVisible();
  await page.getByRole('tab', { name: 'Histórico' }).click();
  await expect(page.getByText('Migrada: já pagava por fora')).toBeVisible();
  await page.getByRole('button', { name: 'Desfazer migração' }).click();

  const dialog = page.getByRole('dialog');

  await expect(dialog.getByText(/A empresa continua ativa e volta para a lista/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Desfazer migração' }).click();
  await expect(dialog.getByText(/^Escreva o motivo/)).toBeVisible();
  expect(corpos(rota)).toEqual([]);
  await dialog.getByLabel('Motivo').fill('Cliente errado');
  await dialog.getByRole('button', { name: 'Desfazer migração' }).click();
  await expect(dialog).toHaveCount(0);
  expect(corpos(rota)).toEqual([{ motivo: 'Cliente errado' }]);
  await expect(page.getByText('Migração desfeita', { exact: true })).toBeVisible();
  await expect(page.getByText('Migração desfeita em 10/02/2027.')).toBeVisible();
  await expect(page.getByText('Cancelada', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^(Desfazer|Cancelar)/ })).toHaveCount(0);
});

for (const [campo, mensagem] of [
  ['migracao', 'A assinatura já tem cobrança: a migração não pode mais ser desfeita'],
  ['situacao', 'A empresa está suspensa. Isto só muda depois que ela for reativada'],
]) {
  test(`desfazer: 409 em ${campo} aparece no diálogo`, async ({ page }) => {
    await mockApi(page, {
      respostas: {
        [`POST ${DETALHE}/migracao/desfazer`]: erro(409, mensagem, { [campo]: [mensagem] }),
      },
    });

    await page.goto(DETALHE);
    await page.getByRole('button', { name: 'Desfazer migração' }).click();

    const dialog = page.getByRole('dialog');

    await dialog.getByLabel('Motivo').fill('Cliente errado');
    await dialog.getByRole('button', { name: 'Desfazer migração' }).click();
    await expect(dialog.getByText(mensagem).first()).toBeVisible();
  });
}

test('sem podeDesfazer e com a primeira cobrança feita, nada da migração aparece', async ({
  page,
}) => {
  await mockApi(page, {
    assinatura: {
      ...ASSINATURA,
      periodo: { inicio: '2027-02-28', renovaEm: '2027-03-31' },
      migracao: { ...ASSINATURA.migracao, podeDesfazer: false },
    },
  });

  await page.goto(DETALHE);
  await expect(page.getByRole('button', { name: 'Cancelar' })).toBeVisible();
  await expect(page.getByText(/^Pago por fora/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Desfazer migração' })).toHaveCount(0);
});

test('ficha da empresa ativa sem assinatura: oferece migrar antes de contratar', async ({
  page,
}) => {
  await mockApi(page, { assinatura: DESFEITA });
  await page.goto('/assinaturas/clientes/c1');
  await expect(page.getByRole('link', { name: 'Contratar e cobrar hoje' })).toBeVisible();
  await page.getByRole('link', { name: 'Migrar sem cobrar hoje' }).click();
  await expect(page).toHaveURL(/\/assinaturas\/migracao\?busca=Studio(\+|%20)Alfa$/);
  await expect(page.getByRole('button', { name: 'Migrar: Studio Alfa' })).toBeVisible();
});
