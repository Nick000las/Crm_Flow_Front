import { expect, test } from '@playwright/test';

const DETALHE = '/assinaturas/assinaturas/s1';
const NOTAS = '/assinaturas/notas';
const FATURA_DA_MATIZ = `${DETALHE}/cobrancas/b1/fatura`;
const LINK = 'https://asaas.example/i/abc';
const NOTA_NA_CONTA = {
  estado: 'emitida',
  numero: '1021',
  codigoVerificacao: 'ABC123',
  linkPdf: 'https://asaas.example/nota.pdf',
  linkXml: null,
};
const RESUMO = {
  id: 'b1',
  numero: 42,
  estado: 'paga',
  vencimento: '2027-04-10',
  periodoInicio: '2027-04-10',
  periodoFim: '2027-05-10',
  totalCentavos: 30600,
  reembolsadoCentavos: 5000,
  nota: NOTA_NA_CONTA,
};
const FATURA = {
  ...RESUMO,
  emitidaEm: '2027-04-10',
  itens: [{ tipo: 'plano', descricao: 'Plano Pro', quantidade: 1, valorCentavos: 30000 }],
  valorCentavos: 30000,
  descontoCentavos: 0,
  acrescimoCentavos: 600,
  emissor: { razaoSocial: 'Matiz', documento: '11222333000181', endereco: null },
  cliente: {
    nome: 'Estúdio Exemplo',
    razaoSocial: 'Estúdio Exemplo Ltda',
    documento: null,
    inscricaoMunicipal: null,
    endereco: { logradouro: 'Rua A', numero: '10', cidade: 'Blumenau', uf: 'SC', cep: null },
  },
  pagamento: { pagoEm: '2027-04-10', forma: 'pix' },
  creditos: [{ numero: 3, valorCentavos: 5000, data: '2027-04-12', forma: 'pix' }],
  link: null,
};
const ABERTA = {
  ...FATURA,
  id: 'b2',
  numero: 43,
  estado: 'aberta',
  totalCentavos: 30000,
  acrescimoCentavos: 0,
  reembolsadoCentavos: 0,
  nota: null,
  pagamento: null,
  creditos: [],
  link: LINK,
};
const NOTA = {
  id: 'n1',
  estado: 'erro',
  ambiente: 'producao',
  cliente: { id: 'c1', nome: 'Estúdio Exemplo' },
  assinaturaId: 's1',
  cobrancaId: 'b1',
  fatura: 42,
  valorCentavos: 30000,
  numero: null,
  codigoVerificacao: null,
  linkPdf: null,
  linkXml: null,
  falha: 'Inscrição municipal inválida',
  faltando: [],
  cancelamentoPedido: false,
  podeEmitir: true,
  podeCancelar: false,
  emitidaEm: null,
  criadaEm: '2027-04-10T15:02:00.000Z',
};
const EMITIDA = {
  ...NOTA,
  id: 'n2',
  fatura: 40,
  estado: 'emitida',
  numero: '1020',
  linkPdf: 'https://asaas.example/1020.pdf',
  falha: null,
  podeEmitir: false,
  podeCancelar: true,
  emitidaEm: '2027-04-10T15:10:00.000Z',
};
const CANCELADA = {
  ...EMITIDA,
  id: 'n3',
  fatura: 39,
  estado: 'cancelada',
  numero: '1019',
  podeEmitir: true,
  podeCancelar: false,
};
const PENDENTE = {
  ...NOTA,
  id: 'n4',
  fatura: 38,
  estado: 'pendente',
  falha: null,
  faltando: ['documento'],
  podeEmitir: false,
};
const NEGADA = {
  ...EMITIDA,
  id: 'n5',
  fatura: 37,
  estado: 'cancelamento_negado',
  falha: 'Prazo vencido',
  podeCancelar: false,
};
const COBRANCA = {
  id: 'b1',
  numero: 42,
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
  reembolsadoCentavos: 5000,
  reembolsos: [
    {
      id: 'r1',
      numero: 3,
      valorCentavos: 5000,
      devolvidoEm: '2027-04-12',
      forma: 'pix',
      motivo: 'Cortesia',
    },
  ],
  estado: 'paga',
  pagamento: {
    pagoEm: '2027-04-10',
    forma: 'pix',
    observacao: null,
    registradoEm: '2027-04-10T14:03:00.000Z',
  },
  criadaEm: '2027-04-05T12:00:00.000Z',
  itens: FATURA.itens,
  asaas: null,
  nota: {
    id: 'n1',
    estado: 'erro',
    numero: null,
    codigoVerificacao: null,
    linkPdf: null,
    linkXml: null,
    falha: 'Inscrição municipal inválida',
  },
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
  emAbertoCentavos: 0,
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
const CLIENTE = {
  id: 'c1',
  nome: 'Estúdio Exemplo',
  empresa: { id: 'e1', status: 'active', trialAte: null },
  faltando: [],
  cobranca: { origem: 'manual', cartaoAutomatico: false, cartao: null },
};
const erro = (status, code, message, fields) => ({
  status,
  json: { statusCode: status, error: { code, message, fields } },
});
const pagina = (itens) => ({ itens, total: itens.length, page: 1, perPage: 25 });

/** API em memória. `respostas`: por `MÉTODO caminho`; uma função recebe a vez e a URL. */
async function mockApi(page, { role = 'DONO', impersonacao, respostas = {} } = {}) {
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
  let regra = null;
  const fixas = {
    '/me': user,
    '/auth/me': user,
    '/auth/settings': { nome: user.nome, email: user.email, role, mfaAtivo: false },
    '/notificacoes': { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 },
    '/conta/pix-automatico': { situacao: 'nao_oferecido' },
    '/conta/faturas': { itens: [ABERTA, RESUMO], total: 2, page: 1, perPage: 20 },
    '/conta/faturas/b1': FATURA,
    '/conta/faturas/b2': ABERTA,
    '/assinaturas/opcoes': {
      formasPagamento: ['pix'],
      formasDoPagamento: ['pix', 'boleto'],
      ciclos: ['mensal', 'anual'],
      permissoes: { editarCliente: true, editarAssinatura: role === 'DONO' },
      asaas: { configurado: true, ambiente: 'producao' },
    },
    '/assinaturas/clientes': pagina([CLIENTE]),
    '/assinaturas/clientes/c1': CLIENTE,
    [NOTAS]: pagina([NOTA, EMITIDA, CANCELADA, PENDENTE, NEGADA]),
    [DETALHE]: ASSINATURA,
    [`${DETALHE}/cobrancas`]: pagina([COBRANCA]),
    [`${DETALHE}/eventos`]: pagina([
      {
        id: 'v1',
        tipo: 'nota_emitida',
        dados: { notaId: 'n1', cobrancaId: 'b1', numero: '1021', valorCentavos: 30000 },
        autor: null,
        criadoEm: '2027-04-10T15:10:00.000Z',
      },
    ]),
    [FATURA_DA_MATIZ]: { ...FATURA, link: LINK },
  };

  await page.route('**/api/**', (route) => {
    const requisicao = route.request();
    const url = new URL(requisicao.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = requisicao.method();
    const corpo = requisicao.postDataJSON?.() ?? null;

    chamadas.push({ metodo, path, corpo, query: url.search });

    const vez = chamadas.filter((c) => c.metodo === metodo && c.path === path).length;
    const propria = respostas[`${metodo} ${path}`];
    const resposta = typeof propria === 'function' ? propria(vez, url) : propria;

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
            texto: 'Cada pagamento gera uma nota. Confira com o contador antes de ativar.',
            exemplo: { valorCentavos: 30000, valor: 'R$ 300,00', issCentavos: 600 },
            previaHash: 'hash-1',
          },
        });
      default:
        return route.fulfill({ json: fixas[path] ?? [] });
    }
  });

  return chamadas;
}

