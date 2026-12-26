import { expect, test } from '@playwright/test';

const DETALHE = '/assinaturas/assinaturas/s1';
const FICHA = '/assinaturas/clientes/c1';
const LINK = 'https://asaas.example/i/abc';
const NO_ASAAS = {
  estado: 'aberta',
  link: LINK,
  falha: null,
  cartaoRecusado: null,
  contestadaEm: null,
  reembolsoPedidoCentavos: 0,
};
const COBRANCA = {
  id: 'b1',
  tipo: 'periodo',
  periodoInicio: '2027-04-10',
  periodoFim: '2027-05-10',
  vencimento: '2027-04-10',
  vencimentoOriginal: null,
  adiavelAte: null,
  valorCentavos: 30000,
  descontoCentavos: 0,
  aPagarCentavos: 30000,
  acrescimoCentavos: 0,
  tarifaCentavos: 0,
  reembolsadoCentavos: 0,
  reembolsos: [],
  estado: 'aberta',
  pagamento: null,
  criadaEm: '2027-04-05T12:00:00.000Z',
  itens: [{ tipo: 'plano', descricao: 'Básico', quantidade: 1, valorCentavos: 30000 }],
  asaas: NO_ASAAS,
};
const PAGA = {
  ...COBRANCA,
  id: 'b2',
  estado: 'paga',
  acrescimoCentavos: 700,
  tarifaCentavos: 199,
  pagamento: {
    pagoEm: '2026-03-11',
    forma: 'pix',
    observacao: null,
    registradoEm: '2026-03-11T14:03:00.000Z',
  },
  asaas: { ...NO_ASAAS, estado: 'paga', link: null },
};
const ASSINATURA = {
  id: 's1',
  cliente: { id: 'c1', nome: 'Estúdio Exemplo' },
  situacao: 'ativa',
  plano: { id: 'p1', versaoId: 'p1-v1', numero: 1, nome: 'Básico' },
  ciclo: 'mensal',
  addons: [],
  valorCentavos: 30000,
  trialAte: null,
  periodo: { inicio: '2027-04-10', renovaEm: '2027-05-10' },
  diaVencimento: 10,
  ajusteCentavos: 0,
  emAbertoCentavos: 30000,
  inadimplenteDesde: null,
  suspensaEm: null,
  suspensaPor: null,
  cupom: null,
  troca: null,
  pausa: null,
  cancelamento: null,
  canceladaEm: null,
  criadaEm: '2027-04-10T12:00:00.000Z',
  proximaCobranca: null,
  pagamentosForaDaCobranca: [],
};
const FORA = {
  id: 'f1',
  valorCentavos: 30000,
  pagoEm: '2027-05-06',
  forma: 'pix',
  vencimento: '2027-05-10',
  sobra: true,
  devolucaoPedida: false,
};
const CLIENTE = {
  id: 'c1',
  nome: 'Estúdio Exemplo',
  razaoSocial: 'Estúdio Exemplo Ltda',
  documento: null,
  emailCobranca: null,
  telefone: null,
  inscricaoMunicipal: null,
  endereco: {
    cep: null,
    logradouro: null,
    numero: null,
    complemento: null,
    bairro: null,
    cidade: null,
    uf: null,
  },
  faltando: ['documento', 'emailCobranca'],
  empresa: { id: 'e1', status: 'active', trialAte: null },
  cobranca: {
    origem: 'asaas',
    cartaoAutomatico: false,
    cartao: null,
    pixAutomatico: { oferecido: false, autorizacao: null },
  },
};
const COM_PIX = {
  ...CLIENTE,
  cobranca: {
    ...CLIENTE.cobranca,
    pixAutomatico: {
      oferecido: true,
      autorizacao: { estado: 'ativa', ativadaEm: '2027-04-10T15:02:00.000Z', encerradaPor: null },
    },
  },
};
const DEBITO = { estado: 'agendado', em: '2027-05-10', tentativas: 0, motivo: null };
const MANUAL = { ...CLIENTE, cobranca: { ...CLIENTE.cobranca, origem: 'manual' } };
const erro = (status, code, message, fields) => ({
  status,
  json: { statusCode: status, error: { code, message, fields } },
});

