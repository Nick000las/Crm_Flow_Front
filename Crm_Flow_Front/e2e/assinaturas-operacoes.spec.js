import { expect, test } from '@playwright/test';

const DETALHE = '/assinaturas/assinaturas/s1';
const ABERTA = {
  id: 'b1',
  tipo: 'periodo',
  periodoInicio: '2026-04-10',
  periodoFim: '2026-05-10',
  vencimento: '2026-04-20',
  vencimentoOriginal: '2026-04-10',
  adiavelAte: '2099-06-09',
  valorCentavos: 30000,
  descontoCentavos: 5000,
  aPagarCentavos: 25000,
  reembolsadoCentavos: 0,
  reembolsos: [],
  estado: 'aberta',
  pagamento: null,
  criadaEm: '2026-04-10T12:00:00.000Z',
  itens: [{ tipo: 'plano', descricao: 'Básico', quantidade: 1, valorCentavos: 30000 }],
};
const PAGA = {
  ...ABERTA,
  id: 'b2',
  vencimento: '2026-03-10',
  vencimentoOriginal: null,
  adiavelAte: null,
  descontoCentavos: 0,
  aPagarCentavos: 30000,
  estado: 'paga',
  pagamento: {
    pagoEm: '2026-03-11',
    forma: 'pix',
    observacao: null,
    registradoEm: '2026-03-11T14:03:00.000Z',
  },
};
const REEMBOLSADA = {
  ...PAGA,
  id: 'b3',
  vencimento: '2026-02-10',
  reembolsadoCentavos: 5000,
  reembolsos: [
    {
      id: 'r1',
      valorCentavos: 5000,
      devolvidoEm: '2026-03-12',
      forma: 'transferencia',
      motivo: 'Cobrado a mais',
    },
  ],
};
const ASSINATURA = {
  id: 's1',
  cliente: { id: 'c1', nome: 'Estúdio Exemplo' },
  situacao: 'suspensa',
  plano: { id: 'p1', versaoId: 'p1-v1', numero: 1, nome: 'Básico' },
  ciclo: 'mensal',
  addons: [],
  valorCentavos: 30000,
  trialAte: null,
  periodo: { inicio: '2026-04-10', renovaEm: '2026-05-10' },
  diaVencimento: 10,
  ajusteCentavos: 0,
  emAbertoCentavos: 25000,
  inadimplenteDesde: '2026-04-24',
  suspensaEm: '2026-04-27T11:00:00.000Z',
  suspensaPor: 'regua',
  cupom: null,
  troca: null,
  pausa: null,
  cancelamento: null,
  canceladaEm: null,
  criadaEm: '2026-04-10T12:00:00.000Z',
  proximaCobranca: null,
};
const caminho = (cobrancaId, acao) => `${DETALHE}/cobrancas/${cobrancaId}/${acao}`;
const erro = (status, code, message, fields) => ({
  status,
  json: { statusCode: status, error: { code, message, fields } },
});

/**
 * API em memória. `respostas`: por `MÉTODO caminho`, no lugar da padrão; uma função recebe a vez (1, 2…),
 * e `'cair'` derruba a conexão.
 */