const botao = (alvo, name) => alvo.getByRole('button', { name });
const pedidos = (chamadas, metodo, path) =>
  chamadas.filter((c) => c.metodo === metodo && c.path === path);

test('conta: lista de faturas, e a paga com crédito, nota e o aviso de que não é fiscal', async ({
  page,
}) => {
  await mockApi(page);
  await page.goto('/configuracoes');
  await expect(page.getByText('Nota fiscal nº 1021')).toBeVisible();
  await page.getByRole('link', { name: 'Fatura nº 42' }).click();

  const folha = page.getByRole('article', { name: 'Fatura nº 42' });

  await expect(folha.getByText('Este documento não é uma nota fiscal.')).toBeVisible();

  await expect(
    folha.getByText(/^Documento de crédito nº 3, R\$\s50,00 devolvidos em 12\/04\/2027$/),
  ).toBeVisible();

  await expect(folha.getByText('CPF/CNPJ 11.222.333/0001-81')).toBeVisible();
  await expect(folha.getByText('Período: De 10/04/2027 a 09/05/2027')).toBeVisible();
  await expect(folha.getByText('Rua A, 10 · Blumenau/SC')).toBeVisible();
  await expect(folha.getByText(/^R\$\s306,00$/)).toBeVisible();
  await expect(folha.getByText('Código de verificação: ABC123')).toBeVisible();
  await expect(folha.getByRole('link', { name: /^PDF/ })).toHaveAttribute('target', '_blank');
  await expect(folha.getByRole('link', { name: /^XML/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /^Pagar/ })).toHaveCount(0);
});

