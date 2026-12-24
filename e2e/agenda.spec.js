/**
 * @file E2E da tela da Agenda (S2-B03) com a API mockada: visão de dia e de semana por recurso,
 * criar (pessoa existente ou cadastrada na hora), remarcar por teclado e arrastando, cancelar
 * com motivo, a recusa 409 do C14 com a agenda relida, o MASTER só lendo, o menu que some sem o
 * módulo e o celular de 375 px sem rolagem horizontal.
 */
import { expect, test } from '@playwright/test';

import { resposta } from './helpers/funil';

/** Terça-feira. O fuso do tenant é São Paulo (UTC-3), sem horário de verão em 2030. */
const DIA = '2030-03-12';
const SEGUNDA = '2030-03-11';
const HORA = 3_600_000;
const instante = (data, hhmm) => `${data}T${hhmm}:00-03:00`;
const iso = (data, hhmm) => new Date(instante(data, hhmm)).toISOString();

const usuario = (role, modulos = ['crm', 'agenda']) => ({
  id: 'u1',
  nome: 'Olívia',
  email: 'olivia@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: modulos,
  featuresAtivas: ['agenda.base'],
});

const turnos = (de, ate) =>
  [1, 2, 3, 4, 5].flatMap((diaSemana) =>
    de.map((inicio, indice) => ({ diaSemana, inicio, fim: ate[indice] })),
  );

const RECURSOS = [
  {
    id: 'rec1',
    tipo: 'profissional',
    nome: 'Dra. Bia',
    unidadeId: null,
    ativo: true,
    expediente: turnos(['08:00', '14:00'], ['12:00', '18:00']),
    bloqueios: [
      {
        id: 'b1',
        recursoId: 'rec1',
        tipo: 'pontual',
        motivo: 'Reunião',
        inicio: iso(DIA, '15:00'),
        fim: iso(DIA, '16:00'),
        escopo: 'recurso',
      },
    ],
  },
  {
    id: 'rec2',
    tipo: 'sala',
    nome: 'Sala 1',
    unidadeId: null,
    ativo: true,
    expediente: turnos(['09:00'], ['17:00']),
    bloqueios: [],
  },
];

function criarEstado() {
  const reserva = (id, recursoId, recursoNome, de, ate, extra = {}) => ({
    id,
    recursoId,
    recursoNome,
    servicoId: 'sv1',
    servicoNome: 'Consulta',
    pessoaId: `p-${id}`,
    pessoaNome: extra.pessoaNome ?? 'Maria Souza',
    inicio: iso(DIA, de),
    fim: iso(DIA, ate),
    estado: 'confirmada',
    expiraEm: null,
    origem: 'equipe',
    criadoPorId: 'u1',
    canceladaEm: null,
    motivoCancelamento: null,
    ...extra,
  });

  return {
    reservas: [
      reserva('r1', 'rec1', 'Dra. Bia', '10:00', '11:00'),
      reserva('r2', 'rec1', 'Dra. Bia', '10:30', '11:30', {
        pessoaNome: 'João Lima',
        estado: 'pendente_confirmacao',
        expiraEm: iso(DIA, '09:00'),
      }),
      reserva('r3', 'rec2', 'Sala 1', '09:00', '10:00', {
        pessoaNome: 'Ana Costa',
        estado: 'cancelada',
        motivoCancelamento: 'cliente',
      }),
      reserva('r4', 'rec1', 'Dra. Bia', '16:30', '17:30', { pessoaNome: 'Pedro Alves' }),
    ],
    quadros: [],
    agendamentos: [],
    remarcacoes: [],
    cancelamentos: [],
    pessoasCriadas: [],
    /** Quando preenchido, a próxima escrita responde 409 com esse motivo (C14). */
    conflito: null,
  };
}

const diasDoQuadro = (data, quantidade) =>
  Array.from({ length: quantidade }, (_, indice) => {
    const base = new Date(`${data}T12:00:00Z`);

    base.setUTCDate(base.getUTCDate() + indice);

    const dia = base.toISOString().slice(0, 10);
    const seguinte = new Date(base);

    seguinte.setUTCDate(seguinte.getUTCDate() + 1);

    return {
      data: dia,
      diaSemana: base.getUTCDay(),
      inicio: `${dia}T03:00:00.000Z`,
      fim: `${seguinte.toISOString().slice(0, 10)}T03:00:00.000Z`,
    };
  });