/** API em memória. `respostas`: por `MÉTODO caminho`, no lugar da padrão; uma função recebe a vez. */
async function mockApi(
  page,
  {
    role = 'DONO',
    asaas = { configurado: true, ambiente: 'sandbox' },
    cobrancas = [COBRANCA, PAGA],
    assinatura = ASSINATURA,
    cliente = CLIENTE,
    notificacoes = [],
    respostas = {},
  } = {},
) {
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
  const pagina = (itens) => ({ itens, total: itens.length, page: 1, perPage: 25 });
  const fixas = {
    '/me': user,
    '/auth/me': user,
    '/notificacoes': {
      itens: notificacoes,
      total: notificacoes.length,
      pagina: 1,
      tamanho: 10,
      naoLidas: notificacoes.length,
    },
    '/assinaturas/opcoes': {
      formasPagamento: ['pix'],
      formasDoPagamento: ['pix', 'boleto', 'transferencia', 'cartao', 'outro'],
      ciclos: ['mensal', 'anual'],
      permissoes: { editarCliente: true, editarAssinatura: role === 'DONO' },
      asaas,
    },
    '/assinaturas/assinaturas': pagina([assinatura]),
    [FICHA]: cliente,
    [DETALHE]: assinatura,
    [`${DETALHE}/cobrancas`]: pagina(cobrancas),
  };

  await page.route('**/api/**', (route) => {
    const requisicao = route.request();
    const url = new URL(requisicao.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = requisicao.method();
    const corpo = requisicao.postDataJSON?.() ?? null;

    chamadas.push({ metodo, path, corpo });

    const vez = chamadas.filter((c) => c.metodo === metodo && c.path === path).length;
    const propria = respostas[`${metodo} ${path}`];
    const resposta = typeof propria === 'function' ? propria(vez) : propria;

    if (resposta) {
      return route.fulfill(resposta);
    }

    switch (`${metodo} ${path}`) {
      case 'GET /auth/session':
      case 'POST /auth/session':
        return route.fulfill({
          json:
            url.searchParams.get('scope') === 'admin'
              ? { accessToken: null, user: null }
              : { accessToken: 'token', user },
        });
      case `PUT ${FICHA}/cobranca`:
        fixas[FICHA] = {
          ...cliente,
          cobranca: {
            ...corpo,
            cartao: null,
            pixAutomatico: { oferecido: corpo.pixAutomatico, autorizacao: null },
          },
        };

        return route.fulfill({ json: fixas[FICHA] });
      case 'GET /regras':
        return route.fulfill({
          json: regra && url.searchParams.get('tipo') === regra.tipo ? [regra] : [],
        });
      case 'POST /regras':
        regra = { id: 'r1', ...corpo, dados: undefined, rascunho: corpo.dados, versaoAtiva: null };

        return route.fulfill({ json: regra });
      case 'GET /regras/r1/previa':
        return route.fulfill({
          json: {
            sensivel: true,
            texto: 'O link de pagamento vai por e-mail 2 dias antes do vencimento.',
            exemplo: {
              vencimento: '2027-04-10',
              enviadaEm: '2027-04-08',
              tentativasNoCartao: ['2027-04-10', '2027-04-12'],
            },
            previaHash: 'hash-1',
          },
        });
      default:
        return route.fulfill({ json: metodo === 'GET' ? (fixas[path] ?? []) : assinatura });
    }
  });

  return chamadas;
}

const corpos = (chamadas, metodo, path) =>
  chamadas.filter((c) => c.metodo === metodo && c.path === path).map((c) => c.corpo);
const botao = (alvo, name) => alvo.getByRole('button', { name });

async function abrirReembolso(page) {
  await botao(page, /^Mais ações/).click();
  await page.getByRole('menuitem', { name: 'Reembolsar' }).click();

  return page.getByRole('dialog');
}

test('ficha: liga o Asaas com o cartão automático, mandando os três campos', async ({ page }) => {
  const chamadas = await mockApi(page, { cliente: MANUAL });

  await page.goto(FICHA);

  const cartao = page.getByRole('region', { name: 'Cobrança' });

  await expect(cartao.getByText('Manual', { exact: true })).toBeVisible();
  await expect(cartao.getByText('Ambiente de testes')).toBeVisible();
  await botao(cartao, 'Mudar cobrança').click();

  const dialog = page.getByRole('dialog');

  // Nada mudou ainda.
  await expect(botao(dialog, 'Salvar')).toBeDisabled();
  await expect(dialog.getByLabel('Cartão automático')).toHaveCount(0);
  await dialog.getByRole('combobox', { name: 'Origem' }).click();
  await page.getByRole('option', { name: 'Asaas' }).click();
  await expect(dialog.getByText(/recebe por e-mail o link do que está em aberto/)).toBeVisible();
  await dialog.getByRole('switch', { name: 'Cartão automático' }).click();
  await botao(dialog, 'Salvar').click();

  await expect(page.getByText('Cobrança do cliente atualizada.')).toBeVisible();
  await expect(cartao.getByText('Começa depois do primeiro pagamento com cartão')).toBeVisible();

  expect(corpos(chamadas, 'PUT', `${FICHA}/cobranca`)).toEqual([
    { origem: 'asaas', cartaoAutomatico: true, pixAutomatico: false },
  ]);
});

test('ficha: oferece o Pix Automático, que só existe no Asaas', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto(FICHA);

  const cartao = page.getByRole('region', { name: 'Cobrança' });

  await botao(cartao, 'Mudar cobrança').click();

  const dialog = page.getByRole('dialog');

  await dialog.getByRole('switch', { name: 'Pix Automático' }).click();
  await expect(dialog.getByText(/convidado por e-mail/)).toBeVisible();
  await dialog.getByRole('combobox', { name: 'Origem' }).click();
  await page.getByRole('option', { name: 'Manual' }).click();
  await expect(dialog.getByRole('switch')).toHaveCount(0);
  await dialog.getByRole('combobox', { name: 'Origem' }).click();
  await page.getByRole('option', { name: 'Asaas' }).click();
  await botao(dialog, 'Salvar').click();
  await expect(cartao.getByText('Oferecido. O cliente ainda não autorizou')).toBeVisible();

  expect(corpos(chamadas, 'PUT', `${FICHA}/cobranca`)).toEqual([
    { origem: 'asaas', cartaoAutomatico: false, pixAutomatico: true },
  ]);
});