test('conta: em aberto mostra "Pagar"; imprimir chama o navegador e sai só a folha', async ({
  page,
}) => {
  await mockApi(page);

  await page.addInitScript(() => {
    window.impressoes = 0;

    window.print = () => {
      window.impressoes += 1;
    };
  });

  await page.goto('/configuracoes/faturas/b2');
  await expect(page.getByRole('link', { name: /^Pagar/ })).toHaveAttribute('href', LINK);
  await botao(page, 'Imprimir').click();
  expect(await page.evaluate(() => window.impressoes)).toBe(1);

  await page.emulateMedia({ media: 'print' });
  await expect(page.getByText('Este documento não é uma nota fiscal.')).toBeVisible();
  await expect(botao(page, 'Imprimir')).toBeHidden();
  await expect(page.getByRole('link', { name: /^Pagar/ })).toBeHidden();
  await expect(page.getByRole('navigation', { name: 'Módulos' })).toBeHidden();

  // Fora da folha, a impressão das outras telas não muda.
  await page.goto('/configuracoes');
  await expect(page.getByRole('heading', { name: 'Minha conta' })).toBeVisible();
});

test('conta: OPERADOR e suporte nem pedem; sem o módulo no servidor, o cartão some', async ({
  page,
  context,
}) => {
  const suporte = {
    id: 'i1',
    modo: 'leitura',
    expiraEm: '2099-01-01T00:00:00.000Z',
    modulosSensiveis: [],
  };

  for (const opcoes of [{ role: 'OPERADOR' }, { impersonacao: suporte }]) {
    const aba = await context.newPage();
    const chamadas = await mockApi(aba, opcoes);

    await aba.goto('/configuracoes/faturas/b1');
    await expect(aba).toHaveURL(/\/configuracoes$/);
    await expect(aba.getByRole('heading', { name: 'Minha conta' })).toBeVisible();
    await expect(aba.getByText('Faturas', { exact: true })).toHaveCount(0);
    expect(chamadas.some(({ path }) => path.startsWith('/conta/faturas'))).toBe(false);
  }

  const chamadas = await mockApi(page, {
    respostas: { 'GET /conta/faturas': erro(404, 'RESOURCE_NOT_FOUND', 'Não cobra') },
  });

  await page.goto('/configuracoes');
  await expect.poll(() => pedidos(chamadas, 'GET', '/conta/faturas').length).toBe(1);
  await expect(page.getByText('Faturas', { exact: true })).toHaveCount(0);
});