async function mockApi(page, role, estado, modulos) {
  const user = usuario(role, modulos);

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = req.method();

    if (path === '/auth/session') {
      return route.fulfill(resposta({ accessToken: 'test-access-token', user }));
    }

    if (path === '/me') {
      return route.fulfill(resposta(user));
    }

    if (path === '/auth/preferencias') {
      return route.fulfill(resposta({ menu: { recolhido: false, gruposAbertos: [] } }));
    }

    if (path === '/agenda/quadro') {
      const data = url.searchParams.get('data');
      const quantidade = Number(url.searchParams.get('dias') ?? 1);
      const recursoId = url.searchParams.get('recursoId');

      estado.quadros.push({ data, quantidade, recursoId });

      return route.fulfill(
        resposta({
          fuso: 'America/Sao_Paulo',
          dias: diasDoQuadro(data, quantidade),
          recursos: RECURSOS.filter((recurso) => !recursoId || recurso.id === recursoId),
          reservas: estado.reservas.filter((item) => !recursoId || item.recursoId === recursoId),
          truncado: false,
        }),
      );
    }

    if (path === '/agenda/recursos') {
      return route.fulfill(resposta({ itens: RECURSOS, total: RECURSOS.length }));
    }

    if (path === '/agenda/servicos') {
      return route.fulfill(
        resposta({
          itens: [
            {
              id: 'sv1',
              nome: 'Consulta',
              duracaoMinutos: 60,
              ativo: true,
              recursoIds: ['rec1', 'rec2'],
            },
          ],
          total: 1,
        }),
      );
    }

    if (/^\/agenda\/recursos\/[^/]+\/horarios-livres$/.test(path)) {
      const horario = (hhmm) => ({
        inicio: iso(SEGUNDA, hhmm),
        fim: new Date(Date.parse(iso(SEGUNDA, hhmm)) + HORA).toISOString(),
        data: SEGUNDA,
      });

      return route.fulfill(
        resposta({
          fuso: 'America/Sao_Paulo',
          horarios: [horario('08:00'), horario('09:00'), horario('14:00')],
        }),
      );
    }

    const escrita =
      metodo === 'POST' && path.startsWith('/agenda/reservas') && estado.conflito
        ? estado.conflito
        : null;

    if (escrita) {
      return route.fulfill({
        status: 409,
        json: {
          statusCode: 409,
          error: {
            code: 'RESOURCE_CONFLICT',
            message: 'Esse horário não está disponível',
            details: { motivo: escrita },
          },
        },
      });
    }

    if (path === '/agenda/reservas' && metodo === 'POST') {
      const corpo = req.postDataJSON();

      estado.agendamentos.push(corpo);

      estado.reservas.push({
        id: `novo-${estado.agendamentos.length}`,
        recursoId: corpo.recursoId,
        recursoNome: RECURSOS.find((item) => item.id === corpo.recursoId).nome,
        servicoId: corpo.servicoId,
        servicoNome: 'Consulta',
        pessoaId: corpo.pessoaId,
        pessoaNome: 'Nova pessoa',
        inicio: corpo.inicio,
        fim: new Date(Date.parse(corpo.inicio) + HORA).toISOString(),
        estado: 'confirmada',
        expiraEm: null,
        origem: 'equipe',
        motivoCancelamento: null,
      });

      return route.fulfill({
        status: 201,
        json: { statusCode: 201, data: { reserva: { id: 'novo' }, criada: true } },
      });
    }

    const remarcar = /^\/agenda\/reservas\/([^/]+)\/remarcar$/.exec(path);

    if (remarcar && metodo === 'POST') {
      const { inicio } = req.postDataJSON();
      const item = estado.reservas.find((reserva) => reserva.id === remarcar[1]);
      const duracao = Date.parse(item.fim) - Date.parse(item.inicio);

      estado.remarcacoes.push({ id: item.id, inicio });
      item.inicio = inicio;
      item.fim = new Date(Date.parse(inicio) + duracao).toISOString();

      return route.fulfill(resposta({ reserva: item, mudou: true }));
    }

    const cancelar = /^\/agenda\/reservas\/([^/]+)\/cancelar$/.exec(path);

    if (cancelar && metodo === 'POST') {
      const corpo = req.postDataJSON();
      const item = estado.reservas.find((reserva) => reserva.id === cancelar[1]);

      estado.cancelamentos.push({ id: item.id, ...corpo });
      item.estado = 'cancelada';
      item.motivoCancelamento = corpo.motivo;

      return route.fulfill(resposta({ reserva: item, mudou: true }));
    }

    if (path === '/crm/leads/search') {
      const { busca } = req.postDataJSON();
      const itens = busca.toLowerCase().startsWith('ma')
        ? [
            {
              id: 'p-maria',
              nome: 'Maria Souza',
              email: 'maria@exemplo.test',
              telefone: '11988887777',
            },
            { id: 'p-mario', nome: 'Mário Dias', email: null, telefone: '11977776666' },
          ]
        : [];

      return route.fulfill(resposta({ itens, total: itens.length, pagina: 1, tamanho: 8 }));
    }

    if (path === '/crm/leads' && metodo === 'POST') {
      const corpo = req.postDataJSON();

      estado.pessoasCriadas.push(corpo);

      return route.fulfill({
        status: 201,
        json: { statusCode: 201, data: { id: 'p-nova', nome: corpo.nome } },
      });
    }

    if (path.startsWith('/notificacoes')) {
      return route.fulfill(resposta({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 }));
    }

    return route.fulfill(resposta([]));
  });
}