test('ficha: com o Pix ativo, trava o cartão, pergunta antes de desligar e mostra o 409 do débito', async ({
  page,
}) => {
  const rota = `${FICHA}/cobranca`;
  const mensagem = 'Há um débito do Pix Automático marcado. Tente de novo depois do resultado';
  const chamadas = await mockApi(page, {
    cliente: COM_PIX,
    respostas: {
      [`PUT ${rota}`]: (vez) =>
        vez === 1 && erro(409, 'RESOURCE_CONFLICT', mensagem, { debito: [mensagem] }),
    },
  });

  await page.goto(FICHA);
  await expect(page.getByText(/^Ativo desde 10\/04\/2027$/)).toBeVisible();
  await botao(page, 'Mudar cobrança').click();

  const dialog = page.getByRole('dialog');
  const pix = dialog.getByRole('switch', { name: 'Pix Automático' });
  const cartao = dialog.getByRole('switch', { name: 'Cartão automático' });

  await expect(cartao).toBeDisabled();
  await expect(dialog.getByText(/desligue antes o Pix Automático/)).toBeVisible();
  await pix.click();
  await expect(cartao).toBeEnabled();
  await botao(dialog, 'Salvar').click();
  await expect(dialog.getByText('Desligar o Pix Automático deste cliente?')).toBeVisible();
  expect(corpos(chamadas, 'PUT', rota)).toHaveLength(0);

  await botao(dialog, 'Desligar o Pix Automático').click();
  await expect(dialog.getByText(mensagem).first()).toBeVisible();
  await botao(dialog, 'Salvar').click();
  await botao(dialog, 'Desligar o Pix Automático').click();
  await expect(page.getByText('Cobrança do cliente atualizada.')).toBeVisible();

  expect(corpos(chamadas, 'PUT', rota).at(-1)).toEqual({
    origem: 'asaas',
    cartaoAutomatico: false,
    pixAutomatico: false,
  });
});