test('notas: filtra por situação e cliente, e mostra os casos que pedem atenção', async ({
  page,
}) => {
  const chamadas = await mockApi(page);

  await page.goto(NOTAS);
  await expect(page.getByText('Inscrição municipal inválida')).toBeVisible();

  await expect(page.getByRole('link', { name: 'Completar o cadastro' })).toHaveAttribute(
    'href',
    '/assinaturas/clientes/c1',
  );

  await expect(page.getByText(/continua valendo\. Fale com o contador/)).toBeVisible();

  await page.getByRole('combobox', { name: 'Situação da nota' }).click();
  await page.getByRole('option', { name: 'Não emitida' }).click();
  await botao(page, 'Todos os clientes').click();
  await botao(page.getByRole('dialog'), /Estúdio Exemplo/).click();
  await expect(botao(page, 'Cliente: Estúdio Exemplo')).toBeVisible();

  await expect
    .poll(() => pedidos(chamadas, 'GET', NOTAS).at(-1).query)
    .toBe('?page=1&perPage=25&estado=erro&clienteId=c1');

  await botao(page, 'Ver todos os clientes').click();
  await expect(botao(page, 'Todos os clientes')).toBeVisible();
});

test('notas: os botões seguem a API, e o OPERADOR só lê', async ({ page, context }) => {
  await mockApi(page);
  await page.goto(NOTAS);
  await expect(botao(page, /^Tentar de novo a nota/)).toHaveCount(1);
  await expect(botao(page, /^Emitir de novo a nota/)).toHaveCount(1);
  await expect(botao(page, /^Cancelar a nota/)).toHaveCount(1);

  const outra = await context.newPage();

  await mockApi(outra, { role: 'OPERADOR' });
  await outra.goto(NOTAS);
  await expect(outra.getByText('Inscrição municipal inválida')).toBeVisible();
  await expect(botao(outra, /^(Tentar|Emitir|Cancelar)/)).toHaveCount(0);
});

test('notas: emitir pede uma vez só e relê; o 409 mostra a mensagem', async ({ page }) => {
  const mensagem = 'Esta nota não pode ser emitida: ela já existe ou o pagamento voltou';
  const nova = { ...CANCELADA, id: 'n9', estado: 'processando', numero: null, podeEmitir: false };
  const chamadas = await mockApi(page, {
    respostas: {
      [`POST ${NOTAS}/n1/emitir`]: erro(409, 'RESOURCE_CONFLICT', mensagem, { nota: [mensagem] }),
      [`POST ${NOTAS}/n3/emitir`]: { json: nova },
      [`GET ${NOTAS}`]: () =>
        pedidos(chamadas, 'POST', `${NOTAS}/n3/emitir`).length > 0 && {
          json: pagina([nova, CANCELADA]),
        },
    },
  });

  await page.goto(NOTAS);
  await botao(page, /^Tentar de novo a nota/).click();
  await expect(page.getByText(mensagem).first()).toBeVisible();
  await expect.poll(() => pedidos(chamadas, 'GET', NOTAS).length).toBeGreaterThan(1);

  await botao(page, /^Emitir de novo a nota/).click();

  const pergunta = page.getByRole('alertdialog');

  await expect(pergunta.getByText(/Será criada outra nota para a fatura nº 39/)).toBeVisible();
  await botao(pergunta, 'Emitir de novo').click();
  await expect(page.getByText(/^Esperando a prefeitura\. Pode demorar/)).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(3);
  expect(pedidos(chamadas, 'POST', `${NOTAS}/n3/emitir`)).toHaveLength(1);
  expect(pedidos(chamadas, 'POST', `${NOTAS}/n3/emitir`)[0].corpo).toBeNull();
});

