/**
 * @file E2E da seção Lembretes (S2-B06 e S2-B07), com a API mockada: janela do lembrete, template
 * da Meta com o modelo sugerido, validação que ensina, anamnese por serviço, gravação pelo
 * teclado, ausência de rolagem horizontal no celular e acesso só do dono.
 */
import { expect, test } from '@playwright/test';

const usuario = (role) => ({
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['atendimento', 'agenda', 'crm'],
  featuresAtivas: [
    'atendimento.ia',
    'atendimento.inbox',
    'atendimento.canal_whatsapp',
    'agenda.base',
  ],
});

const FORM = '11111111-1111-4111-8111-111111111111';
const SERVICO = '22222222-2222-4222-8222-222222222222';

const sugerido = (nome, corpo, variaveis, botoes = []) => ({
  nome,
  idioma: 'pt_BR',
  categoria: 'utility',
  corpo,
  variaveis,
  botoes,
  exemplo: [],
});

const configuracaoInicial = () => ({
  lembrete: '24h',
  confirmacaoAtiva: true,
  templates: { confirmacao: null, lembrete: null, anamnese: null },
  anamnese: { padrao: null, servicos: [] },
});

const COMUNS = ['nome', 'data', 'hora', 'servico', 'profissional'];

const resposta = (configuracao) => ({
  configurada: true,
  configuracao,
  opcoes: {
    antecedencias: ['24h', '2h', 'desligado'],
    variaveisPorTipo: {
      confirmacao: COMUNS,
      lembrete: COMUNS,
      anamnese: [...COMUNS, 'link'],
    },
    horasDaAnamnese: { minimo: 1, maximo: 720 },
  },
  templatesSugeridos: {
    confirmacao: sugerido(
      'confirmacao_de_agendamento',
      'Olá, {{1}}! Seu agendamento de {{2}} está confirmado para {{3}} às {{4}}.',
      ['nome', 'servico', 'data', 'hora'],
    ),
    lembrete: sugerido(
      'lembrete_de_agendamento',
      'Olá, {{1}}! Lembrete do seu agendamento de {{2}}: {{3}} às {{4}}. Você confirma a sua presença?',
      ['nome', 'servico', 'data', 'hora'],
      ['Confirmo', 'Quero remarcar'],
    ),
    anamnese: sugerido(
      'anamnese_antes_da_consulta',
      'Olá, {{1}}! Preencha o formulário: {{2}} Obrigado!',
      ['nome', 'link'],
    ),
  },
});

/** API em memória no contrato do back. */
async function mockApi(
  page,
  { role = 'DONO', formularios = [{ id: FORM, nome: 'Anamnese geral' }], mensagens = [] } = {},
) {
  const user = usuario(role);
  const estado = { configuracao: configuracaoInicial() };
  const chamadas = { gravacoes: [] };

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const metodo = request.method();
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/conversas') {
      // A caixa de entrada carrega com a flag do inbox: lista vazia basta.
      data = { itens: [], proximoCursor: null };
    } else if (path === '/atendimento/conversas/contagens') {
      data = { minhas: 0, semDono: 0, comBot: 0, aguardandoHumano: 0, encerradas: 0 };
    } else if (path === '/atendimento/lembretes/configuracao' && metodo === 'GET') {
      data = resposta(estado.configuracao);
    } else if (path === '/atendimento/lembretes/configuracao' && metodo === 'PUT') {
      const corpo = request.postDataJSON();

      chamadas.gravacoes.push(corpo);
      estado.configuracao = corpo;
      data = resposta(corpo);
    } else if (path === '/atendimento/templates') {
      data = mensagens;
    } else if (path === '/agenda/servicos') {
      data = {
        itens: [{ id: SERVICO, nome: 'Consulta', duracaoMinutos: 30, ativo: true, recursoIds: [] }],
        total: 1,
      };
    } else if (path === '/crm/formularios/disponiveis') {
      data = formularios;
    }

    await route.fulfill({ status: 200, json: data });
  });

  return chamadas;
}

const URL_DA_SECAO = '/atendimento/configuracoes/lembretes';

test('janela do lembrete: o padrão é 24 horas, escolher 2 horas e salvar grava só isso', async ({
  page,
}) => {
  const chamadas = await mockApi(page);

  await page.goto(URL_DA_SECAO);

  await expect(page.getByRole('checkbox', { name: /24 horas antes/u })).toBeChecked();
  await page.locator('summary', { hasText: 'Saiba mais: Antes do horário' }).click();
  await expect(page.getByText('“Confirmo” marca a presença como confirmada')).toBeVisible();
  await expect(page.getByText('“Quero remarcar” devolve a conversa ao bot')).toBeVisible();

  const salvar = page.getByRole('button', { name: 'Salvar', exact: true });

  await expect(salvar).toHaveCount(0);

  await page.getByRole('checkbox', { name: /24 horas antes/u }).uncheck();
  await page.getByRole('checkbox', { name: /2 horas antes/u }).check();
  await expect(salvar).toBeEnabled();
  await salvar.press('Enter');

  await expect(page.getByText('Lembretes salvos.')).toBeVisible();

  expect(chamadas.gravacoes).toEqual([
    {
      lembrete: '2h',
      confirmacaoAtiva: true,
      templates: { confirmacao: null, lembrete: null, anamnese: null },
      anamnese: { padrao: null, servicos: [] },
    },
  ]);
});