test('cobranças: o débito em cada estado, sem link e sem parecer falha', async ({ page }) => {
  const com = (id, debito) => ({
    ...COBRANCA,
    id,
    asaas: { ...NO_ASAAS, link: null, debito: { ...DEBITO, ...debito } },
  });

  await mockApi(page, {
    cliente: COM_PIX,
    cobrancas: [
      com('d1', {}),
      com('d2', { em: '2027-05-11', tentativas: 1 }),
      com('d3', { estado: 'recusado', motivo: 'BALANCE_ERROR' }),
      com('d4', { estado: 'falhou' }),
    ],
  });

  await page.goto(DETALHE);
  await expect(page.getByText('Débito em 10/05/2027, pelo Pix Automático.')).toBeVisible();
  await expect(page.getByText('Nova tentativa 1 de 3, em 11/05/2027.')).toBeVisible();
  await expect(page.getByText(/^O banco não debitou\./)).toBeVisible();
  await expect(page.getByText('Código do banco: BALANCE_ERROR')).toBeVisible();
  await expect(page.getByText(/^Débito não realizado\./)).toBeVisible();
  await expect(page.getByText(/debitada sozinha no vencimento/)).toBeVisible();
  await expect(botao(page, /^(Copiar link|Tentar de novo)/)).toHaveCount(0);
});

test('409 de débito: na confirmação e no formulário, mostra a mensagem da API', async ({
  page,
}) => {
  const mensagem = 'Há um débito do Pix Automático marcado. Tente de novo depois do resultado';
  const recusa = erro(409, 'RESOURCE_CONFLICT', mensagem, { debito: [mensagem] });

  await mockApi(page, {
    assinatura: {
      ...ASSINATURA,
      cupom: {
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
      },
    },
    respostas: {
      [`DELETE ${DETALHE}/cupom`]: recusa,
      [`POST ${DETALHE}/cobrancas/b1/pagamento`]: recusa,
    },
  });

  await page.goto(DETALHE);
  await botao(page, 'Tirar cupom').click();

  const pergunta = page.getByRole('alertdialog');

  await botao(pergunta, 'Tirar cupom').click();
  await expect(pergunta.getByText(mensagem).first()).toBeVisible();
  await page.keyboard.press('Escape');

  await botao(page, /^Registrar pagamento/)
    .first()
    .click();

  const dialog = page.getByRole('dialog');

  await dialog.getByRole('combobox', { name: 'Forma' }).click();
  await page.getByRole('option', { name: 'Pix' }).click();
  await botao(dialog, 'Confirmar pagamento').click();
  await expect(dialog.getByText(mensagem).first()).toBeVisible();
});

test('ficha: 409 por falta de dados leva ao primeiro campo que falta', async ({ page }) => {
  const mensagem = 'Preencha razão social, CPF ou CNPJ e e-mail de cobrança antes';

  await mockApi(page, {
    cliente: MANUAL,
    respostas: {
      [`PUT ${FICHA}/cobranca`]: erro(409, 'RESOURCE_CONFLICT', mensagem, { cliente: [mensagem] }),
    },
  });

  await page.goto(FICHA);
  await botao(page, 'Mudar cobrança').click();

  const dialog = page.getByRole('dialog');

  await dialog.getByRole('combobox', { name: 'Origem' }).click();
  await page.getByRole('option', { name: 'Asaas' }).click();
  await botao(dialog, 'Salvar').click();
  await expect(dialog.getByText(mensagem).first()).toBeVisible();
  await botao(dialog, 'Preencher os dados').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByLabel('CPF ou CNPJ')).toBeFocused();
});

for (const [caso, opcoes] of [
  ['OPERADOR', { role: 'OPERADOR' }],
  ['sem configuração', { asaas: { configurado: false, ambiente: null } }],
]) {
  test(`${caso}: vê a situação, sem as ações do Asaas`, async ({ page }) => {
    await mockApi(page, {
      ...opcoes,
      cobrancas: [{ ...COBRANCA, asaas: { ...NO_ASAAS, falha: 'Data inválida' } }],
      assinatura: { ...ASSINATURA, pagamentosForaDaCobranca: [FORA] },
      cliente: {
        ...CLIENTE,
        cobranca: {
          origem: 'asaas',
          cartaoAutomatico: true,
          cartao: { bandeira: 'VISA', final: '8829' },
        },
      },
    });

    await page.goto(FICHA);
    await expect(page.getByText('VISA final 8829')).toBeVisible();
    await expect(botao(page, 'Mudar cobrança')).toHaveCount(0);

    await page.goto(DETALHE);
    await expect(page.getByText(/O Asaas não aceitou uma mudança: Data inválida/)).toBeVisible();
    await expect(page.getByText('O cliente pagou sem haver o que pagar.')).toBeVisible();
    await expect(botao(page, /^(Tentar de novo|Atualizar|Devolver)/)).toHaveCount(0);

    // O link é só leitura: quem vê a cobrança pode copiar.
    await expect(botao(page, /^Copiar link/)).toHaveCount(caso === 'OPERADOR' ? 1 : 0);
  });
}