test('notas: cancelar pede motivo; "Tentar todas de novo" diz quantas', async ({ page }) => {
  const chamadas = await mockApi(page, {
    respostas: {
      [`POST ${NOTAS}/n2/cancelar`]: { json: { ...EMITIDA, estado: 'cancelando' } },
      [`POST ${NOTAS}/tentar-de-novo`]: { json: { marcadas: 7 } },
    },
  });

  await page.goto(NOTAS);
  await botao(page, /^Cancelar a nota/).click();

  const dialog = page.getByRole('dialog');

  await botao(dialog, 'Cancelar nota').click();
  await expect(dialog.getByText(/Escreva o motivo/)).toBeVisible();
  await dialog.getByLabel('Motivo').fill('Valor errado');
  await botao(dialog, 'Cancelar nota').click();
  await expect(page.getByText(/^Cancelamento em andamento\. Pode demorar/)).toBeVisible();

  expect(pedidos(chamadas, 'POST', `${NOTAS}/n2/cancelar`).map((c) => c.corpo)).toEqual([
    { motivo: 'Valor errado' },
  ]);

  await botao(page, 'Tentar todas de novo').click();
  await expect(page.getByText('7 notas serão tentadas de novo em até uma hora.')).toBeVisible();
});

test('cobranças: número, estado da nota, crédito e o atalho para a fatura, sem "Pagar"', async ({
  page,
}) => {
  await mockApi(page);
  await page.goto(DETALHE);
  await expect(page.getByText('· Fatura nº 42')).toBeVisible();
  await expect(page.getByText('Não emitida')).toBeVisible();
  await expect(page.getByText('Inscrição municipal inválida')).toBeVisible();

  await expect(page.getByRole('link', { name: 'Ver nas notas' })).toHaveAttribute(
    'href',
    `${NOTAS}?clienteId=c1`,
  );

  await page.getByText('· Fatura nº 42').click();
  await expect(page.getByText('Documento de crédito nº 3')).toBeVisible();

  await page.getByRole('tab', { name: 'Histórico' }).click();
  await expect(page.getByText('Nota fiscal emitida')).toBeVisible();
  await page.getByRole('tab', { name: 'Cobranças' }).click();

  await page.getByRole('link', { name: 'Ver fatura nº 42' }).click();
  await expect(page.getByRole('article', { name: 'Fatura nº 42' })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Pagar/ })).toHaveCount(0);
});

test('regra: busca o serviço, abre o avançado com erro e manda os dados do contrato', async ({
  page,
}) => {
  const chamadas = await mockApi(page, {
    respostas: {
      [`GET ${NOTAS}/servicos`]: (vez) =>
        vez === 1
          ? erro(503, 'EXTERNAL_SERVICE_UNAVAILABLE', 'O Asaas não respondeu.')
          : { json: [{ id: '77', nome: 'Licenciamento de programas' }] },
    },
  });

  await page.goto('/assinaturas/regras');

  const secao = page.getByRole('region', { name: 'Nota fiscal' });

  await expect(secao.getByText('Emissão desligada')).toBeVisible();
  await botao(secao, 'Configurar a nota fiscal').click();

  const dialog = page.getByRole('dialog');

  await expect(dialog.getByText(/^Confira com o contador antes de ativar/)).toBeVisible();
  await expect(botao(dialog, 'Adicionar campo')).toBeHidden();

  await dialog.getByRole('searchbox').fill('soft');
  await expect(dialog.getByText('O Asaas não respondeu.')).toBeVisible();
  await dialog.getByRole('searchbox').fill('software');
  await botao(dialog, 'Licenciamento de programas').click();
  await expect(dialog.getByText('Da lista da prefeitura')).toBeVisible();

  await dialog.getByLabel('CPF ou CNPJ').fill('11222333000181');
  await dialog.getByLabel('ISS', { exact: true }).fill('5,5');
  await botao(dialog, /^Campos avançados/).click();
  await botao(dialog, 'Adicionar campo').click();
  await dialog.getByLabel('Nome', { exact: true }).fill('ibs1');
  await botao(dialog, /^Campos avançados/).click();
  await botao(dialog, 'Salvar e ver prévia').click();

  await expect(dialog.getByText('Use de 0 a 5%, com até duas casas.')).toBeVisible();
  await expect(dialog.getByText(/só com letras\.$/).last()).toBeVisible();
  await dialog.getByLabel('ISS', { exact: true }).fill('2,5');
  await dialog.getByLabel('Nome', { exact: true }).fill('ibs');
  await dialog.getByRole('combobox', { name: 'Tipo' }).click();
  await page.getByRole('option', { name: 'Número' }).click();
  await dialog.getByLabel('Valor', { exact: true }).fill('0,1');
  await botao(dialog, 'Salvar e ver prévia').click();
  await expect(page.getByText(/^Nota de R\$\s300,00, com R\$\s6,00 de ISS\.$/)).toBeVisible();

  expect(pedidos(chamadas, 'POST', '/regras').map((c) => c.corpo)).toEqual([
    {
      tipo: 'assinaturas.nota',
      nome: 'Nota fiscal',
      dados: {
        emissor: { razaoSocial: 'Matiz', documento: '11222333000181', endereco: null },
        servico: { id: '77', codigo: null, nome: 'Licenciamento de programas' },
        descricao: 'Licença de uso de software',
        observacoes: null,
        impostos: { iss: 2.5, retemIss: false, pis: 0, cofins: 0, csll: 0, inss: 0, ir: 0 },
        incluirAcrescimos: false,
        camposAvancados: { ibs: 0.1 },
      },
    },
  ]);
});

