import { expect, test } from '@playwright/test';

const plano = (id, nome, numero, mensalCentavos) => ({
  id,
  nome,
  descricao: null,
  arquivado: false,
  versao: {
    id: `${id}-v${numero}`,
    numero,
    mensalCentavos,
    anualCentavos: null,
    limites: {},
    modulos: [],
    trialDias: 0,
    diaVencimento: 10,
    formasPagamento: ['pix'],
  },
});
const PLANOS = [plano('p1', 'Básico', 3, 10000), plano('p2', 'Profissional', 1, 24900)];
const ADDONS = [
  {
    id: 'a1',
    nome: 'Usuário extra',
    versao: {
      id: 'a1-v1',
      numero: 1,
      mensalCentavos: 2000,
      anualCentavos: null,
      quantidadeMaxima: 9,
    },
  },
];
const CUPOM = {
  id: 'k1',
  codigo: 'NATAL-15',
  descricao: null,
  tipo: 'percentual',
  percentual: 15,
  valorCentavos: null,
  duracao: 'meses',
  meses: 3,
  validoDe: null,
  validoAte: null,
  limiteUsos: 50,
  usos: 3,
  situacao: 'ativo',
};
const COBRANCA = {
  id: 'b1',
  tipo: 'periodo',
  periodoInicio: '2027-05-10',
  periodoFim: '2027-06-10',
  vencimento: '2027-05-10',
  valorCentavos: 15000,
  estado: 'aberta',
  criadaEm: '2027-04-10T12:00:00.000Z',
  itens: [
    { tipo: 'plano', descricao: 'Básico', quantidade: 1, valorCentavos: 10000 },
    { tipo: 'addon', descricao: 'Usuário extra', quantidade: 3, valorCentavos: 6000 },
    {
      tipo: 'credito',
      descricao: 'Crédito da troca de plano',
      quantidade: 1,
      valorCentavos: -1000,
    },
  ],
};
const ASSINATURA = {
  id: 's1',
  cliente: { id: 'c1', nome: 'Estúdio Exemplo' },
  situacao: 'ativa',
  plano: { id: 'p1', versaoId: 'p1-v2', numero: 2, nome: 'Básico' },
  ciclo: 'mensal',
  addons: [{ id: 'a1', versaoId: 'a1-v1', numero: 1, nome: 'Usuário extra', quantidade: 3 }],
  valorCentavos: 16000,
  trialAte: null,
  periodo: { inicio: '2027-04-10', renovaEm: '2027-05-10' },
  diaVencimento: 10,
  ajusteCentavos: -1000,
  cupom: null,
  troca: null,
  pausa: null,
  cancelamento: null,
  canceladaEm: null,
  criadaEm: '2027-04-10T12:00:00.000Z',
  proximaCobranca: COBRANCA,
};
const CLIENTE = {
  id: 'c1',
  nome: 'Estúdio Exemplo',
  endereco: {},
  faltando: [],
  empresa: { id: 'e1', status: 'trial', trialAte: '2027-01-05T02:59:59.999Z' },
};
const PREVIA = {
  previaHash: 'hash-1',
  plano: { id: 'p2', versaoId: 'p2-v1', numero: 1, nome: 'Profissional' },
  ciclo: 'mensal',
  addons: [],
  valorCentavos: 24900,
  cobrancas: [],
  proximaCobranca: COBRANCA,
};
const REGRA = { id: 'r1', tipo: 'assinaturas.ciclo', nome: 'Troca de plano e cancelamento' };

const erro = (status, code, message, fields) => ({
  status,
  json: { statusCode: status, error: { code, message, fields } },
});
const pagina = (itens) => ({ itens, total: itens.length, page: 1, perPage: 25 });