async function abrir(
  page,
  { role = 'OPERADOR', url = `/agenda?data=${DIA}`, modulos, estado = criarEstado() } = {},
) {
  await mockApi(page, role, estado, modulos);
  await page.goto(url);

  return estado;
}

const bloco = (page, id) => page.locator(`[data-grade-da-agenda] [data-reserva-id="${id}"]`);

test.describe('Agenda: dia e semana', () => {
  test('o dia mostra um recurso por coluna, com estados, bloqueio, horários livres e colisão', async ({
    page,
  }) => {
    await abrir(page);

    const grade = page.getByRole('grid', { name: /Grade da agenda por profissional ou sala/ });

    await expect(grade).toBeVisible();
    await expect(grade.getByRole('columnheader', { name: /Dra\. Bia/ })).toBeVisible();
    await expect(grade.getByRole('columnheader', { name: /Sala 1/ })).toBeVisible();
    await expect(page.locator('[data-periodo]')).toHaveText('terça-feira, 12 de março de 2030');

    // Estados por cor e por texto; a cancelada só com a opção ligada.
    await expect(bloco(page, 'r1')).toHaveAttribute('data-estado', 'confirmada');

    await expect(bloco(page, 'r1')).toHaveAccessibleName(
      'Maria Souza, Consulta, das 10:00 às 11:00, com Dra. Bia, Confirmado',
    );

    await expect(bloco(page, 'r2')).toHaveAttribute('data-estado', 'pendente_confirmacao');
    await expect(bloco(page, 'r3')).toHaveCount(0);
    await page.getByRole('checkbox', { name: 'Mostrar cancelados' }).click();
    await expect(bloco(page, 'r3')).toHaveAttribute('data-estado', 'cancelada');
    await expect(bloco(page, 'r3')).toContainText('Cancelado a pedido do cliente');

    // Bloqueio e horários livres visíveis.
    await expect(
      grade.getByRole('note', { name: /Bloqueio: Reunião, das 15:00 às 16:00/ }),
    ).toBeVisible();

    await expect(grade.locator('[data-livre]').first()).toBeVisible();
    await expect(grade.locator('[data-expediente]').first()).toBeVisible();

    // Colisão: r1 e r2 dividem a largura da coluna e não se cobrem.
    const a = await bloco(page, 'r1').boundingBox();
    const b = await bloco(page, 'r2').boundingBox();

    expect(a.x + a.width).toBeLessThanOrEqual(b.x + 1);
  });

  test('navega por data: hoje, anterior, próximo e ir para a data; a URL guarda o dia', async ({
    page,
  }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'Próximo' }).click();
    await expect(page).toHaveURL(/data=2030-03-13/);
    await expect(page.locator('[data-periodo]')).toHaveText('quarta-feira, 13 de março de 2030');
    await page.getByRole('button', { name: 'Anterior' }).click();
    await page.getByRole('button', { name: 'Anterior' }).click();
    await expect(page).toHaveURL(/data=2030-03-11/);

    await page.getByLabel('Ir para a data').fill('2030-04-02');
    await expect(page).toHaveURL(/data=2030-04-02/);

    await page.getByRole('button', { name: 'Hoje', exact: true }).click();
    await expect(page).not.toHaveURL(/data=2030/);
  });

  test('atalhos de teclado navegam e estão documentados na tela', async ({ page }) => {
    await abrir(page);
    await page.locator('[data-atalhos-da-agenda] summary').click();

    await expect(page.locator('[data-atalhos-da-agenda]')).toContainText(
      'Remarcar o agendamento em foco',
    );

    await page.locator('h2[data-periodo]').click();
    await page.keyboard.press('j');
    await expect(page).toHaveURL(/data=2030-03-13/);
    await page.keyboard.press('k');
    await expect(page).toHaveURL(/data=2030-03-12/);
    await page.keyboard.press('w');
    await expect(page).toHaveURL(/visao=semana/);
    await page.keyboard.press('d');
    await expect(page).not.toHaveURL(/visao=semana/);
  });

  test('a semana mostra os sete dias de um recurso e o filtro troca o recurso', async ({
    page,
  }) => {
    const estado = await abrir(page);

    await page.getByRole('button', { name: 'Semana' }).click();

    const grade = page.getByRole('grid', { name: /Grade da agenda por dia/ });

    await expect(grade.getByRole('columnheader')).toHaveCount(7);
    await expect(grade.getByRole('columnheader').nth(1)).toContainText('ter, 12/03');
    await expect(page.locator('[data-periodo]')).toHaveText('11/03 a 17/03/2030');
    await expect(bloco(page, 'r1')).toBeVisible();

    expect(estado.quadros.at(-1)).toMatchObject({
      data: SEGUNDA,
      quantidade: 7,
      recursoId: 'rec1',
    });

    await page.getByRole('combobox', { name: 'Quem atende' }).click();
    await page.getByRole('option', { name: 'Sala 1' }).click();
    await expect(page).toHaveURL(/recurso=rec2/);
    await expect(bloco(page, 'r1')).toHaveCount(0);
    expect(estado.quadros.at(-1)).toMatchObject({ recursoId: 'rec2' });
  });

  test('o filtro por recurso no dia deixa uma coluna só', async ({ page }) => {
    await abrir(page);
    await page.getByRole('combobox', { name: 'Quem atende' }).click();
    await page.getByRole('option', { name: 'Sala 1' }).click();

    const grade = page.getByRole('grid');

    await expect(grade.getByRole('columnheader')).toHaveCount(1);
    await expect(grade.getByRole('columnheader', { name: /Sala 1/ })).toBeVisible();
  });
});