for (const [quando, rota] of [
  ['na prévia', 'GET /regras/r9/previa'],
  ['ao ativar', 'POST /regras/r9/ativar'],
]) {
  test(`regra com o CNPJ do exemplo: a recusa ${quando} leva ao campo do CNPJ`, async ({
    page,
  }) => {
    const recusa = 'Troque o CNPJ do exemplo pelo da sua empresa';
    const regra = {
      id: 'r9',
      tipo: 'assinaturas.nota',
      nome: 'Nota fiscal',
      versaoAtiva: null,
      rascunho: {
        emissor: { razaoSocial: 'Matiz', documento: '11444777000161', endereco: null },
        servico: { id: '77', codigo: null, nome: 'Licenciamento de programas' },
        descricao: 'Licença de uso de software',
        observacoes: null,
        impostos: { iss: 2, retemIss: false, pis: 0, cofins: 0, csll: 0, inss: 0, ir: 0 },
        incluirAcrescimos: false,
        camposAvancados: {},
      },
    };

    await mockApi(page, {
      respostas: {
        'GET /regras': (_, url) => ({
          json: url.searchParams.get('tipo') === regra.tipo ? [regra] : [],
        }),
        'GET /regras/r9/previa': {
          json: {
            sensivel: true,
            texto: 'Emitida por Matiz, CNPJ 11.444.777/0001-61.',
            exemplo: { valorCentavos: 30000, issCentavos: 600 },
            previaHash: 'hash-1',
          },
        },
        [rota]: erro(400, 'VALIDATION_ERROR', 'Dados inválidos', {
          'dados.emissor.documento': [recusa],
        }),
      },
    });

    await page.goto('/assinaturas/regras');

    const dialog = page.getByRole('dialog');

    await botao(page.getByRole('region', { name: 'Nota fiscal' }), /ativar/i).click();

    if (rota.startsWith('POST')) {
      await expect(dialog.getByText(/CNPJ 11\.444\.777/)).toBeVisible();
      await botao(dialog, 'Confirmar e ativar').click();
    }

    await expect(dialog.locator('p:not(.sr-only)', { hasText: recusa })).toBeVisible();
    await botao(dialog, 'Corrigir a regra').click();
    await expect(dialog.getByLabel('CPF ou CNPJ')).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog.getByText(recusa)).toBeVisible();
    await dialog.getByLabel('CPF ou CNPJ').fill('11222333000181');
    await expect(dialog.getByText(recusa)).toHaveCount(0);
  });
}