test('cobranças: link, valor a mais, tarifa e o que cada uma aceita', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await mockApi(page);
  await page.goto(DETALHE);
  await expect(page.getByText('Ambiente de testes')).toBeVisible();
  await expect(page.getByText(/recebe a cobrança por e-mail, com o link do Asaas/)).toBeVisible();

  await botao(page, /^Copiar link/).click();
  await expect(page.getByText('Link copiado.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(LINK);

  const abrir = page.getByRole('link', { name: /^Abrir a cobrança/ });

  await expect(abrir).toHaveAttribute('href', LINK);
  await expect(abrir).toHaveAttribute('target', '_blank');

  await page.getByText('Paga', { exact: true }).click();
  await expect(page.getByText(/^Recebido: R\$\s307,00, com R\$\s7,00 a mais/)).toBeVisible();
  await expect(page.getByText(/^Tarifa do Asaas: R\$\s1,99/)).toBeVisible();
  await expect(page.getByText(/^Confirmado pelo Asaas em/)).toBeVisible();

  await botao(page, /^Mais ações/)
    .nth(1)
    .click();

  await expect(page.getByRole('menuitem')).toHaveText(['Reembolsar']);
});

test('cobranças: falha tenta de novo; recusa, contestação e reembolso em andamento aparecem', async ({
  page,
}) => {
  const rota = `${DETALHE}/asaas/atualizar`;
  const chamadas = await mockApi(page, {
    cobrancas: [
      {
        ...COBRANCA,
        asaas: { ...NO_ASAAS, estado: 'criando', link: null, falha: 'CNPJ inválido' },
      },
      { ...COBRANCA, id: 'b3', asaas: { ...NO_ASAAS, cartaoRecusado: 'saldo insuficiente' } },
      {
        ...PAGA,
        asaas: { ...PAGA.asaas, contestadaEm: '2027-04-10', reembolsoPedidoCentavos: 30700 },
      },
    ],
    respostas: {
      [`POST ${rota}`]: (vez) =>
        vez === 1 && erro(503, 'EXTERNAL_SERVICE_UNAVAILABLE', 'O Asaas não respondeu.'),
    },
  });

  await page.goto(DETALHE);
  await expect(page.getByText('Não foi enviada ao Asaas: CNPJ inválido')).toBeVisible();
  await expect(page.getByText('Cartão recusado: saldo insuficiente')).toBeVisible();
  await expect(page.getByText(/^Contestada em 10\/04\/2027\. Responda no painel/)).toBeVisible();
  await expect(page.getByText(/^Reembolso de R\$\s307,00 em andamento\.$/)).toBeVisible();
  // Tudo já está voltando: a paga não tem mais ações.
  await expect(botao(page, /^Mais ações/)).toHaveCount(2);

  await botao(page, /^Tentar de novo/).click();
  await expect(page.getByText('O Asaas não respondeu.').first()).toBeVisible();
  await botao(page, 'Atualizar').click();
  await expect(page.getByText('Cobranças conferidas no Asaas.')).toBeVisible();
  await expect(page.getByText('O Asaas não respondeu.')).toHaveCount(0);
  expect(corpos(chamadas, 'POST', rota)).toHaveLength(2);
});

test('reembolso em Pix: sai na hora, sem data nem forma, e o 503 repete a chave', async ({
  page,
}) => {
  const rota = `${DETALHE}/cobrancas/b2/reembolsos`;
  const chamadas = await mockApi(page, {
    cobrancas: [PAGA],
    respostas: {
      [`POST ${rota}`]: (vez) =>
        vez === 1 && erro(503, 'EXTERNAL_SERVICE_UNAVAILABLE', 'O Asaas não respondeu.'),
    },
  });

  await page.goto(DETALHE);

  const dialog = await abrirReembolso(page);

  await expect(dialog.getByText(/devolvido ao cliente agora, pelo Asaas/)).toBeVisible();
  await expect(dialog.getByLabel('Devolvido em')).toHaveCount(0);
  await expect(dialog.getByRole('combobox', { name: 'Forma' })).toHaveCount(0);
  await expect(dialog.getByLabel('Valor a devolver (R$)')).toHaveValue('307,00');
  await dialog.getByLabel('Motivo').fill('Cobrado a mais');

  for (const vez of [1, 2]) {
    await dialog.getByRole('button', { name: 'Reembolsar', exact: true }).click();
    await dialog.getByRole('button', { name: /^Reembolsar R\$/ }).click();

    if (vez === 1) {
      await expect(dialog.getByText(/ele não sai duas vezes/)).toBeVisible();
    }
  }

  await expect(page.getByText(/^Reembolso de R\$\s307,00 aceito pelo Asaas\./)).toBeVisible();

  const [primeiro, segundo] = corpos(chamadas, 'POST', rota);

  expect(primeiro).toMatchObject({ valorCentavos: 30700, forma: 'pix', motivo: 'Cobrado a mais' });
  expect(segundo).toEqual(primeiro);
});

test('reembolso recusado pelo Asaas: mostra o motivo; no boleto, é só o registro', async ({
  page,
}) => {
  const mensagem = 'O Asaas recusou: saldo insuficiente';

  await mockApi(page, {
    cobrancas: [PAGA],
    respostas: {
      [`POST ${DETALHE}/cobrancas/b2/reembolsos`]: erro(409, 'RESOURCE_CONFLICT', mensagem, {
        reembolso: [mensagem],
      }),
    },
  });

  await page.goto(DETALHE);

  let dialog = await abrirReembolso(page);

  await dialog.getByLabel('Motivo').fill('Cobrado a mais');
  await dialog.getByRole('button', { name: 'Reembolsar', exact: true }).click();
  await dialog.getByRole('button', { name: /^Reembolsar R\$/ }).click();
  await expect(dialog.getByText(mensagem).first()).toBeVisible();
  await expect(dialog.getByText(/não sai duas vezes/)).toHaveCount(0);

  await page.unrouteAll();

  await mockApi(page, {
    cobrancas: [{ ...PAGA, pagamento: { ...PAGA.pagamento, forma: 'boleto' } }],
  });

  await page.goto(DETALHE);
  dialog = await abrirReembolso(page);
  await expect(dialog.getByText(/Foi pago em Boleto, e o Asaas não devolve/)).toBeVisible();
  await expect(dialog.getByLabel('Devolvido em')).toBeVisible();
  await expect(dialog.getByRole('combobox', { name: 'Forma' })).toBeVisible();
});

test('fora da cobrança: devolve a sobra com confirmação; a próxima paga antes só avisa', async ({
  page,
}) => {
  const rota = `${DETALHE}/pagamentos/f1/devolver`;
  const adiantada = { ...FORA, id: 'f2', sobra: false };
  const chamadas = await mockApi(page, {
    assinatura: { ...ASSINATURA, pagamentosForaDaCobranca: [FORA, adiantada] },
    respostas: {
      [`POST ${rota}`]: {
        json: {
          ...ASSINATURA,
          pagamentosForaDaCobranca: [{ ...FORA, devolucaoPedida: true }, adiantada],
        },
      },
    },
  });

  await page.goto(DETALHE);
  await expect(page.getByText('A cobrança de 10/05/2027 já foi paga.')).toBeVisible();
  await expect(botao(page, 'Devolver')).toHaveCount(1);
  await botao(page, 'Devolver').click();

  const pergunta = page.getByRole('alertdialog');

  await expect(pergunta.getByText(/devolvido ao cliente agora, pelo Asaas \(Pix\)/)).toBeVisible();
  expect(corpos(chamadas, 'POST', rota)).toHaveLength(0);
  await botao(pergunta, /^Devolver R\$\s300,00$/).click();
  await expect(page.getByText('Devolução pedida ao Asaas.')).toBeVisible();
  await expect(page.getByText('Devolução em andamento')).toBeVisible();
  await expect(botao(page, 'Devolver')).toHaveCount(0);
  expect(corpos(chamadas, 'POST', rota)).toHaveLength(1);
});

test('regra: parte do padrão, confere os limites e mostra o exemplo', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/assinaturas/regras');

  const secao = page.getByRole('region', { name: 'Cobrança pelo Asaas' });

  await expect(secao.getByText(/5 dias antes do vencimento/)).toBeVisible();
  await expect(secao.getByText('Ambiente de testes')).toBeVisible();
  await botao(secao, 'Configurar o Asaas').click();

  const dialog = page.getByRole('dialog');

  await dialog.getByLabel('Enviar quantos dias antes do vencimento').fill('2');
  await dialog.getByLabel('Multa por atraso (%)').fill('2,5');
  await botao(dialog, 'Salvar e ver prévia').click();
  await expect(dialog.getByText('Use de 0 a 2%, com até duas casas.')).toBeVisible();
  await dialog.getByLabel('Multa por atraso (%)').fill('1,5');
  await botao(dialog, 'Salvar e ver prévia').click();
  await expect(page.getByText('08/04/2027')).toBeVisible();
  await expect(page.getByText('10/04/2027, 12/04/2027')).toBeVisible();

  expect(corpos(chamadas, 'POST', '/regras')).toEqual([
    {
      tipo: 'assinaturas.cobranca',
      nome: 'Cobrança pelo Asaas',
      dados: {
        antecedenciaDias: 2,
        multaPercentual: 1.5,
        jurosPercentual: 0,
        tentativasDoCartao: 3,
        intervaloDoCartaoDias: 2,
      },
    },
  ]);
});