test.describe('Agenda: criar, remarcar e cancelar', () => {
  test('cria um agendamento escolhendo pessoa existente, serviço, recurso e horário livre', async ({
    page,
  }) => {
    const estado = await abrir(page);

    await page.getByRole('button', { name: 'Novo agendamento' }).first().click();

    const dialogo = page.getByRole('dialog', { name: 'Novo agendamento' });

    await dialogo.getByRole('combobox', { name: /Buscar cliente/ }).fill('ma');
    await dialogo.getByRole('option', { name: /Maria Souza/ }).click();
    await expect(dialogo.locator('[data-pessoa-escolhida]')).toHaveText('Maria Souza');

    await dialogo.getByLabel('Serviço').click();
    await page.getByRole('option', { name: /Consulta/ }).click();
    await dialogo.getByLabel('Quem atende').click();
    await page.getByRole('option', { name: 'Dra. Bia' }).click();
    await dialogo.locator('[data-horario]').first().click();
    await dialogo.getByRole('button', { name: 'Confirmar agendamento' }).click();

    await expect(dialogo).toBeHidden();
    expect(estado.agendamentos).toHaveLength(1);

    expect(estado.agendamentos[0]).toMatchObject({
      pessoaId: 'p-maria',
      recursoId: 'rec1',
      servicoId: 'sv1',
      inicio: iso(SEGUNDA, '08:00'),
    });

    expect(estado.agendamentos[0].chaveDeIdempotencia).toBeTruthy();
  });

  test('cadastra a pessoa na hora pelo cadastro do CRM e segue o agendamento (atalho N)', async ({
    page,
  }) => {
    const estado = await abrir(page);

    await page.locator('h2[data-periodo]').click();
    await page.keyboard.press('n');

    const dialogo = page.getByRole('dialog', { name: 'Novo agendamento' });

    await expect(dialogo).toBeVisible();
    await dialogo.getByRole('button', { name: 'Cadastrar novo cliente' }).click();
    await dialogo.getByLabel(/^Nome/).fill('Clara Nunes');
    await dialogo.getByLabel('Telefone', { exact: true }).fill('11955554444');
    await dialogo.getByRole('button', { name: 'Cadastrar e usar' }).click();
    await expect(dialogo.locator('[data-pessoa-escolhida]')).toHaveText('Clara Nunes');
    expect(estado.pessoasCriadas).toEqual([{ nome: 'Clara Nunes', telefone: '11955554444' }]);

    await dialogo.getByLabel('Serviço').click();
    await page.getByRole('option', { name: /Consulta/ }).click();
    await dialogo.getByLabel('Quem atende').click();
    await page.getByRole('option', { name: 'Sala 1' }).click();
    await dialogo.locator('[data-horario]').nth(1).click();
    await dialogo.getByRole('button', { name: 'Confirmar agendamento' }).click();

    await expect(dialogo).toBeHidden();
    expect(estado.agendamentos[0]).toMatchObject({ pessoaId: 'p-nova', recursoId: 'rec2' });
  });

  test('clicar num horário livre abre o novo agendamento já no recurso', async ({ page }) => {
    await abrir(page);
    await page.locator('[data-grade-da-agenda] [data-livre]').first().click();

    const dialogo = page.getByRole('dialog', { name: 'Novo agendamento' });

    await dialogo.getByLabel('Serviço').click();
    await page.getByRole('option', { name: /Consulta/ }).click();
    await expect(dialogo.getByLabel('Quem atende')).toContainText(/Dra\. Bia|Sala 1/);
  });

  test('o horário clicado aparece no topo e já vem marcado quando está livre', async ({ page }) => {
    await abrir(page);

    await page.route('**/horarios-livres**', (route) =>
      route.fulfill(
        resposta({
          fuso: 'America/Sao_Paulo',
          horarios: [{ inicio: iso(DIA, '08:00'), fim: iso(DIA, '09:00'), data: DIA }],
        }),
      ),
    );

    await page.locator('[data-grade-da-agenda] [data-livre]').first().click();

    const dialogo = page.getByRole('dialog', { name: 'Novo agendamento' });

    await expect(dialogo.locator('[data-sugestao]')).toContainText('Dra. Bia');
    await expect(dialogo.locator('[data-sugestao]')).toContainText('a partir de 08:00');
    await expect(dialogo.getByLabel('Quem atende')).toContainText('Dra. Bia');
    await dialogo.getByLabel('Serviço').click();
    await page.getByRole('option', { name: 'Consulta · 1 h' }).click();
    await expect(dialogo.locator('[data-horario]')).toHaveAttribute('aria-pressed', 'true');
  });

  test('reserva de 30 minutos cabe numa linha, com o resto no title', async ({ page }) => {
    const estado = criarEstado();

    estado.reservas[0].fim = iso(DIA, '10:30');
    await abrir(page, { estado });

    await expect(bloco(page, 'r1')).toHaveText('10:00 Maria Souza');
    await expect(bloco(page, 'r1')).toHaveAttribute('title', /Consulta/);
  });

  test('remarca por teclado: foco no bloco, R, horário livre e confirmar', async ({ page }) => {
    const estado = await abrir(page);

    await bloco(page, 'r4').focus();
    await page.keyboard.press('r');

    const dialogo = page.getByRole('dialog', { name: 'Remarcar agendamento' });

    await expect(dialogo).toBeVisible();
    await dialogo.locator('[data-horario]').nth(2).click();
    await dialogo.getByRole('button', { name: 'Confirmar novo horário' }).click();

    await expect(dialogo).toBeHidden();
    expect(estado.remarcacoes).toEqual([{ id: 'r4', inicio: iso(SEGUNDA, '14:00') }]);
  });

  test('as setas andam entre os blocos e Enter abre o detalhe', async ({ page }) => {
    await abrir(page);
    await bloco(page, 'r1').focus();
    await page.keyboard.press('ArrowDown');
    await expect(bloco(page, 'r2').or(bloco(page, 'r4')).first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Agendamento' })).toBeVisible();
  });

  test('do detalhe para Remarcar, o foco fica na janela nova', async ({ page }) => {
    await abrir(page);
    await bloco(page, 'r4').click();

    await page
      .getByRole('dialog', { name: 'Agendamento' })
      .getByRole('button', { name: 'Remarcar' })
      .click();

    const dialogo = page.getByRole('dialog', { name: 'Remarcar agendamento' });

    await expect(dialogo).toBeVisible();
    // A primeira janela termina de sair e não pode puxar o foco para o bloco atrás.
    await expect(page.getByRole('dialog', { name: 'Agendamento', exact: true })).toHaveCount(0);
    await page.waitForTimeout(300);
    await expect(dialogo.locator(':focus')).toHaveCount(1);
  });

  test('arrasta o bloco para outro horário, confirma e a agenda relê', async ({ page }) => {
    // Viewport alto: a grade inteira (10 h) cabe na tela e o mouse alcança os dois horários.
    await page.setViewportSize({ width: 1280, height: 1200 });

    const estado = await abrir(page);
    const origem = await bloco(page, 'r4').boundingBox();
    const coluna = await page.locator('[data-grade-da-agenda] [data-coluna^="rec1"]').boundingBox();
    // A grade vai de 08:00 a 18:00 (10 h): subir duas horas = 20% da altura da coluna.
    const sobe = coluna.height * 0.2;

    await page.mouse.move(origem.x + origem.width / 2, origem.y + 8);
    await page.mouse.down();
    await page.mouse.move(origem.x + origem.width / 2, origem.y + 8 - sobe / 2, { steps: 5 });
    await page.mouse.move(origem.x + origem.width / 2, origem.y + 8 - sobe, { steps: 5 });
    await expect(page.locator('[data-fantasma]')).toBeVisible();
    await page.mouse.up();

    const dialogo = page.getByRole('dialog', { name: 'Mover o agendamento?' });

    await expect(dialogo).toBeVisible();
    await expect(dialogo.locator('[data-destino]')).toContainText('14:30');
    await dialogo.getByRole('button', { name: 'Mover', exact: true }).click();
    await expect(dialogo).toBeHidden();

    expect(estado.remarcacoes).toEqual([{ id: 'r4', inicio: iso(DIA, '14:30') }]);
    await expect(bloco(page, 'r4')).toHaveAccessibleName(/das 14:30 às 15:30/);
  });

  test('cancela com o motivo escolhido e o bloco some da grade', async ({ page }) => {
    const estado = await abrir(page);

    await bloco(page, 'r4').click();

    await page
      .getByRole('dialog', { name: 'Agendamento' })
      .getByRole('button', { name: 'Cancelar agendamento' })
      .click();

    const dialogo = page
      .getByRole('alertdialog')
      .or(page.getByRole('dialog', { name: /Cancelar este agendamento/ }));

    await dialogo.getByLabel('A equipe cancelou').check();
    await dialogo.getByRole('button', { name: 'Cancelar agendamento' }).click();

    await expect(dialogo).toBeHidden();
    expect(estado.cancelamentos).toEqual([{ id: 'r4', motivo: 'equipe' }]);
    await expect(bloco(page, 'r4')).toHaveCount(0);
  });

  test('conflito 409: mostra a recusa em português, relê a agenda e deixa escolher outro horário', async ({
    page,
  }) => {
    const estado = await abrir(page);

    await bloco(page, 'r4').focus();
    await page.keyboard.press('r');

    const dialogo = page.getByRole('dialog', { name: 'Remarcar agendamento' });

    await dialogo.locator('[data-horario]').first().click();

    const leituras = estado.quadros.length;

    estado.conflito = 'ocupado';
    await dialogo.getByRole('button', { name: 'Confirmar novo horário' }).click();

    await expect(dialogo.locator('[data-recusa]')).toContainText('acabou de ser ocupado');
    await expect(dialogo).toBeVisible();
    await expect.poll(() => estado.quadros.length).toBeGreaterThan(leituras);

    estado.conflito = null;
    await dialogo.locator('[data-horario]').nth(1).click();
    await dialogo.getByRole('button', { name: 'Confirmar novo horário' }).click();
    await expect(dialogo).toBeHidden();
    expect(estado.remarcacoes).toHaveLength(1);
  });
});

test.describe('Agenda: papéis, módulo e celular', () => {
  test('o MASTER só consulta: sem novo, sem remarcar, sem cancelar e sem arrastar', async ({
    page,
  }) => {
    await abrir(page, { role: 'MASTER' });

    await expect(page.getByText(/Seu papel só consulta a agenda/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Novo agendamento' })).toHaveCount(0);
    await expect(bloco(page, 'r4')).not.toHaveAttribute('title', /Arraste/);

    await bloco(page, 'r4').click();

    const dialogo = page.getByRole('dialog', { name: 'Agendamento' });

    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByRole('button', { name: 'Remarcar' })).toHaveCount(0);
    await expect(dialogo.getByRole('button', { name: 'Cancelar agendamento' })).toHaveCount(0);
  });

  test('sem o módulo agenda contratado, a rota some e o menu não mostra a Agenda', async ({
    page,
  }) => {
    await abrir(page, { modulos: ['crm'] });
    await expect(page).not.toHaveURL(/\/agenda/);
    await expect(page.getByRole('link', { name: 'Agenda', exact: true })).toHaveCount(0);
  });

  test('com o módulo, o menu mostra a Agenda', async ({ page }) => {
    await abrir(page);
    await expect(page.getByRole('link', { name: 'Agenda', exact: true }).first()).toBeVisible();
  });

  test('no celular de 375 px vira lista do dia, sem rolagem horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });

    const estado = await abrir(page);

    await expect(page.locator('[data-lista-da-agenda]')).toBeVisible();
    await expect(page.locator('[data-grade-da-agenda]')).toBeHidden();
    await expect(page.locator('[data-lista-da-agenda] [data-reserva-id="r1"]')).toBeVisible();
    await expect(page.locator('[data-lista-da-agenda] [data-livre]').first()).toBeVisible();
    await expect(page.locator('[data-lista-da-agenda] [data-bloqueio]')).toBeVisible();

    const larguras = await page.evaluate(() => ({
      pagina: document.documentElement.scrollWidth,
      janela: document.documentElement.clientWidth,
    }));

    expect(larguras.pagina).toBeLessThanOrEqual(larguras.janela);

    await page.locator('[data-lista-da-agenda] [data-reserva-id="r4"]').click();

    await page
      .getByRole('dialog', { name: 'Agendamento' })
      .getByRole('button', { name: 'Cancelar agendamento' })
      .click();

    await page
      .getByRole('dialog', { name: /Cancelar este agendamento/ })
      .getByRole('button', { name: 'Cancelar agendamento' })
      .click();

    await expect.poll(() => estado.cancelamentos.length).toBe(1);
  });

  test('sem recursos cadastrados, a tela ensina o que fazer', async ({ page }) => {
    const estado = criarEstado();

    await mockApi(page, 'DONO', estado);

    await page.route('**/api/agenda/quadro*', (route) =>
      route.fulfill(
        resposta({
          fuso: 'America/Sao_Paulo',
          dias: diasDoQuadro(DIA, 1),
          recursos: [],
          reservas: [],
          truncado: false,
        }),
      ),
    );

    await page.goto(`/agenda?data=${DIA}`);
    await expect(page.getByText('Nenhum profissional ou sala na agenda')).toBeVisible();
    await expect(page.getByText(/ao menos um profissional ou sala ativo/)).toBeVisible();
  });

  test('erro ao carregar mostra o motivo e permite tentar de novo', async ({ page }) => {
    const estado = criarEstado();

    await mockApi(page, 'DONO', estado);

    let falhar = true;

    await page.route('**/api/agenda/quadro*', (route) => {
      if (falhar) {
        return route.fulfill({
          status: 500,
          json: { statusCode: 500, error: { code: 'INTERNAL_ERROR', message: 'Falha temporária' } },
        });
      }

      return route.fallback();
    });

    await page.goto(`/agenda?data=${DIA}`);
    await expect(page.getByText('Não foi possível carregar a agenda.')).toBeVisible();
    falhar = false;
    await page.getByRole('button', { name: 'Tentar de novo' }).click();
    await expect(bloco(page, 'r1')).toBeVisible();
  });
});