test('template: mostra o texto sugerido, o modelo preenche e a gravação leva as variáveis na ordem', async ({
  page,
}) => {
  const chamadas = await mockApi(page);

  await page.goto(URL_DA_SECAO);

  await expect(page.getByText('o WhatsApp só entrega mensagens aprovadas pela Meta')).toBeVisible();

  const bloco = page.locator('[data-template="lembrete"]');

  await page.getByRole('switch', { name: 'Usar uma mensagem aprovada: Lembrete' }).click();

  await expect(bloco.locator('[data-corpo-sugerido="lembrete"]')).toContainText(
    'Olá, [Nome do cliente]!',
  );

  await expect(bloco).toContainText('Botões: Confirmo, Quero remarcar');

  await expect(bloco.getByRole('button', { name: 'Criar com o texto sugerido' })).toBeVisible();
  await bloco.locator('summary', { hasText: 'Avançado' }).click();
  await bloco.getByRole('button', { name: 'Já aprovei esta mensagem na Meta' }).click();

  await expect(bloco.getByLabel('Nome da mensagem aprovada')).toHaveValue(
    'lembrete_de_agendamento',
  );

  await expect(
    bloco.getByRole('switch', { name: 'A mensagem tem os botões “Confirmo” e “Quero remarcar”' }),
  ).toBeChecked();

  // A ordem das variáveis é a de {{1}}, {{2}}…: descer o nome do cliente.
  await bloco.getByRole('button', { name: 'Descer: Nome do cliente' }).click();

  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect(page.getByText('Lembretes salvos.')).toBeVisible();

  expect(chamadas.gravacoes[0].templates.lembrete).toEqual({
    nome: 'lembrete_de_agendamento',
    idioma: 'pt_BR',
    variaveis: ['servico', 'nome', 'data', 'hora'],
    comBotoes: true,
  });
});

const aprovada = (nome, corpo, extra = {}) => ({
  id: nome,
  nome,
  idioma: 'pt_BR',
  categoria: 'utility',
  estado: 'aprovado',
  corpo,
  variaveis: [],
  botoes: [],
  ...extra,
});

test('mensagem sugerida já aprovada: ligar basta, as variáveis entram sozinhas', async ({
  page,
}) => {
  const chamadas = await mockApi(page, {
    mensagens: [
      aprovada(
        'lembrete_de_agendamento',
        'Olá, {{1}}! Lembrete do seu agendamento de {{2}}: {{3}} às {{4}}. Você confirma a sua presença?',
      ),
    ],
  });

  await page.goto(URL_DA_SECAO);
  await page.getByRole('switch', { name: 'Usar uma mensagem aprovada: Lembrete' }).click();

  const bloco = page.locator('[data-template="lembrete"]');

  await expect(bloco.getByLabel('Lacuna 1')).toHaveValue('nome');
  await expect(bloco.getByLabel('Lacuna 4')).toHaveValue('hora');
  await expect(bloco.getByLabel('Nome da mensagem aprovada')).toBeHidden();

  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByText('Lembretes salvos.')).toBeVisible();

  expect(chamadas.gravacoes[0].templates.lembrete).toEqual({
    nome: 'lembrete_de_agendamento',
    idioma: 'pt_BR',
    variaveis: ['nome', 'servico', 'data', 'hora'],
    comBotoes: true,
  });
});

test('outra mensagem aprovada: a pessoa escolhe o que entra em cada lacuna do texto', async ({
  page,
}) => {
  const chamadas = await mockApi(page, {
    mensagens: [aprovada('aviso_da_loja', 'Oi {{1}}, até {{2}}!')],
  });

  await page.goto(URL_DA_SECAO);
  await page.getByRole('switch', { name: 'Usar uma mensagem aprovada: Lembrete' }).click();

  const bloco = page.locator('[data-template="lembrete"]');

  await bloco.getByRole('combobox', { name: /Mensagem/u }).selectOption({ index: 1 });
  await bloco.getByLabel('Lacuna 1').selectOption('nome');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByText('Escolha o que entra em cada lacuna da mensagem.')).toBeVisible();
  expect(chamadas.gravacoes).toHaveLength(0);

  // Escolher a que já está em outra lacuna troca as duas de lugar.
  await bloco.getByLabel('Lacuna 2').selectOption('data');
  await bloco.getByLabel('Lacuna 1').selectOption('data');
  await expect(bloco.getByLabel('Lacuna 2')).toHaveValue('nome');

  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByText('Lembretes salvos.')).toBeVisible();

  expect(chamadas.gravacoes[0].templates.lembrete).toMatchObject({
    nome: 'aviso_da_loja',
    variaveis: ['data', 'nome'],
    comBotoes: false,
  });
});