test('notificação do Pix Automático abre a assinatura', async ({ page }) => {
  await mockApi(page, {
    notificacoes: [
      {
        id: 'n2',
        modulo: 'assinaturas',
        tipo: 'assinaturas.pix_debito_falhou',
        titulo: 'O Pix Automático não foi debitado',
        corpo: 'O cliente recebeu o link comum.',
        dados: { assinaturaId: 's1', envioId: 'f1' },
        lida_em: null,
        created_at: '2027-05-16T12:00:00.000Z',
      },
    ],
  });

  await page.goto('/assinaturas/assinaturas');

  await botao(page, /^Notificações/)
    .first()
    .click();

  await page.getByText('O Pix Automático não foi debitado').click();
  await expect(page).toHaveURL(new RegExp(`${DETALHE}$`));
});

test('notificação do Asaas abre a assinatura', async ({ page }) => {
  await mockApi(page, {
    notificacoes: [
      {
        id: 'n1',
        modulo: 'assinaturas',
        tipo: 'assinaturas.asaas_sobra',
        titulo: 'Pagamento sem cobrança em aberto',
        corpo: 'Confira na assinatura.',
        dados: { assinaturaId: 's1', envioId: 'f1' },
        lida_em: null,
        created_at: '2027-05-06T12:00:00.000Z',
      },
    ],
  });

  await page.goto('/assinaturas/assinaturas');

  await botao(page, /^Notificações/)
    .first()
    .click();

  await page.getByText('Pagamento sem cobrança em aberto').click();
  await expect(page).toHaveURL(new RegExp(`${DETALHE}$`));
});

