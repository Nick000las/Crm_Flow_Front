import { expect, test } from '@playwright/test';

const ROTA = '/configuracoes/equipe';
const EU = {
  id: 'u1',
  nome: 'Bruno Lima',
  email: 'bruno@empresa.test',
  role: 'DONO',
  situacao: 'ativo',
  criadoEm: '2026-12-01T12:00:00.000Z',
  convite: null,
};
const CAIO = { ...EU, id: 'u2', nome: 'Caio Reis', email: 'caio@empresa.test', role: 'OPERADOR' };
const ANA = {
  ...CAIO,
  id: 'u3',
  nome: 'Ana Souza',
  email: 'ana@empresa.test',
  situacao: 'convidado',
  convite: {
    enviadoEm: '2026-12-23T12:00:00.000Z',
    expiraEm: '2026-12-30T12:00:00.000Z',
    envio: 'falhou',
    convidadoPor: { id: 'u1', nome: 'Bruno Lima' },
  },
};
const DUDA = {
  ...ANA,
  id: 'u4',
  nome: 'Duda Alves',
  email: 'duda@empresa.test',
  situacao: 'vencido',
  convite: { ...ANA.convite, envio: 'enviado' },
};
const EVA = {
  ...CAIO,
  id: 'u5',
  nome: 'Eva Dias',
  email: 'eva@empresa.test',
  situacao: 'desativado',
};
const LISTA = {
  itens: [ANA, EU, CAIO, DUDA, EVA],
  total: 5,
  page: 1,
  perPage: 25,
  contagem: { ativo: 2, convidado: 1, vencido: 1, desativado: 1 },
};
const erro = (status, code, message, extras = {}) => ({
  status,
  headers: { 'Access-Control-Expose-Headers': 'Retry-After', ...extras.headers },
  json: { statusCode: status, error: { code, message, fields: extras.fields } },
});
const botao = (alvo, name) => alvo.getByRole('button', { name });
const pedidos = (chamadas, metodo, path) =>
  chamadas.filter((c) => c.metodo === metodo && c.path === path);

/** API em memória. `respostas`: por `MÉTODO caminho`; uma função recebe o pedido. */
async function mockApi(page, { user: mudancas = {}, logado = true, respostas = {} } = {}) {
  const user = {
    ...EU,
    tenantId: 't1',
    modulosAtivos: ['crm'],
    featuresAtivas: [],
    ...mudancas,
  };
  const chamadas = [];
  const sessao = logado ? { accessToken: 'token', user } : { accessToken: null, user: null };
  const fixas = {
    'GET /auth/session': sessao,
    'GET /me': { user },
    'GET /auth/settings': { nome: user.nome, email: user.email, role: user.role, mfaAtivo: false },
    'GET /notificacoes': { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 },
    'GET /equipe': LISTA,
  };
  const nadaAberto = { total: 0, itens: [] };

  await page.route('**/api/**', (route) => {
    const requisicao = route.request();
    const url = new URL(requisicao.url());
    const path = url.pathname.replace(/^\/api/, '');
    const chave = `${requisicao.method()} ${path}`;
    const chamada = {
      metodo: requisicao.method(),
      path,
      query: url.search,
      corpo: requisicao.postDataJSON?.() ?? null,
      token: requisicao.headers().authorization ?? null,
    };

    chamadas.push(chamada);

    if (url.searchParams.get('scope') === 'admin') {
      return route.fulfill({ json: { accessToken: null, user: null } });
    }

    const propria = respostas[chave];
    const resposta = typeof propria === 'function' ? propria(chamada) : propria;

    return route.fulfill(
      resposta || { json: fixas[chave] ?? (path.endsWith('/em-aberto') ? nadaAberto : []) },
    );
  });

  return chamadas;
}