/** API em memória. `respostas`: por `MÉTODO caminho`, no lugar da padrão; função recebe a vez (1, 2…). */
async function mockApi(
  page,
  { role = 'DONO', assinatura: inicial = ASSINATURA, lista, respostas = {}, impersonacao } = {},
) {
  const user = {
    id: 'u1',
    nome: 'Maria Silva',
    email: 'maria@example.test',
    role,
    tenantId: 't1',
    modulosAtivos: ['crm', 'assinaturas'],
    featuresAtivas: [],
    ...(impersonacao && { impersonacao }),
  };
  const chamadas = [];
  let assinatura = inicial;
  let regra = null;
  const mudar = (parcial) => (assinatura = { ...assinatura, ...parcial });
  const S1 = '/assinaturas/assinaturas/s1';

  await page.route('**/api/**', async (route) => {
    const requisicao = route.request();
    const url = new URL(requisicao.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = requisicao.method();
    const corpo = requisicao.postDataJSON?.() ?? null;
    const ok = (json) => route.fulfill({ status: 200, json });

    chamadas.push({ metodo, path, corpo, busca: decodeURIComponent(url.search) });

    const propria = respostas[`${metodo} ${path}`];
    const vez = chamadas.filter((c) => c.metodo === metodo && c.path === path).length;
    const resposta = typeof propria === 'function' ? propria(vez) : propria;

    if (resposta) {
      return route.fulfill(resposta);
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
          limites: [],
          formasPagamento: ['pix'],
          modulos: [],
          tiposDeCupom: ['percentual', 'fixo'],
          duracoesDoCupom: ['uma_vez', 'meses', 'sempre'],
          ciclos: ['mensal', 'anual'],
          situacoesDaAssinatura: [
            'trial',
            'ativa',
            'pausada',
            'cancelada',
            'cancelamento_agendado',
          ],
          permissoes: {
            editarCliente: !impersonacao,
            editarCatalogo: role === 'DONO' && !impersonacao,
            editarAssinatura: role === 'DONO' && !impersonacao,
          },
        });
      case 'GET /assinaturas/clientes':
        return ok(pagina([CLIENTE]));
      case 'GET /assinaturas/clientes/c1':
        return ok(CLIENTE);
      case 'GET /assinaturas/planos':
        return ok(PLANOS);
      case 'GET /assinaturas/addons':
        return ok(ADDONS);
      case 'GET /assinaturas/cupons':
        return ok(
          pagina(
            [CUPOM, { ...CUPOM, id: 'k2', codigo: 'GASTO', situacao: 'esgotado' }].filter(
              ({ situacao }) => situacao === (url.searchParams.get('situacao') ?? situacao),
            ),
          ),
        );
      case 'GET /assinaturas/assinaturas':
        return ok(pagina(lista ?? [assinatura]));
      case 'POST /assinaturas/assinaturas/previa':
        return ok({ ...PREVIA, trialAte: '2027-04-23' });
      case 'POST /assinaturas/assinaturas':
        return route.fulfill({ status: 201, json: assinatura });
      case `GET ${S1}`:
        return ok(assinatura);
      case `GET ${S1}/cobrancas`:
        return ok(
          pagina([COBRANCA, { ...COBRANCA, id: 'b2', valorCentavos: 0, estado: 'quitada' }]),
        );
      case `GET ${S1}/eventos`:
        return ok(
          pagina([
            {
              id: '2',
              tipo: 'renovada',
              dados: { periodoInicio: '2027-04-10' },
              autor: null,
              criadoEm: '2027-04-10T12:00:00.000Z',
            },
          ]),
        );
      case `POST ${S1}/troca/previa`:
        return ok({
          ...PREVIA,
          efeito: 'imediato',
          valeEm: '2027-04-20',
          rateioCentavos: 5000,
        });
      case `POST ${S1}/troca`:
        return ok(mudar({ troca: { ...PREVIA, em: '2027-05-10' } }));
      case `DELETE ${S1}/troca`:
        return ok(mudar({ troca: null }));
      case `PUT ${S1}/cupom`:
        return ok(mudar({ cupom: CUPOM }));
      case `DELETE ${S1}/cupom`:
        return ok(mudar({ cupom: null }));
      case `POST ${S1}/pausa`:
        return ok(mudar({ pausa: { em: '2027-05-10', voltaEm: corpo.voltaEm ?? null } }));
      case `DELETE ${S1}/pausa`:
        return ok(mudar({ pausa: null, situacao: 'ativa' }));
      case `POST ${S1}/cancelamento`:
        return ok(
          mudar({
            situacao: 'cancelamento_agendado',
            cancelamento: { em: '2027-05-10', motivo: corpo.motivo },
          }),
        );
      case `DELETE ${S1}/cancelamento`:
        return ok(mudar({ situacao: 'ativa', cancelamento: null }));
      case 'GET /regras':
        return ok(regra && url.searchParams.get('tipo') === regra.tipo ? [regra] : []);

      case 'POST /regras':
        regra = { ...REGRA, rascunho: corpo.dados, versaoAtiva: null };

        return ok(regra);
      case 'GET /regras/r1/previa':
        return ok({
          sensivel: true,
          texto: 'Trocar para um plano mais caro vale na próxima renovação.',
          exemplo: {
            subir: {
              deCentavos: 10000,
              paraCentavos: 20000,
              efeito: 'fim_do_ciclo',
              rateioCentavos: 0,
            },
            descer: {
              deCentavos: 20000,
              paraCentavos: 10000,
              efeito: 'imediato',
              rateioCentavos: -5000,
            },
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
const DETALHE = '/assinaturas/assinaturas/s1';

test('lista: busca, situação e plano vão à API; o selo e o próximo passo aparecem', async ({
  page,
}) => {
  const chamadas = await mockApi(page);

  await page.goto('/assinaturas');
  await expect(page).toHaveURL(/\/assinaturas\/assinaturas$/);
  await expect(page.getByRole('table').getByText('Ativa', { exact: true })).toBeVisible();
  await expect(page.getByText('Renova em 10/05/2027')).toBeVisible();

  await page.getByRole('searchbox', { name: 'Buscar cliente' }).fill('estúdio');
  await expect(page).toHaveURL(/busca=/);
  await page.getByRole('combobox', { name: 'Situação' }).click();
  await page.getByRole('option', { name: 'Cancelamento agendado' }).click();
  await page.getByRole('combobox', { name: 'Plano' }).click();
  await page.getByRole('option', { name: 'Profissional' }).click();

  await expect
    .poll(() => chamadas.at(-1).busca)
    .toBe('?page=1&perPage=25&busca=estúdio&situacao=cancelamento_agendado&planoId=p2');

  await page.getByRole('link', { name: 'Estúdio Exemplo' }).click();
  await expect(page.getByRole('heading', { name: 'Próxima cobrança' })).toBeVisible();
});

test('nova: a prévia vem antes, e a confirmação manda o mesmo corpo', async ({ page }) => {
  const chamadas = await mockApi(page);
  const corpo = {
    clienteId: 'c1',
    planoId: 'p2',
    ciclo: 'mensal',
    addons: [{ addonId: 'a1', quantidade: 2 }],
    cupomId: 'k1',
  };

  await page.goto('/assinaturas/assinaturas/nova');
  await page.getByRole('searchbox', { name: 'Buscar cliente' }).press('Enter');
  await page.getByRole('button', { name: 'Ver prévia' }).click();
  await expect(page.getByText('Escolha o cliente.')).toBeVisible();

  await page.getByRole('button', { name: /Estúdio Exemplo/ }).click();
  await expect(page.getByText('entra no lugar da avaliação da empresa')).toBeVisible();
  await page.getByRole('combobox', { name: 'Plano' }).click();
  await page.getByRole('option', { name: /Profissional/ }).click();
  await page.getByLabel('Usuário extra').fill('2');
  await page.getByRole('combobox', { name: 'Cupom (opcional)' }).click();
  await expect(page.getByRole('option', { name: /GASTO/ })).toHaveCount(0);
  await page.getByRole('option', { name: /NATAL-15/ }).click();
  await page.getByRole('button', { name: 'Ver prévia' }).click();

  await expect(page.getByRole('heading', { name: 'Confira antes de confirmar' })).toBeFocused();
  await expect(page.getByText('Até 23/04/2027')).toBeVisible();
  await expect(page.getByText('Nenhuma cobrança hoje.')).toBeVisible();
  expect(corpos(chamadas, 'POST', '/assinaturas/assinaturas')).toEqual([]);

  await page.getByRole('button', { name: 'Contratar' }).click();
  await expect(page).toHaveURL(/\/assinaturas\/assinaturas\/s1$/);
  expect(corpos(chamadas, 'POST', '/assinaturas/assinaturas/previa')).toEqual([corpo]);

  // O hash só vai na confirmação: a rota da prévia não o aceita.
  expect(corpos(chamadas, 'POST', '/assinaturas/assinaturas')).toEqual([
    { ...corpo, previaHash: 'hash-1' },
  ]);

  expect(chamadas.find(({ path }) => path === '/assinaturas/cupons').busca).toContain(
    'situacao=ativo',
  );
});

test('nova: o 409 ao confirmar volta ao formulário, com a mensagem e o que foi preenchido', async ({
  page,
}) => {
  await mockApi(page, {
    respostas: {
      'POST /assinaturas/assinaturas': erro(409, 'RESOURCE_CONFLICT', 'Já tem uma assinatura', {
        clienteId: ['Já tem uma assinatura'],
      }),
    },
  });

  await page.goto('/assinaturas/assinaturas/nova?clienteId=c1');
  await page.getByRole('combobox', { name: 'Plano' }).click();
  await page.getByRole('option', { name: /Profissional/ }).click();
  await page.getByRole('button', { name: 'Ver prévia' }).click();
  await page.getByRole('button', { name: 'Contratar' }).click();
  await expect(page.getByRole('alert').getByText('Já tem uma assinatura').first()).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Plano' })).toContainText('Profissional');
});

test('nova: se o resultado mudou, calcula de novo e só grava com outra confirmação', async ({
  page,
}) => {
  const mensagem = 'Os valores mudaram depois da prévia';
  const nova = '/assinaturas/assinaturas';
  const chamadas = await mockApi(page, {
    respostas: {
      [`POST ${nova}/previa`]: (vez) => ({
        json: { ...PREVIA, valorCentavos: vez === 1 ? 24900 : 27900, previaHash: `hash-${vez}` },
      }),
      [`POST ${nova}`]: (vez) =>
        vez === 1 && erro(409, 'RESOURCE_CONFLICT', mensagem, { previaHash: [mensagem] }),
    },
  });

  await page.goto('/assinaturas/assinaturas/nova?clienteId=c1');
  await page.getByRole('combobox', { name: 'Plano' }).click();
  await page.getByRole('option', { name: /Profissional/ }).click();
  await page.getByRole('button', { name: 'Ver prévia' }).click();
  await expect(page.getByText(/^R\$\s249,00 por mês$/)).toBeVisible();
  await page.getByRole('button', { name: 'Contratar' }).click();

  await expect(page.getByRole('alert')).toContainText('nada foi gravado');
  await expect(page.getByText(/^R\$\s279,00 por mês$/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Confira antes de confirmar' })).toBeFocused();
  expect(corpos(chamadas, 'POST', nova)).toHaveLength(1);

  await page.getByRole('button', { name: 'Contratar' }).click();
  await expect(page).toHaveURL(/\/assinaturas\/assinaturas\/s1$/);
  expect(corpos(chamadas, 'POST', nova).map((c) => c.previaHash)).toEqual(['hash-1', 'hash-2']);

  const [primeira, segunda] = corpos(chamadas, 'POST', `${nova}/previa`);

  expect(segunda).toEqual(primeira);
  expect(primeira).not.toHaveProperty('previaHash');
});

test('detalhe: período até a véspera, conta aberta e o que não foi pago não aparece como pago', async ({
  page,
}) => {
  await mockApi(page);
  await page.goto(DETALHE);

  await expect(page.getByText('De 10/04/2027 a 09/05/2027')).toBeVisible();
  await expect(page.getByText('Começa em 10/05/2027')).toBeVisible();
  await expect(page.getByText(/a cobrança não é enviada por aqui/)).toBeVisible();
  await expect(page.getByText('Crédito da troca de plano').first()).toBeVisible();
  await expect(page.getByText('Sem valor a cobrar')).toBeVisible();
  await expect(page.getByText(/\b(paga|pago em|quitada)\b/i)).toHaveCount(0);

  await page.getByRole('tab', { name: 'Histórico' }).click();
  await expect(page.getByText('Renovada')).toBeVisible();
  await expect(page.getByText(/por sistema/)).toBeVisible();
});

test('troca: manda só o que mudou, mostra a prévia, usa a resposta e desfaz', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto(DETALHE);
  await page.getByRole('button', { name: 'Trocar plano' }).click();

  const dialog = page.getByRole('dialog');

  await expect(dialog.getByRole('combobox', { name: 'Plano' })).toContainText(
    'Manter Básico (versão 2)',
  );

  await expect(dialog.getByRole('button', { name: 'Ver prévia' })).toBeDisabled();
  await dialog.getByLabel('Usuário extra').fill('4');
  await dialog.getByRole('button', { name: 'Ver prévia' }).click();

  await expect(
    dialog.getByText(/Diferença pelos dias que faltam: R\$\s50,00 a mais/),
  ).toBeVisible();

  const leituras = () => chamadas.filter((c) => c.metodo === 'GET' && c.path === DETALHE).length;
  const antes = leituras();

  await dialog.getByRole('button', { name: 'Confirmar troca' }).click();
  await expect(page.getByText(/^Troca em 10\/05\/2027: Profissional/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Trocar plano' })).toHaveCount(0);
  // A resposta basta: o detalhe não é relido.
  expect(leituras()).toBe(antes);

  const corpo = { addons: [{ addonId: 'a1', quantidade: 4 }] };

  expect(corpos(chamadas, 'POST', `${DETALHE}/troca/previa`)).toEqual([corpo]);

  expect(corpos(chamadas, 'POST', `${DETALHE}/troca`)).toEqual([
    { ...corpo, previaHash: 'hash-1' },
  ]);

  await page.getByRole('button', { name: 'Desfazer troca' }).click();
  await expect(page.getByText('Troca desfeita.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Trocar plano' })).toBeVisible();
});

test('cupom: aplica e tira, com confirmação', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto(DETALHE);
  await page.getByRole('button', { name: 'Aplicar cupom' }).click();
  await page.getByRole('combobox', { name: 'Cupom' }).click();
  await page.getByRole('option', { name: /NATAL-15/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Aplicar cupom' }).click();
  await expect(page.getByText(/^NATAL-15: 15%, por 3 meses$/)).toBeVisible();
  expect(corpos(chamadas, 'PUT', `${DETALHE}/cupom`)).toEqual([{ cupomId: 'k1' }]);

  await page.getByRole('button', { name: 'Tirar cupom' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Tirar cupom' }).click();
  await expect(page.getByText('Cupom retirado.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Aplicar cupom' })).toBeVisible();
});

test('pausa: a volta tem de passar do período; sem data vai vazio; desfaz', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto(DETALHE);
  await page.getByRole('button', { name: 'Pausar' }).click();
  await page.getByLabel('Volta em (opcional)').fill('2027-05-10');
  await page.getByRole('button', { name: 'Agendar pausa' }).click();
  await expect(page.getByText('A volta precisa ser depois de 10/05/2027.')).toBeVisible();
  await page.getByLabel('Volta em (opcional)').fill('');
  await page.getByRole('button', { name: 'Agendar pausa' }).click();
  await expect(page.getByText('Pausa em 10/05/2027. Sem data de volta.')).toBeVisible();
  expect(corpos(chamadas, 'POST', `${DETALHE}/pausa`)).toEqual([{}]);

  await page.getByRole('button', { name: 'Desfazer pausa' }).click();
  await expect(page.getByText('Pausa desfeita.')).toBeVisible();
});

test('pausada: retomar pede confirmação, porque gera cobrança', async ({ page }) => {
  const chamadas = await mockApi(page, {
    assinatura: {
      ...ASSINATURA,
      situacao: 'pausada',
      periodo: null,
      proximaCobranca: null,
      pausa: { em: null, voltaEm: null },
    },
  });

  await page.goto(DETALHE);
  await page.getByRole('button', { name: 'Retomar agora' }).click();
  await expect(page.getByText('com uma cobrança nova')).toBeVisible();
  expect(corpos(chamadas, 'DELETE', `${DETALHE}/pausa`)).toHaveLength(0);
  await page.getByRole('alertdialog').getByRole('button', { name: 'Retomar agora' }).click();
  await expect(page.getByText('Assinatura retomada.')).toBeVisible();
});

test('cancelar: pede o motivo, segue a regra e pode ser desfeito', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto(DETALHE);
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await page.getByRole('button', { name: 'Cancelar assinatura' }).click();
  await expect(page.getByLabel('Motivo')).toBeFocused();
  await page.getByLabel('Motivo').fill('Fechou a empresa');
  await page.getByRole('button', { name: 'Cancelar assinatura' }).click();
  await expect(page.getByText('Cancela em 10/05/2027.')).toBeVisible();

  expect(corpos(chamadas, 'POST', `${DETALHE}/cancelamento`)).toEqual([
    { motivo: 'Fechou a empresa' },
  ]);

  await page.getByRole('button', { name: 'Desfazer cancelamento' }).click();
  await expect(page.getByText('Cancelamento desfeito.')).toBeVisible();
});

test('409: mostra a mensagem e relê a assinatura', async ({ page }) => {
  const chamadas = await mockApi(page, {
    respostas: {
      [`POST ${DETALHE}/cancelamento`]: erro(
        409,
        'RESOURCE_CONFLICT',
        'A assinatura já foi cancelada',
        { situacao: ['A assinatura já foi cancelada'] },
      ),
    },
  });
  const leituras = () => chamadas.filter((c) => c.metodo === 'GET' && c.path === DETALHE).length;

  await page.goto(DETALHE);
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await page.getByLabel('Motivo').fill('Fechou');

  const antes = leituras();

  await page.getByRole('button', { name: 'Cancelar assinatura' }).click();

  await expect(
    page.getByRole('dialog').getByText('A assinatura já foi cancelada').first(),
  ).toBeVisible();

  await expect.poll(leituras).toBeGreaterThan(antes);
});

test('OPERADOR e suporte: veem tudo, sem nenhuma ação', async ({ page }) => {
  const semAcoes = async () => {
    await page.goto(DETALHE);
    await expect(page.getByText('Pausa em 10/05/2027.', { exact: false })).toBeVisible();

    await expect(
      page.getByRole('button', { name: /^(Trocar|Aplicar|Tirar|Pausar|Cancelar|Desfazer)/ }),
    ).toHaveCount(0);

    await page.goto('/assinaturas/assinaturas');
    await expect(page.getByRole('link', { name: 'Estúdio Exemplo' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Nova assinatura' })).toHaveCount(0);
    await page.goto('/assinaturas/assinaturas/nova');
    await expect(page).toHaveURL(/\/assinaturas\/assinaturas$/);
  };
  const assinatura = { ...ASSINATURA, pausa: { em: '2027-05-10', voltaEm: null } };

  await mockApi(page, { role: 'OPERADOR', assinatura });
  await semAcoes();
  await expect(page.getByRole('link', { name: 'Regras' })).toHaveCount(0);
  await page.goto('/assinaturas/regras');
  await expect(page).toHaveURL(/\/assinaturas\/assinaturas$/);

  await page.unrouteAll();

  await mockApi(page, {
    assinatura,
    impersonacao: {
      id: 'i1',
      modo: 'acao',
      expiraEm: '2099-01-01T00:00:00.000Z',
      modulosSensiveis: ['assinaturas'],
    },
  });

  await semAcoes();
});

test('ficha do cliente: mostra a assinatura, ou o botão de contratar', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/assinaturas/clientes/c1');
  await expect(page.getByRole('link', { name: 'Básico' })).toHaveAttribute('href', DETALHE);
  await expect(page.getByRole('link', { name: 'Contratar' })).toHaveCount(0);

  expect(chamadas.find((c) => c.path === '/assinaturas/assinaturas').busca).toBe(
    '?page=1&perPage=1&clienteId=c1',
  );

  await page.unrouteAll();
  await mockApi(page, { lista: [] });
  await page.reload();
  await page.getByRole('link', { name: 'Contratar' }).click();
  await expect(page).toHaveURL(/nova\?clienteId=c1$/);
  await expect(page.getByText('Estúdio Exemplo')).toBeVisible();
});

test('cupons: situação esgotado e a contagem de usos', async ({ page }) => {
  await mockApi(page);
  await page.goto('/assinaturas/cupons');
  await expect(page.getByText('Esgotado')).toBeVisible();
  await expect(page.getByText('3 de 50').first()).toBeVisible();
});

test('regra: parte do padrão, salva o rascunho e ativa com o hash da prévia', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/assinaturas/regras');
  await expect(page.getByText('Régua desligada')).toBeVisible();

  await expect(
    page
      .getByRole('region', { name: 'Troca de plano e cancelamento' })
      .getByText('Valendo agora: o padrão'),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Mudar o padrão' }).click();
  await page.getByRole('combobox', { name: 'Trocar para um plano mais caro' }).click();
  await page.getByRole('option', { name: 'Na próxima renovação' }).click();
  await page.getByRole('button', { name: 'Salvar e ver prévia' }).click();
  await expect(page.getByText('Esta regra mexe com dinheiro.', { exact: false })).toBeVisible();
  await expect(page.getByText(/Crédito pelos dias que faltam/)).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar e ativar' }).click();
  await expect(page.getByText(/^Regra ativada\./)).toBeVisible();

  await expect(
    page
      .getByRole('region', { name: 'Troca de plano e cancelamento' })
      .getByText('Valendo agora: o padrão'),
  ).toHaveCount(0);

  expect(corpos(chamadas, 'POST', '/regras')).toEqual([
    {
      tipo: 'assinaturas.ciclo',
      nome: 'Troca de plano e cancelamento',
      dados: {
        rateio: true,
        upgrade: 'fim_do_ciclo',
        downgrade: 'fim_do_ciclo',
        cancelamento: 'fim_do_periodo',
      },
    },
  ]);

  expect(corpos(chamadas, 'POST', '/regras/r1/ativar')).toEqual([{ previaHash: 'hash-1' }]);
});