test('regra antiga, sem o intervalo do cartão: mostra o padrão e o reenvia', async ({ page }) => {
  const regra = {
    id: 'r9',
    tipo: 'assinaturas.cobranca',
    nome: 'Cobrança pelo Asaas',
    versaoAtiva: null,
    rascunho: {
      antecedenciaDias: 5,
      multaPercentual: 0,
      jurosPercentual: 0,
      tentativasDoCartao: 3,
    },
  };
  let recusar = true;
  const chamadas = await mockApi(page, {
    respostas: {
      'GET /regras/r9/previa': erro(500, 'INTERNAL_ERROR', 'Falha'),
      get 'PUT /regras/r9/rascunho'() {
        return recusar
          ? erro(400, 'VALIDATION_ERROR', 'Dados inválidos', {
              'dados.intervaloDoCartaoDias': ['Recusado pela API'],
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
  const campo = dialog.getByLabel('Dias entre as tentativas no cartão');

  await botao(page.getByRole('region', { name: 'Cobrança pelo Asaas' }), 'Editar').click();
  await expect(campo).toHaveValue('2');
  await campo.fill('11');
  await botao(dialog, 'Salvar e ver prévia').click();
  await expect(campo).toHaveAttribute('aria-invalid', 'true');
  await campo.fill('2');
  await botao(dialog, 'Salvar e ver prévia').click();
  await expect(dialog.getByText('Recusado pela API').first()).toBeVisible();
  await expect(campo).toBeFocused();

  recusar = false;
  await botao(dialog, 'Salvar e ver prévia').click();
  await expect(campo).toHaveCount(0);

  expect(corpos(chamadas, 'PUT', '/regras/r9/rascunho').at(-1).dados).toEqual({
    ...regra.rascunho,
    intervaloDoCartaoDias: 2,
  });
});