test('lista: chega por Minha conta, com contagem, busca, filtro e as ações de cada situação', async ({
  page,
}) => {
  const chamadas = await mockApi(page);

  await page.goto('/configuracoes');
  await page.getByRole('link', { name: 'Ver a equipe' }).click();
  await expect(page.getByRole('heading', { name: 'Equipe', level: 1 })).toBeVisible();

  const linha = (nome) =>
    page.getByRole('row').filter({ has: page.getByRole('button', { name: `Editar ${nome}` }) });

  await expect(linha('Bruno Lima').getByRole('button')).toHaveText([/^Editar/]);
  await expect(linha('Caio Reis').getByRole('button')).toHaveText([/^Editar/, /^Desativar/]);
  await expect(linha('Eva Dias').getByRole('button')).toHaveText([/^Editar/, /^Reativar/]);

  for (const nome of ['Ana Souza', 'Duda Alves']) {
    await expect(linha(nome).getByRole('button')).toHaveText([
      /^Reenviar/,
      /^Editar/,
      /^Cancelar convite/,
    ]);
  }

  await expect(linha('Ana Souza').getByText(/O e-mail não chegou/)).toBeVisible();
  await expect(linha('Duda Alves').getByText(/Venceu em 30\/12\/2026/)).toBeVisible();

  await expect(page.getByRole('group', { name: 'Situação' }).getByRole('button')).toHaveText([
    'Todos5',
    'Ativos2',
    'Convidados1',
    'Convites vencidos1',
    'Desativados1',
  ]);

  await botao(page, /^Convidados/).click();
  await page.getByRole('searchbox').fill('ana');

  await expect
    .poll(() => pedidos(chamadas, 'GET', '/equipe').at(-1).query)
    .toBe('?page=1&perPage=25&busca=ana&situacao=convidado');
});