test('validação ensina: nome fora do padrão da Meta e anamnese sem o link não gravam', async ({
  page,
}) => {
  const chamadas = await mockApi(page);

  await page.goto(URL_DA_SECAO);

  await page.getByRole('switch', { name: 'Usar uma mensagem aprovada: Lembrete' }).click();

  await page.getByRole('switch', { name: 'Usar uma mensagem aprovada: Anamnese' }).click();

  for (const tipo of ['lembrete', 'anamnese']) {
    await page.locator(`[data-template="${tipo}"] summary`, { hasText: 'Avançado' }).click();
  }

  await page
    .locator('[data-template="lembrete"]')
    .getByLabel('Nome da mensagem aprovada')
    .fill('Lembrete 1');

  await page
    .locator('[data-template="anamnese"]')
    .getByLabel('Nome da mensagem aprovada')
    .fill('anamnese');

  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect(
    page.getByText('Use só letras minúsculas, números e _ no nome da mensagem aprovada.'),
  ).toBeVisible();

  await expect(
    page.getByText('A mensagem da anamnese precisa da variável “Link do formulário”.'),
  ).toBeVisible();

  expect(chamadas.gravacoes).toHaveLength(0);
});

test('anamnese: regra para todos e por serviço, com as horas antes', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto(URL_DA_SECAO);

  await expect(page.getByText('Nenhuma anamnese configurada: nada é enviado.')).toBeVisible();

  await page.getByRole('switch', { name: 'Enviar a anamnese: Para todos os serviços' }).click();

  const padrao = page.locator('[data-anamnese="padrao"]');

  await padrao.getByLabel('Formulário').selectOption(FORM);
  await padrao.getByLabel('Reserva sem envio: horas antes').fill('48');

  await page.getByRole('button', { name: 'Adicionar regra por serviço' }).click();

  const servico = page.locator('[data-anamnese="servico"]').first();

  await servico.getByLabel('Serviço', { exact: true }).selectOption(SERVICO);
  await servico.getByLabel('Formulário').selectOption(FORM);
  await servico.getByLabel('Reserva sem envio: horas antes').fill('24');

  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect(page.getByText('Lembretes salvos.')).toBeVisible();

  expect(chamadas.gravacoes[0].anamnese).toEqual({
    padrao: { formularioId: FORM, antecedenciaHoras: 48 },
    servicos: [{ servicoId: SERVICO, formularioId: FORM, antecedenciaHoras: 24, ativo: true }],
  });
});

test('anamnese: horas fora do limite e formulário em branco mostram o que falta', async ({
  page,
}) => {
  const chamadas = await mockApi(page);

  await page.goto(URL_DA_SECAO);

  await page.getByRole('switch', { name: 'Enviar a anamnese: Para todos os serviços' }).click();

  await page
    .locator('[data-anamnese="padrao"]')
    .getByLabel('Reserva sem envio: horas antes')
    .fill('721');

  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect(page.getByText('Escolha o formulário.')).toBeVisible();
  await expect(page.getByText('Use um número inteiro de 1 a 720 horas.')).toBeVisible();
  expect(chamadas.gravacoes).toHaveLength(0);
});

test('sem formulário publicado, a tela explica onde criar', async ({ page }) => {
  await mockApi(page, { formularios: [] });

  await page.goto(URL_DA_SECAO);

  await expect(page.getByText('Nenhum formulário publicado.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Adicionar regra por serviço' })).toBeDisabled();
});

test('no celular não há rolagem horizontal, com template e anamnese abertos', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await mockApi(page);

  await page.goto(URL_DA_SECAO);

  await page.getByRole('switch', { name: 'Usar uma mensagem aprovada: Lembrete' }).click();

  await page
    .locator('[data-template="lembrete"]')
    .locator('summary', { hasText: 'Avançado' })
    .click();

  await page
    .locator('[data-template="lembrete"]')
    .getByRole('button', { name: 'Já aprovei esta mensagem na Meta' })
    .click();

  await page.getByRole('switch', { name: 'Enviar a anamnese: Para todos os serviços' }).click();
  await page.getByRole('button', { name: 'Adicionar regra por serviço' }).click();

  await expect(page.locator('[data-anamnese="servico"]').first()).toBeVisible();

  const estouro = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );

  expect(estouro).toBeLessThanOrEqual(0);
});

test('só o dono configura os lembretes', async ({ page }) => {
  await mockApi(page, { role: 'MASTER' });

  await page.goto(URL_DA_SECAO);

  await expect(page.getByText('Só o proprietário da conta altera os lembretes.')).toBeVisible();
});