async function mockApi(page, { role = 'DONO', respostas = {}, dados = {} } = {}) {
  const user = {
    id: 'u1',
    nome: 'Maria Silva',
    email: 'maria@example.test',
    role,
    tenantId: 't1',
    modulosAtivos: ['crm', 'assinaturas', 'financeiro'],
    featuresAtivas: [],
  };
  const chamadas = [];
  const fixas = {
    '/me': user,
    '/auth/me': user,
    '/notificacoes': { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 },
    '/assinaturas/opcoes': {
      formasPagamento: ['pix'],
      formasDoPagamento: ['pix', 'boleto', 'transferencia', 'cartao', 'outro'],
      ciclos: ['mensal', 'anual'],
      permissoes: { editarAssinatura: role === 'DONO' },
    },
    [DETALHE]: ASSINATURA,
    [`${DETALHE}/cobrancas`]: {
      itens: [ABERTA, PAGA, REEMBOLSADA],
      total: 3,
      page: 1,
      perPage: 25,
    },
    ...dados,
  };

  await page.route('**/api/**', (route) => {
    const requisicao = route.request();
    const url = new URL(requisicao.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = requisicao.method();

    chamadas.push({ metodo, path, corpo: requisicao.postDataJSON?.() ?? null });

    const vez = chamadas.filter((c) => c.metodo === metodo && c.path === path).length;
    const propria = respostas[`${metodo} ${path}`];
    const resposta = typeof propria === 'function' ? propria(vez) : propria;

    if (resposta === 'cair') {
      return route.abort();
    }

    if (resposta) {
      return route.fulfill(resposta);
    }

    if (path === '/auth/session') {
      return route.fulfill({
        json:
          url.searchParams.get('scope') === 'admin'
            ? { accessToken: null, user: null }
            : { accessToken: 'token', user },
      });
    }

    return route.fulfill({ json: metodo === 'GET' ? (fixas[path] ?? []) : ASSINATURA });
  });

  return chamadas;
}

const corpos = (chamadas, path) =>
  chamadas.filter((c) => c.metodo === 'POST' && c.path === path).map((c) => c.corpo);

/** Abre o menu da cobrança (pela ordem da lista) e escolhe a ação. */
async function operar(page, indice, acao) {
  await page
    .getByRole('button', { name: /^Mais ações/ })
    .nth(indice)
    .click();

  await page.getByRole('menuitem', { name: acao }).click();

  return page.getByRole('dialog');
}

async function preencherReembolso(page, dialog, valor) {
  await dialog.getByLabel('Valor devolvido (R$)').fill(valor);
  await dialog.getByRole('combobox', { name: 'Forma' }).click();
  await page.getByRole('option', { name: 'Pix' }).click();
  await dialog.getByLabel('Motivo').fill('Cobrado a mais');
}

test('a cobrança mostra desconto, adiamento e reembolsos, e cada estado tem as suas ações', async ({
  page,
}) => {
  await mockApi(page);
  await page.goto(DETALHE);

  const linhas = page
    .getByRole('tabpanel')
    .getByRole('listitem')
    .filter({ has: page.locator('details') });

  await expect(linhas.nth(0).locator('s')).toContainText('300,00');
  await expect(linhas.nth(0).locator('summary')).toContainText('250,00');
  await expect(linhas.nth(0).getByText('Adiada de 10/04/2026')).toBeVisible();

  await expect(linhas.nth(0).getByRole('button', { name: /^Registrar pagamento/ })).toContainText(
    '250,00',
  );

  await linhas.nth(2).locator('summary').click();
  await expect(linhas.nth(2).getByText('Motivo: Cobrado a mais')).toBeVisible();
  await expect(linhas.nth(2).getByText(/em 12\/03\/2026 · Transferência/)).toBeVisible();

  for (const [indice, acoes] of [
    ['Trocar desconto', 'Desfazer desconto', 'Adiar vencimento'],
    ['Reembolsar', 'Desfazer pagamento'],
    ['Reembolsar'],
  ].entries()) {
    await page
      .getByRole('button', { name: /^Mais ações/ })
      .nth(indice)
      .click();

    await expect(page.getByRole('menuitem')).toHaveText(acoes);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menuitem')).toHaveCount(0);
  }
});

test('OPERADOR vê os valores, sem ações', async ({ page }) => {
  await mockApi(page, { role: 'OPERADOR' });
  await page.goto(DETALHE);
  await expect(page.getByText('Adiada de 10/04/2026')).toBeVisible();
  await expect(page.getByRole('button', { name: /^(Mais ações|Registrar)/ })).toHaveCount(0);
});

test('reembolso: pede confirmação com o valor e repete a chave até gravar', async ({ page }) => {
  const rota = caminho('b2', 'reembolsos');
  const chamadas = await mockApi(page, {
    respostas: { [`POST ${rota}`]: (vez) => (vez < 3 ? 'cair' : null) },
  });

  await page.goto(DETALHE);

  let dialog = await operar(page, 1, 'Reembolsar');

  await preencherReembolso(page, dialog, '300,01');
  await dialog.getByRole('button', { name: 'Reembolsar', exact: true }).click();
  await expect(dialog.getByText(/^Dá para devolver até R\$\s300,00\.$/)).toBeVisible();
  await dialog.getByLabel('Valor devolvido (R$)').fill('50,00');
  await dialog.getByRole('button', { name: 'Reembolsar', exact: true }).click();
  await expect(dialog.getByText(/^Reembolsar R\$\s50,00\?$/)).toBeVisible();
  await expect(dialog.getByText(/não pode ser desfeito, e a assinatura continua/)).toBeVisible();
  expect(corpos(chamadas, rota)).toEqual([]);

  // Cai a conexão, e a pessoa tenta de novo no mesmo formulário.
  for (const vez of [1, 2]) {
    await dialog.getByRole('button', { name: /^Reembolsar R\$/ }).click();
    await expect.poll(() => corpos(chamadas, rota).length).toBe(vez);
    await expect(dialog.getByRole('alert').first()).toBeVisible();

    if (vez === 1) {
      await dialog.getByRole('button', { name: 'Reembolsar', exact: true }).click();
    }
  }

  // Fechar e reabrir não troca a chave: o envio que caiu pode ter sido gravado.
  await dialog.getByRole('button', { name: 'Voltar' }).click();
  dialog = await operar(page, 1, 'Reembolsar');
  await preencherReembolso(page, dialog, '50,00');
  await dialog.getByRole('button', { name: 'Reembolsar', exact: true }).click();
  await dialog.getByRole('button', { name: /^Reembolsar R\$/ }).click();
  await expect(page.getByText(/^Reembolso de R\$\s50,00 registrado\.$/)).toBeVisible();

  const [primeiro, ...outros] = corpos(chamadas, rota);

  expect(primeiro.chave).toMatch(/^[0-9a-f-]{36}$/);
  expect(primeiro).toMatchObject({ valorCentavos: 5000, forma: 'pix', motivo: 'Cobrado a mais' });
  expect(outros).toEqual([primeiro, primeiro]);

  // Gravado: o próximo é outro reembolso.
  dialog = await operar(page, 1, 'Reembolsar');
  await preencherReembolso(page, dialog, '50,00');
  await dialog.getByRole('button', { name: 'Reembolsar', exact: true }).click();
  await dialog.getByRole('button', { name: /^Reembolsar R\$/ }).click();
  await expect.poll(() => corpos(chamadas, rota).length).toBe(4);
  expect(corpos(chamadas, rota)[3].chave).not.toBe(primeiro.chave);
});

test('reembolso: 409 na chave trava o formulário e manda conferir', async ({ page }) => {
  const rota = caminho('b2', 'reembolsos');
  const mensagem = 'Este pedido já foi usado com outros dados';
  const chamadas = await mockApi(page, {
    respostas: {
      [`POST ${rota}`]: (vez) =>
        vez === 1 && erro(409, 'RESOURCE_CONFLICT', mensagem, { chave: [mensagem] }),
    },
  });

  await page.goto(DETALHE);

  let dialog = await operar(page, 1, 'Reembolsar');

  await preencherReembolso(page, dialog, '50,00');
  await dialog.getByRole('button', { name: 'Reembolsar', exact: true }).click();
  await dialog.getByRole('button', { name: /^Reembolsar R\$/ }).click();
  await expect(dialog.getByText(/Um envio anterior deste reembolso já foi gravado/)).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Reembolsar', exact: true })).toBeDisabled();
  await expect(dialog.getByLabel('Valor devolvido (R$)')).toBeDisabled();
  await dialog.getByRole('button', { name: 'Voltar' }).click();

  dialog = await operar(page, 1, 'Reembolsar');
  await preencherReembolso(page, dialog, '50,00');
  await dialog.getByRole('button', { name: 'Reembolsar', exact: true }).click();
  await dialog.getByRole('button', { name: /^Reembolsar R\$/ }).click();
  await expect(page.getByText(/registrado\.$/)).toBeVisible();

  const [antes, depois] = corpos(chamadas, rota);

  expect(depois.chave).not.toBe(antes.chave);
});

test('reembolso oferece o cancelamento', async ({ page }) => {
  await mockApi(page);
  await page.goto(DETALHE);

  const dialog = await operar(page, 1, 'Reembolsar');

  await dialog.getByRole('button', { name: 'Cancelar a assinatura' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(page.getByRole('dialog', { name: 'Cancelar agora' })).toBeVisible();
});

test('desconto: mostra o resultado, manda só o tipo escolhido, e o de 100% pede confirmação', async ({
  page,
}) => {
  const rota = caminho('b1', 'desconto');
  const chamadas = await mockApi(page, {
    respostas: {
      [`POST ${rota}`]: (vez) =>
        vez === 2 && { json: { ...ASSINATURA, inadimplenteDesde: null, emAbertoCentavos: 0 } },
    },
  });

  await page.goto(DETALHE);

  let dialog = await operar(page, 0, 'Trocar desconto');

  await dialog.getByLabel('Desconto (%)').fill('10');
  await expect(dialog.getByText(/^R\$\s270,00$/)).toBeVisible();
  await dialog.getByLabel('Motivo').fill('Fidelidade');
  await dialog.getByRole('button', { name: 'Dar desconto' }).click();
  await expect(page.getByText('Desconto dado.', { exact: true })).toBeVisible();

  dialog = await operar(page, 0, 'Trocar desconto');
  await dialog.getByRole('combobox', { name: 'Tipo do desconto' }).click();
  await page.getByRole('option', { name: 'Valor fixo' }).click();
  await dialog.getByLabel('Desconto (R$)').fill('300,00');
  await expect(dialog.getByText(/quita a cobrança e não pode ser desfeito/)).toBeVisible();
  await dialog.getByLabel('Motivo').fill('Cortesia');
  await dialog.getByRole('button', { name: 'Dar desconto' }).click();
  await expect(dialog.getByText(/pode voltar a ter acesso/)).toBeVisible();
  expect(corpos(chamadas, rota)).toHaveLength(1);
  await dialog.getByRole('button', { name: 'Quitar a cobrança' }).click();

  await expect(
    page.getByText('Cobrança quitada com o desconto. A empresa será reativada em instantes.'),
  ).toBeVisible();

  expect(corpos(chamadas, rota)).toEqual([
    { tipo: 'percentual', percentual: 10, motivo: 'Fidelidade' },
    { tipo: 'fixo', valorCentavos: 30000, motivo: 'Cortesia' },
  ]);
});

test('adiar: limites, erro da API no campo e o corpo', async ({ page }) => {
  const rota = caminho('b1', 'adiamento');
  const chamadas = await mockApi(page, {
    respostas: {
      [`POST ${rota}`]: (vez) =>
        vez === 1 &&
        erro(400, 'VALIDATION_ERROR', 'Dados inválidos', { vencimento: ['Dia recusado'] }),
    },
  });

  await page.goto(DETALHE);

  const dialog = await operar(page, 0, 'Adiar vencimento');

  await expect(dialog.getByText('O vencimento original era 10/04/2026.')).toBeVisible();
  await dialog.getByLabel('Novo vencimento').fill('2099-06-10');
  await dialog.getByLabel('Motivo').fill('Pediu prazo');
  await dialog.getByRole('button', { name: /^Adiar para/ }).click();
  await expect(dialog.getByText(/^Use um dia de .* a 09\/06\/2099\.$/)).toBeVisible();

  await dialog.getByLabel('Novo vencimento').fill('2099-06-09');
  await dialog.getByRole('button', { name: 'Adiar para 09/06/2099' }).click();
  await expect(dialog.getByText('Dia recusado').first()).toBeVisible();
  await expect(dialog.getByLabel('Novo vencimento')).toBeFocused();

  await dialog.getByRole('button', { name: 'Adiar para 09/06/2099' }).click();
  await expect(page.getByText(/^Vencimento adiado para 09\/06\/2099\./)).toBeVisible();

  expect(corpos(chamadas, rota)).toEqual(
    Array(2).fill({ vencimento: '2099-06-09', motivo: 'Pediu prazo' }),
  );
});

test('desfazer pagamento e desconto: avisam, pedem motivo e mostram o 409', async ({ page }) => {
  const pagamento = caminho('b2', 'pagamento/desfazer');
  const desconto = caminho('b1', 'desconto/desfazer');
  const mensagem = 'Não há desconto para desfazer';
  const chamadas = await mockApi(page, {
    respostas: {
      [`POST ${desconto}`]: erro(409, 'RESOURCE_CONFLICT', mensagem, { desconto: [mensagem] }),
    },
  });

  await page.goto(DETALHE);

  let dialog = await operar(page, 1, 'Desfazer pagamento');

  await expect(dialog.getByText(/Para devolver dinheiro, use Reembolsar/)).toBeVisible();
  await expect(dialog.getByText(/a régua de atraso volta a valer/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Desfazer pagamento' }).click();
  await expect(dialog.getByText('Escreva o motivo, com 3 a 500 caracteres.')).toBeVisible();
  await dialog.getByLabel('Motivo').fill('Cliente errado');
  await dialog.getByRole('button', { name: 'Desfazer pagamento' }).click();
  await expect(page.getByText(/^Pagamento desfeito\./)).toBeVisible();
  expect(corpos(chamadas, pagamento)).toEqual([{ motivo: 'Cliente errado' }]);

  dialog = await operar(page, 0, 'Desfazer desconto');
  await dialog.getByLabel('Motivo').fill('Engano');
  await dialog.getByRole('button', { name: 'Desfazer desconto' }).click();
  await expect(dialog.getByText(mensagem).first()).toBeVisible();
});

test('Minha conta: o DONO vê os pagamentos e o reembolso; o OPERADOR nem pede', async ({
  page,
  context,
}) => {
  const pagamento = {
    id: 'p1',
    valorCentavos: 19900,
    status: 'paga',
    origem: 'manual',
    forma: 'pix',
    pagoEm: '2026-04-12',
    vencimento: '2026-04-10',
    criadoEm: '2026-04-12T12:00:00.000Z',
    reembolsadoCentavos: 0,
  };
  const dados = {
    '/conta/pagamentos': [
      { ...pagamento, id: 'p0', reembolsadoCentavos: 5000 },
      ...Array.from({ length: 5 }, (_, i) => ({ ...pagamento, id: `p${i + 1}` })),
    ],
  };

  await mockApi(page, { dados });
  await page.goto('/configuracoes');
  await expect(page.getByText(/^Reembolsado: R\$\s50,00$/)).toHaveCount(1);
  await expect(page.getByText('Vencimento 10/04/2026')).toHaveCount(5);
  await page.getByRole('button', { name: 'Ver todos (6)' }).click();
  await expect(page.getByText('Vencimento 10/04/2026')).toHaveCount(6);

  const outra = await context.newPage();
  const chamadas = await mockApi(outra, { dados, role: 'OPERADOR' });

  await outra.goto('/configuracoes');
  await expect(outra.getByRole('heading', { name: 'Minha conta' })).toBeVisible();
  await expect(outra.getByText('Vencimento 10/04/2026')).toHaveCount(0);
  expect(chamadas.some(({ path }) => path === '/conta/pagamentos')).toBe(false);
});

test('MASTER: desfaz só o manual, com motivo, e o estornado fica riscado', async ({ page }) => {
  const user = { id: 'm1', nome: 'Master', email: 'm@example.test', role: 'MASTER' };
  // Sem `estornadaEm`: é como o de assinatura chega.
  const daAssinatura = {
    id: 'x1',
    valorCentavos: 19900,
    status: 'paga',
    forma: 'pix',
    pagoEm: '2026-04-12',
    vencimento: '2026-04-10',
    observacao: null,
    reembolsadoCentavos: 0,
  };
  const manual = { ...daAssinatura, estornadaEm: null, motivoEstorno: null };
  const enviados = [];
  let desfeito = false;

  await page.route('**/api/**', (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api/, '');

    if (path === '/admin/tenants/t9/pagamentos/x1/desfazer') {
      enviados.push(route.request().postDataJSON());
      desfeito = true;

      return route.fulfill({ json: {} });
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
        status: 'active',
        modulosContratados: ['crm'],
        features: [],
      },
      '/admin/tenants/t9/pagamentos': [
        desfeito
          ? {
              ...manual,
              status: 'estornada',
              estornadaEm: '2026-05-01T12:00:00.000Z',
              motivoEstorno: 'Lançado na empresa errada',
            }
          : manual,
        { ...daAssinatura, id: 'x2', valorCentavos: 30000, reembolsadoCentavos: 5000 },
      ],
    };

    return route.fulfill({ json: respostas[path] ?? [] });
  });

  await page.goto('/admin/tenants/t9?aba=pagamentos');
  await expect(page.getByText(/^Reembolsado: R\$\s50,00$/)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Desfazer/ })).toHaveCount(1);
  await page.getByRole('button', { name: /^Desfazer/ }).click();

  const dialog = page.getByRole('dialog');

  await dialog.getByLabel('Motivo').fill('Curto');
  await dialog.getByRole('button', { name: 'Desfazer pagamento' }).click();
  await expect(dialog.getByText(/pelo menos 10 caracteres/)).toBeVisible();
  await dialog.getByLabel('Motivo').fill('Lançado na empresa errada');
  await dialog.getByRole('button', { name: 'Desfazer pagamento' }).click();

  await expect(page.getByText('Estornada', { exact: true })).toBeVisible();
  await expect(page.locator('s')).toContainText('199,00');
  await expect(page.getByText('Motivo do estorno: Lançado na empresa errada')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Desfazer/ })).toHaveCount(0);
  expect(enviados).toEqual([{ motivo: 'Lançado na empresa errada' }]);
});