test('no celular, cada pessoa é um cartão com as ações à vista', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await mockApi(page);
  await page.goto(ROTA);

  const cartao = page
    .getByRole('list', { name: 'Equipe' })
    .getByRole('listitem')
    .filter({ hasText: 'Ana Souza' });

  await expect(cartao).toContainText('Convidado');

  for (const nome of [/^Reenviar/, /^Editar/, /^Cancelar convite/]) {
    const caixa = await botao(cartao, nome).boundingBox();

    expect(caixa.x).toBeGreaterThanOrEqual(0);
    expect(caixa.x + caixa.width).toBeLessThanOrEqual(320);
  }

  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('OPERADOR não vê a tela; o suporte vê sem botões', async ({ page, context }) => {
  const chamadas = await mockApi(page, { user: { role: 'OPERADOR' } });

  await page.goto(ROTA);
  await expect(page).toHaveURL(/\/configuracoes$/);
  await expect(page.getByRole('heading', { name: 'Minha conta' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver a equipe' })).toHaveCount(0);
  expect(chamadas.some(({ path }) => path.startsWith('/equipe'))).toBe(false);

  const aba = await context.newPage();

  const doSuporte = await mockApi(aba, {
    user: {
      impersonacao: {
        id: 'i1',
        modo: 'acao',
        expiraEm: '2099-01-01T00:00:00.000Z',
        modulosSensiveis: [],
      },
    },
  });

  await aba.goto(ROTA);
  await expect(aba.getByText('Caio Reis')).toBeVisible();

  await expect(botao(aba, /^(Convidar|Editar|Desativar|Reativar|Reenviar|Cancelar)/)).toHaveCount(
    0,
  );

  await expect(aba.getByRole('tab', { name: 'Histórico' })).toBeVisible();
  // Sem botão, não há por que contar.
  expect(doSuporte.some(({ path }) => path.endsWith('/em-aberto'))).toBe(false);
});

test('convidar: valida, mostra o erro da API na linha e o resultado de cada e-mail', async ({
  page,
}) => {
  const emails = ['nova@x.test', 'ana@empresa.test', 'eva@empresa.test', 'fora@x.test'];
  const chamadas = await mockApi(page, {
    respostas: {
      'POST /equipe/convites': ({ corpo }) =>
        corpo.convites[0].nome
          ? erro(400, 'VALIDATION_ERROR', 'Revise os dados', {
              fields: { 'convites.0.nome': ['Informe só o nome'] },
            })
          : {
              json: {
                resultados: [
                  { email: emails[0], resultado: 'convidado', usuarioId: 'u9' },
                  { email: emails[1], resultado: 'ja_convidado', usuarioId: 'u3' },
                  { email: emails[2], resultado: 'desativado', usuarioId: 'u5' },
                  { email: emails[3], resultado: 'email_indisponivel', usuarioId: null },
                ],
              },
            },
      'POST /equipe/u3/convite/reenviar': { json: ANA },
      'POST /equipe/u5/reativar': { json: { ...EVA, situacao: 'ativo' } },
    },
  });

  await page.goto(ROTA);
  await botao(page, 'Convidar').click();

  const dialog = page.getByRole('dialog');
  const pessoa = (numero) => dialog.getByRole('group', { name: `Pessoa ${numero}` });

  await botao(dialog, 'Enviar convite').click();
  await expect(dialog.getByText('Informe um e-mail válido.')).toBeVisible();
  await pessoa(1).getByLabel('E-mail').fill(emails[0]);
  await pessoa(1).getByLabel('Nome (opcional)').fill('golpe.com');

  for (const [indice, email] of emails.slice(1).entries()) {
    await botao(dialog, 'Adicionar pessoa').click();

    await pessoa(indice + 2)
      .getByLabel('E-mail')
      .fill(email);
  }

  await botao(dialog, 'Enviar 4 convites').click();
  await expect(pessoa(1).getByText('Informe só o nome')).toBeVisible();
  await pessoa(1).getByLabel('Nome (opcional)').fill('');
  await botao(dialog, 'Enviar 4 convites').click();
  await expect(dialog.getByText('1 de 4 convites enviados.')).toBeVisible();

  const itens = dialog.getByRole('listitem');

  await expect(itens).toHaveCount(4);
  await expect(itens.nth(0)).toContainText('Convite enviado');
  await expect(itens.nth(3)).toContainText('não pode ser usado');
  await botao(itens.nth(1), /^Reenviar/).click();
  await expect(itens.nth(1)).toContainText('Convite reenviado');
  await botao(itens.nth(2), /^Reativar/).click();
  await expect(itens.nth(2)).toContainText('Reativado');

  expect(pedidos(chamadas, 'POST', '/equipe/convites')[1].corpo).toEqual({
    convites: emails.map((email) => ({ email, role: 'OPERADOR' })),
  });
});

test('reenviar: o 429 trava só aquele botão, pelo tempo do Retry-After', async ({ page }) => {
  await mockApi(page, {
    respostas: {
      'POST /equipe/u3/convite/reenviar': erro(429, 'RATE_LIMITED', 'Espere um minuto.', {
        headers: { 'Retry-After': '3' },
      }),
      'POST /equipe/u4/convite/reenviar': erro(429, 'RATE_LIMITED', 'Tente amanhã.'),
    },
  });

  await page.goto(ROTA);

  const deAna = botao(page.getByRole('row').filter({ hasText: 'Ana Souza' }), /^Reenviar/);
  const deDuda = botao(page.getByRole('row').filter({ hasText: 'Duda Alves' }), /^Reenviar/);

  await deAna.click();
  await expect(page.getByText('Espere um minuto.')).toBeVisible();
  await expect(deAna).toHaveText(/^Reenviar em 0:0\d/);
  await expect(deAna).toBeDisabled();
  await expect(deDuda).toBeEnabled();
  await expect(deAna).toBeEnabled({ timeout: 6000 });

  // Limite do dia: sem prazo, não há contagem.
  await deDuda.click();
  await expect(page.getByText('Tente amanhã.')).toBeVisible();
  await expect(deDuda).toHaveText(/^Reenviar o convite/);
});

test('editar manda só o que mudou, e o último dono recebe a explicação', async ({ page }) => {
  const chamadas = await mockApi(page, {
    respostas: {
      'PATCH /equipe/u2': { json: { ...CAIO, nome: 'Caio R.' } },
      'PATCH /equipe/u1': erro(409, 'ULTIMO_DONO', 'A empresa precisa de um DONO ativo'),
    },
  });

  await page.goto(ROTA);
  await botao(page, 'Editar Caio Reis').click();

  const dialog = page.getByRole('dialog');

  await expect(botao(dialog, 'Salvar')).toBeDisabled();
  await dialog.getByLabel('Nome').fill('Caio R.');
  await botao(dialog, 'Salvar').click();
  await expect(page.getByText('Dados de Caio R. salvos.')).toBeVisible();
  expect(pedidos(chamadas, 'PATCH', '/equipe/u2')[0].corpo).toEqual({ nome: 'Caio R.' });

  await botao(page, 'Editar Bruno Lima').click();
  await dialog.getByRole('combobox', { name: 'Papel' }).click();
  await page.getByRole('option', { name: 'Operador' }).click();
  await botao(dialog, 'Salvar').click();
  await expect(dialog.getByText('Deixar de ser proprietário?')).toBeVisible();
  await botao(dialog, 'Mudar o meu papel').click();
  await expect(dialog.getByText(/pelo menos um proprietário ativo/)).toBeVisible();
});

test('desativar avisa que a pessoa sai na hora; o conflito relê a lista; cancelar libera o e-mail', async ({
  page,
}) => {
  const chamadas = await mockApi(page, {
    respostas: {
      'POST /equipe/u2/desativar': () =>
        pedidos(chamadas, 'POST', '/equipe/u2/desativar').length === 1
          ? erro(409, 'RESOURCE_CONFLICT', 'Esta pessoa ainda não entrou: cancele o convite')
          : { json: { ...CAIO, situacao: 'desativado' } },
      'DELETE /equipe/u3/convite': { json: { id: 'u3' } },
    },
  });

  await page.goto(ROTA);
  await botao(page, 'Desativar Caio Reis').click();

  const dialog = page.getByRole('dialog');

  await expect(dialog.getByText(/sai na hora/)).toBeVisible();
  // Nada aberto: não pergunta quem assume.
  await expect(dialog.getByText('Não há nada aberto com Caio Reis.')).toBeVisible();
  await expect(dialog.getByRole('radio')).toHaveCount(0);

  const leituras = pedidos(chamadas, 'GET', '/equipe').length;

  await botao(dialog, 'Desativar').click();
  await expect(dialog.getByText(/ainda não entrou/)).toBeVisible();
  await expect.poll(() => pedidos(chamadas, 'GET', '/equipe').length).toBeGreaterThan(leituras);
  await botao(dialog, 'Desativar').click();
  await expect(page.getByText('Caio Reis não tem mais acesso.')).toBeVisible();

  expect(pedidos(chamadas, 'POST', '/equipe/u2/desativar').map(({ corpo }) => corpo)).toEqual([
    { paraUsuarioId: null },
    { paraUsuarioId: null },
  ]);

  const pergunta = page.getByRole('alertdialog');

  await botao(page, 'Cancelar convite de Ana Souza').click();
  await botao(pergunta, 'Cancelar convite').click();
  await expect(page.getByText('Convite cancelado.')).toBeVisible();
  expect(pedidos(chamadas, 'DELETE', '/equipe/u3/convite')).toHaveLength(1);
});

const EM_ABERTO = {
  total: 14,
  itens: [
    { modulo: 'crm', tipo: 'leads', nome: 'leads', total: 12 },
    { modulo: 'novo', tipo: 'novidades', nome: 'novidades', total: 2 },
  ],
};
const comTransferencia = (pessoa, estado, mudancas) => ({
  ...pessoa,
  situacao: 'desativado',
  transferencia: {
    estado,
    pedidaEm: '2026-12-23T12:00:00.000Z',
    para: { id: 'u6', nome: 'Bia Nunes' },
    total: 0,
    itens: [],
    ...mudancas,
  },
});
const lista = (...itens) => ({ json: { ...LISTA, itens, total: itens.length } });

test('desativar com algo aberto: a escolha é obrigatória, e a lista acompanha até concluir', async ({
  page,
}) => {
  const bia = { ...CAIO, id: 'u6', nome: 'Bia Nunes', email: 'bia@empresa.test' };
  let caio = CAIO;
  let andamento = 0;
  let falhas = 0;
  const chamadas = await mockApi(page, {
    respostas: {
      'GET /equipe/u2/em-aberto': () => {
        falhas += 1;

        return falhas === 1
          ? erro(403, 'FORBIDDEN', 'Não deu para contar.')
          : { json: caio === CAIO ? EM_ABERTO : { total: 0, itens: [] } };
      },
      'POST /equipe/u2/desativar': () => {
        if (pedidos(chamadas, 'POST', '/equipe/u2/desativar').length === 1) {
          return erro(400, 'VALIDATION_ERROR', 'Dados inválidos', {
            fields: { paraUsuarioId: ['Escolha uma pessoa ativa da equipe'] },
          });
        }

        caio = comTransferencia(CAIO, 'em_andamento');

        return { json: caio };
      },
      'GET /equipe': ({ query }) => {
        if (query.includes('situacao=ativo')) {
          return lista(EU, CAIO, bia);
        }

        if (caio !== CAIO) {
          andamento += 1;

          if (andamento === 2) {
            caio = comTransferencia(CAIO, 'concluida', EM_ABERTO);
          }
        }

        return lista(EU, caio, bia);
      },
    },
  });

  await page.goto(ROTA);
  await botao(page, 'Desativar Caio Reis').click();

  const dialog = page.getByRole('dialog');

  await expect(dialog.getByText('Não deu para contar.')).toBeVisible();
  await expect(botao(dialog, 'Desativar')).toBeDisabled();
  await botao(dialog, 'Tentar de novo').click();
  await expect(dialog.getByRole('listitem')).toHaveText(['12 leads', '2 novidades']);

  for (const opcao of await dialog.getByRole('radio').all()) {
    await expect(opcao).not.toBeChecked();
  }

  await botao(dialog, 'Desativar').click();
  await expect(dialog.getByText('Escolha quem assume, ou deixe sem responsável.')).toBeVisible();
  await dialog.getByRole('radio', { name: 'Passar tudo para uma pessoa' }).click();
  await dialog.getByRole('combobox', { name: 'Passar tudo para' }).click();
  await expect(page.getByRole('option')).toHaveText(['Bruno Lima (você)', 'Bia Nunes']);
  await page.getByRole('option', { name: 'Bia Nunes' }).click();
  await botao(dialog, 'Desativar').click();
  await expect(dialog.getByText('Escolha uma pessoa ativa da equipe').first()).toBeVisible();
  await botao(dialog, 'Desativar').click();
  await expect(dialog).toHaveCount(0);

  expect(pedidos(chamadas, 'POST', '/equipe/u2/desativar').at(-1).corpo).toEqual({
    paraUsuarioId: 'u6',
  });

  await expect(page.getByText('Transferindo para Bia Nunes…')).toBeVisible();

  await expect(page.getByText('Bia Nunes assumiu 12 leads e 2 novidades.')).toBeVisible({
    timeout: 10_000,
  });

  // Concluída e sem sobra: nada a oferecer.
  await expect(botao(page, 'Reativar Caio Reis')).toBeVisible();
  await expect(botao(page, /^Transferir/)).toHaveCount(0);
});

test('quem já saiu: transfere o que ficou; na falha não há botão; reativar no meio avisa', async ({
  page,
}) => {
  // No celular, as ações começam fora da tela, e o botão precisa existir mesmo assim.
  await page.setViewportSize({ width: 390, height: 844 });

  const falhou = comTransferencia({ ...EVA, id: 'u7', nome: 'Gil Reis' }, 'com_falha');
  const andando = comTransferencia({ ...EVA, id: 'u8', nome: 'Hugo Sá' }, 'em_andamento');
  const chamadas = await mockApi(page, {
    respostas: {
      'GET /equipe': lista(EU, { ...EVA, transferencia: null }, falhou, andando),
      'GET /equipe/u5/em-aberto': { json: EM_ABERTO },
      'POST /equipe/u5/desativar': { json: comTransferencia(EVA, 'em_andamento') },
      'POST /equipe/u8/reativar': { json: { ...andando, situacao: 'ativo', transferencia: null } },
    },
  });

  await page.goto(ROTA);

  await expect(
    page.getByText('Parte ainda não foi transferida. O sistema tenta de novo sozinho.'),
  ).toBeVisible();

  await expect(botao(page, /^Transferir/)).toHaveText(['Transferir o que ficou com Eva Dias']);
  await botao(page, /^Transferir/).click();

  const dialog = page.getByRole('dialog');

  await dialog.getByRole('radio', { name: 'Deixar sem responsável' }).click();
  await botao(dialog, 'Transferir').click();
  await expect(page.getByText('Transferência iniciada. Acompanhe na lista.')).toBeVisible();

  expect(pedidos(chamadas, 'POST', '/equipe/u5/desativar')[0].corpo).toEqual({
    paraUsuarioId: null,
  });

  expect(chamadas.some(({ path }) => /u[78]\/em-aberto/.test(path))).toBe(false);

  await botao(page, 'Reativar Hugo Sá').click();

  const pergunta = page.getByRole('alertdialog');

  await expect(pergunta.getByText(/O que já foi transferido não volta/)).toBeVisible();
  expect(pedidos(chamadas, 'POST', '/equipe/u8/reativar')).toHaveLength(0);
  await botao(pergunta, 'Reativar').click();
  await expect(page.getByText('Hugo Sá já pode entrar de novo.')).toBeVisible();
});

test('histórico: quem, o quê e quando, sem nome e sem autor', async ({ page }) => {
  await mockApi(page, {
    respostas: {
      'GET /equipe/historico': {
        json: {
          itens: [
            {
              id: 'h1',
              acao: 'usuario.alterado',
              em: '2026-12-23T12:00:00.000Z',
              por: { id: 'u1', nome: 'Bruno Lima' },
              usuario: { id: 'u2', nome: 'Caio Reis' },
              detalhes: { role: { de: 'OPERADOR', para: 'DONO' } },
            },
            {
              id: 'h2',
              acao: 'usuario.convite_vencido_liberado',
              em: '2026-12-22T12:00:00.000Z',
              por: null,
              usuario: { id: 'u8', nome: null },
              detalhes: {},
            },
            {
              id: 'h3',
              acao: 'usuario.transferido',
              em: '2026-12-21T12:00:00.000Z',
              por: { id: 'u1', nome: 'Bruno Lima' },
              usuario: { id: 'u5', nome: 'Eva Dias' },
              detalhes: { role: 'OPERADOR', paraUsuarioId: 'u2' },
            },
          ],
          total: 3,
          page: 1,
          perPage: 25,
        },
      },
    },
  });

  await page.goto(ROTA);
  await page.getByRole('tab', { name: 'Histórico' }).click();
  await expect(page).toHaveURL(/aba=historico/);
  await expect(page.getByText('Papel: de Operador para Proprietário')).toBeVisible();
  await expect(page.getByText('Pessoa que não chegou a entrar')).toBeVisible();
  await expect(page.getByText('Operador · Quem assume: Caio Reis')).toBeVisible();
});

const CONVITE = {
  empresa: 'Estúdio Exemplo',
  nome: 'ana souza',
  email: 'ana@empresa.test',
  expiraEm: '2026-12-30T12:00:00.000Z',
};

test('convite: tira o token da barra, cria a senha e abre o app já logado', async ({ page }) => {
  let aceito = false;
  const chamadas = await mockApi(page, {
    logado: false,
    respostas: {
      'POST /auth/convites/consultar': { json: CONVITE },
      'POST /auth/convites/aceitar': () => {
        aceito = true;

        return { json: { accessToken: 'novo' } };
      },
      'GET /auth/session': () =>
        aceito && {
          json: {
            accessToken: 'novo',
            user: { ...ANA, tenantId: 't1', modulosAtivos: [], featuresAtivas: [] },
          },
        },
    },
  });

  await page.goto('/convite?token=segredo.do.link');

  await expect(
    page.getByRole('heading', { name: 'Entre na equipe de Estúdio Exemplo' }),
  ).toBeVisible();

  await expect(page.getByText('ana@empresa.test')).toBeVisible();
  await expect(page).toHaveURL(/\/convite$/);
  await expect(page.getByLabel('Seu nome')).toHaveValue('ana souza');
  // Página pública: nem pergunta pela sessão.
  expect(pedidos(chamadas, 'GET', '/auth/session')).toHaveLength(0);

  await page.getByLabel('Crie a sua senha').fill('curta');
  await botao(page, 'Criar senha e entrar').click();
  await expect(page.getByText(/pelo menos 8 caracteres \(atual/)).toBeVisible();
  await page.getByLabel('Seu nome').fill('Ana Souza');
  await page.getByLabel('Crie a sua senha').fill('senha-forte');
  await page.getByLabel('Repita a senha').fill('senha-forte');
  await botao(page, 'Criar senha e entrar').click();
  await expect(page).toHaveURL(/\/dashboard$/);

  expect(pedidos(chamadas, 'POST', '/auth/convites/consultar').map((c) => c.corpo)).toEqual([
    { convite: 'segredo.do.link' },
  ]);

  expect(pedidos(chamadas, 'POST', '/auth/convites/aceitar').map((c) => c.corpo)).toEqual([
    { convite: 'segredo.do.link', senha: 'senha-forte', nome: 'Ana Souza' },
  ]);

  expect(chamadas.some(({ query }) => query.includes('segredo'))).toBe(false);
});

test('convite: cada motivo tem a própria mensagem', async ({ page }) => {
  let resposta;

  await mockApi(page, {
    logado: false,
    respostas: { 'POST /auth/convites/consultar': () => resposta },
  });

  for (const [code, titulo] of [
    ['CONVITE_USADO', 'Este convite já foi usado'],
    ['CONVITE_VENCIDO', 'Este convite venceu'],
    ['CONVITE_INVALIDO', 'Este convite não vale mais'],
  ]) {
    resposta = erro(410, code, 'x');
    await page.goto('/convite?token=abc');
    await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
  }

  resposta = erro(403, 'TENANT_SUSPENSO', 'A conta desta empresa está suspensa.');
  await page.goto('/convite?token=abc');
  await expect(page.getByText('A conta desta empresa está suspensa.')).toBeVisible();

  await page.goto('/convite');
  await expect(page.getByRole('heading', { name: 'Abra o link do e-mail de novo' })).toBeVisible();
  await page.getByRole('link', { name: 'Ir para o login' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('convite: usado entre abrir e enviar leva ao login; o 429 conta o tempo', async ({ page }) => {
  let vez = 0;

  await mockApi(page, {
    logado: false,
    respostas: {
      'POST /auth/convites/consultar': { json: CONVITE },
      'POST /auth/convites/aceitar': () => {
        vez += 1;

        return vez === 1
          ? erro(429, 'RATE_LIMITED', 'Muitas tentativas.', { headers: { 'Retry-After': '2' } })
          : erro(410, 'CONVITE_USADO', 'x');
      },
    },
  });

  await page.goto('/convite?token=abc');
  await page.getByLabel('Crie a sua senha').fill('senha-forte');
  await page.getByLabel('Repita a senha').fill('senha-forte');
  await botao(page, 'Criar senha e entrar').click();
  await expect(botao(page, /^Tente de novo em 0:0/)).toBeDisabled();
  await botao(page, 'Criar senha e entrar').click();
  await expect(page.getByRole('heading', { name: 'Este convite já foi usado' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login');
});

test('sessão: papel trocado renova o token e refaz a tela com o usuário de agora', async ({
  page,
}) => {
  let mudou = false;
  const operador = {
    ...EU,
    role: 'OPERADOR',
    tenantId: 't1',
    modulosAtivos: [],
    featuresAtivas: [],
  };
  const chamadas = await mockApi(page, {
    respostas: {
      'GET /equipe': ({ token }) =>
        !mudou
          ? null
          : token === 'Bearer novo'
            ? erro(403, 'FORBIDDEN', 'Permissão insuficiente')
            : erro(401, 'AUTH_TOKEN_INVALID', 'Seu acesso mudou. Entre de novo.'),
      'POST /auth/refresh': { json: { accessToken: 'novo' } },
      'GET /me': () => mudou && { json: { user: operador } },
    },
  });

  await page.goto(ROTA);
  await expect(page.getByText('caio@empresa.test')).toBeVisible();
  mudou = true;
  await botao(page, /^Desativados/).click();
  await expect(page).toHaveURL(/\/configuracoes$/);
  await expect(page.getByRole('link', { name: 'Ver a equipe' })).toHaveCount(0);
  expect(pedidos(chamadas, 'POST', '/auth/refresh')).toHaveLength(1);
  expect(pedidos(chamadas, 'GET', '/me').at(-1).token).toBe('Bearer novo');
});

test('sessão: desativado, o refresh falha e volta ao login', async ({ page }) => {
  let fora = false;
  const negado = erro(401, 'AUTH_TOKEN_INVALID', 'Seu acesso mudou. Entre de novo.');

  await mockApi(page, {
    respostas: {
      'GET /equipe': () => fora && negado,
      'POST /auth/refresh': negado,
    },
  });

  await page.goto(ROTA);
  await expect(page.getByText('caio@empresa.test')).toBeVisible();
  fora = true;
  await botao(page, /^Ativos/).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('tempo real: derrubado pelo servidor, reconecta só depois do refresh, com o token novo', async ({
  page,
}) => {
  const eventos = [];
  let conexao;
  const chamadas = await mockApi(page, {
    respostas: {
      'POST /auth/refresh': () => {
        eventos.push('refresh');

        return { json: { accessToken: 'novo' } };
      },
    },
  });

  await page.routeWebSocket(/\/socket\.io\//, (ws) => {
    ws.send(
      `0${JSON.stringify({ sid: 'e1', upgrades: [], pingInterval: 25000, pingTimeout: 60000, maxPayload: 1e6 })}`,
    );

    ws.onMessage((pacote) => {
      if (String(pacote).startsWith('40/kanban')) {
        eventos.push(JSON.parse(String(pacote).slice('40/kanban,'.length)).accessToken);
        conexao = ws;
        ws.send(`40/kanban,${JSON.stringify({ sid: 's1' })}`);
      }
    });
  });

  await page.goto('/kanban');
  await expect.poll(() => eventos).toEqual(['token']);

  const leituras = pedidos(chamadas, 'GET', '/me').length;

  conexao.send('41/kanban,');
  await expect.poll(() => eventos.slice(0, 3)).toEqual(['token', 'refresh', 'novo']);
  await expect.poll(() => pedidos(chamadas, 'GET', '/me').length).toBeGreaterThan(leituras);
  expect(eventos.filter((evento) => evento === 'refresh')).toHaveLength(1);
});
