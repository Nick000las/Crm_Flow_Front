/**
 * @file E2E do cadastro da agenda (S3-A01) com a API mockada: recursos, serviços (e quem atende),
 * expediente semanal com a sobreposição recusada antes de salvar, bloqueios (instantes no fuso do
 * tenant), regra de antecedência e limite por dia, confirmação das exclusões, o OPERADOR só
 * lendo e o celular de 390 px sem rolagem horizontal.
 */
import { expect, test } from '@playwright/test';

import { resposta } from './helpers/funil';

const usuario = (role, modulos = ['crm', 'agenda']) => ({
  id: 'u1',
  nome: 'Olívia',
  email: 'olivia@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: modulos,
  featuresAtivas: ['agenda.base'],
});

const recurso = (id, tipo, nome, extra = {}) => ({
  id,
  tipo,
  nome,
  descricao: null,
  usuarioId: null,
  unidadeId: null,
  ativo: true,
  criadoEm: '2030-01-01T00:00:00.000Z',
  atualizadoEm: '2030-01-01T00:00:00.000Z',
  ...extra,
});

function criarEstado({ vazio = false } = {}) {
  return {
    recursos: vazio
      ? []
      : [
          recurso('u-centro', 'unidade', 'Unidade Centro'),
          recurso('rec1', 'profissional', 'Dra. Bia', { unidadeId: 'u-centro' }),
          recurso('rec2', 'sala', 'Sala 1', { ativo: false }),
        ],
    servicos: vazio
      ? []
      : [
          {
            id: 'sv1',
            nome: 'Consulta',
            descricao: null,
            duracaoMinutos: 90,
            intervaloMinutos: 10,
            ativo: true,
            recursoIds: ['rec1'],
          },
        ],
    expediente: {
      rec1: [
        { diaSemana: 1, inicio: '08:00', fim: '12:00' },
        { diaSemana: 1, inicio: '14:00', fim: '18:00' },
      ],
    },
    bloqueios: [],
    regras: { padrao: null, porRecurso: [] },
    chamadas: [],
    proximoId: 1,
  };
}

const REGRA_DO_SISTEMA = {
  antecedenciaMinimaMinutos: 0,
  antecedenciaMaximaDias: 90,
  limitePorDia: null,
};

const pagina = (itens) => ({ itens, total: itens.length, pagina: 1, porPagina: 100 });

async function mockApi(page, role, estado) {
  const user = usuario(role);
  const registrar = (metodo, path, corpo) => estado.chamadas.push({ metodo, path, corpo });

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = req.method();
    const corpo = metodo === 'GET' || metodo === 'DELETE' ? undefined : req.postDataJSON();

    if (path === '/auth/session') {
      return route.fulfill(resposta({ accessToken: 'test-access-token', user }));
    }

    if (path === '/me') {
      return route.fulfill(resposta(user));
    }

    if (path === '/auth/preferencias') {
      return route.fulfill(resposta({ menu: { recolhido: false, gruposAbertos: [] } }));
    }

    if (path.startsWith('/notificacoes')) {
      return route.fulfill(resposta({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 }));
    }

    if (path === '/agenda/quadro') {
      return route.fulfill(
        resposta({
          fuso: 'America/Sao_Paulo',
          dias: [],
          recursos: estado.recursos
            .filter((item) => item.ativo)
            .map((item) => ({ ...item, expediente: estado.expediente[item.id] ?? [] })),
          reservas: [],
          truncado: false,
        }),
      );
    }

    if (!path.startsWith('/agenda/')) {
      return route.fulfill(resposta([]));
    }

    if (metodo !== 'GET') {
      registrar(metodo, path, corpo);
    }

    if (path === '/agenda/recursos' && metodo === 'GET') {
      return route.fulfill(resposta(pagina(estado.recursos)));
    }

    if (path === '/agenda/recursos' && metodo === 'POST') {
      const criado = recurso(`novo-${estado.proximoId++}`, corpo.tipo, corpo.nome, corpo);

      estado.recursos.push(criado);

      return route.fulfill({ status: 201, json: { statusCode: 201, data: criado } });
    }

    const doRecurso = /^\/agenda\/recursos\/([^/]+)$/.exec(path);

    if (doRecurso && metodo === 'PATCH') {
      const alvo = estado.recursos.find((item) => item.id === doRecurso[1]);

      Object.assign(alvo, corpo);

      return route.fulfill(resposta(alvo));
    }

    if (doRecurso && metodo === 'DELETE') {
      estado.recursos = estado.recursos.filter((item) => item.id !== doRecurso[1]);

      return route.fulfill(resposta({ removido: true }));
    }

    if (path === '/agenda/servicos' && metodo === 'GET') {
      return route.fulfill(resposta(pagina(estado.servicos)));
    }

    if (path === '/agenda/servicos' && metodo === 'POST') {
      const criado = { id: `sv-${estado.proximoId++}`, descricao: null, recursoIds: [], ...corpo };

      estado.servicos.push(criado);

      return route.fulfill({ status: 201, json: { statusCode: 201, data: criado } });
    }

    const recursosDoServico = /^\/agenda\/servicos\/([^/]+)\/recursos$/.exec(path);

    if (recursosDoServico && metodo === 'PUT') {
      const alvo = estado.servicos.find((item) => item.id === recursosDoServico[1]);

      alvo.recursoIds = corpo.recursoIds;

      return route.fulfill(resposta(alvo));
    }

    const expediente = /^\/agenda\/recursos\/([^/]+)\/expediente$/.exec(path);

    if (expediente && metodo === 'GET') {
      return route.fulfill(resposta({ intervalos: estado.expediente[expediente[1]] ?? [] }));
    }

    if (expediente && metodo === 'PUT') {
      estado.expediente[expediente[1]] = corpo.intervalos;

      return route.fulfill(resposta({ intervalos: corpo.intervalos }));
    }

    if (path === '/agenda/bloqueios' && metodo === 'GET') {
      return route.fulfill(resposta(pagina(estado.bloqueios)));
    }

    if (path === '/agenda/bloqueios' && metodo === 'POST') {
      const criado = { id: `bq-${estado.proximoId++}`, ...corpo };

      estado.bloqueios.push(criado);

      return route.fulfill({ status: 201, json: { statusCode: 201, data: criado } });
    }

    const doBloqueio = /^\/agenda\/bloqueios\/([^/]+)$/.exec(path);

    if (doBloqueio && metodo === 'DELETE') {
      estado.bloqueios = estado.bloqueios.filter((item) => item.id !== doBloqueio[1]);

      return route.fulfill(resposta({ removido: true }));
    }

    if (path === '/agenda/regras' && metodo === 'GET') {
      return route.fulfill(
        resposta({
          padrao: estado.regras.padrao ?? REGRA_DO_SISTEMA,
          padraoDoSistema: !estado.regras.padrao,
          porRecurso: estado.regras.porRecurso,
        }),
      );
    }

    if (path === '/agenda/regras' && metodo === 'PUT') {
      estado.regras.padrao = corpo;

      return route.fulfill(resposta(corpo));
    }

    return route.fulfill(resposta([]));
  });
}

async function abrir(page, { role = 'DONO', url = '/agenda/cadastro', vazio = false } = {}) {
  const estado = criarEstado({ vazio });

  await mockApi(page, role, estado);
  await page.goto(url);

  return estado;
}

const chamadas = (estado, metodo, path) =>
  estado.chamadas.filter((item) => item.metodo === metodo && item.path === path);

const semRolagemHorizontal = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test.describe('Cadastro da agenda', () => {
  test('lista os recursos por tipo e cria um profissional ligado à unidade', async ({ page }) => {
    const estado = await abrir(page);

    await expect(page.getByRole('heading', { name: 'Cadastro da agenda' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Profissionais \(1\)/ })).toBeVisible();
    await expect(page.getByText('Unidade: Unidade Centro')).toBeVisible();
    await expect(page.getByText('Inativo')).toBeVisible();

    await page.getByRole('button', { name: 'Novo profissional ou sala' }).click();

    const dialogo = page.getByRole('dialog', { name: 'Novo profissional ou sala' });

    await dialogo.getByRole('button', { name: 'Cadastrar' }).click();
    await expect(dialogo.getByText('Informe o nome.')).toBeVisible();
    expect(chamadas(estado, 'POST', '/agenda/recursos')).toHaveLength(0);

    await dialogo.getByLabel(/^Nome/).fill('Dr. Caio');
    await dialogo.getByRole('button', { name: 'Cadastrar' }).click();

    await expect.poll(() => chamadas(estado, 'POST', '/agenda/recursos').length).toBe(1);

    expect(chamadas(estado, 'POST', '/agenda/recursos')[0].corpo).toEqual({
      tipo: 'profissional',
      nome: 'Dr. Caio',
      descricao: null,
      unidadeId: null,
      ativo: true,
    });

    await expect(page.getByText('Dr. Caio')).toBeVisible();
  });

  test('desativar e excluir pedem confirmação e Cancelar não grava nada', async ({ page }) => {
    const estado = await abrir(page);
    const linha = page.locator('li', { hasText: 'Dra. Bia' });

    await linha.getByRole('button', { name: 'Excluir' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar' }).click();
    expect(chamadas(estado, 'DELETE', '/agenda/recursos/rec1')).toHaveLength(0);

    await linha.getByRole('button', { name: 'Desativar' }).click();

    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Desativar', exact: true })
      .click();

    await expect
      .poll(() => chamadas(estado, 'PATCH', '/agenda/recursos/rec1')[0]?.corpo)
      .toEqual({ ativo: false });

    await linha.getByRole('button', { name: 'Excluir' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir cadastro' }).click();
    await expect.poll(() => chamadas(estado, 'DELETE', '/agenda/recursos/rec1').length).toBe(1);
  });

  test('o serviço nasce com duração, intervalo e quem atende', async ({ page }) => {
    const estado = await abrir(page);

    await page.getByRole('tab', { name: 'Serviços' }).click();
    await expect(page.getByText('Duração: 1 h 30 min')).toBeVisible();

    await page.getByRole('button', { name: 'Novo serviço' }).click();

    const dialogo = page.getByRole('dialog', { name: 'Novo serviço' });

    await dialogo.getByLabel(/^Nome/).fill('Retorno');
    await dialogo.getByLabel(/^Duração/).fill('3');
    await dialogo.getByRole('button', { name: 'Criar serviço' }).click();
    await expect(dialogo.getByText('Informe a duração em minutos, de 5 a 1440.')).toBeVisible();

    await dialogo.getByLabel(/^Duração/).fill('30');
    await dialogo.getByRole('checkbox', { name: /Dra\. Bia/ }).click();
    await dialogo.getByRole('button', { name: 'Criar serviço' }).click();

    await expect.poll(() => chamadas(estado, 'POST', '/agenda/servicos').length).toBe(1);

    expect(chamadas(estado, 'POST', '/agenda/servicos')[0].corpo).toEqual({
      nome: 'Retorno',
      descricao: null,
      instrucoesDePreparo: null,
      duracaoMinutos: 30,
      intervaloMinutos: 0,
      ativo: true,
    });

    await expect
      .poll(() => estado.chamadas.find((item) => item.metodo === 'PUT')?.corpo)
      .toEqual({ recursoIds: ['rec1'] });
  });

  for (const { tela, width, height } of [
    { tela: 'no desktop baixo', width: 1440, height: 600 },
    { tela: 'no celular', width: 390, height: 700 },
  ]) {
    test(`janela alta, ${tela}, rola com o título e os botões à vista`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await abrir(page, { url: '/agenda/cadastro?aba=servicos' });
      await page.getByRole('button', { name: 'Novo serviço' }).click();

      const dialogo = page.getByRole('dialog', { name: 'Novo serviço' });
      const fixos = [
        dialogo.getByRole('heading', { name: 'Novo serviço' }),
        dialogo.getByRole('button', { name: 'Fechar' }),
        dialogo.getByRole('button', { name: 'Cancelar' }),
        dialogo.getByRole('button', { name: 'Criar serviço' }),
      ];

      for (const parte of [0, 0.5, 1]) {
        const rola = await dialogo.evaluate((el, fracao) => {
          el.scrollTop = (el.scrollHeight - el.clientHeight) * fracao;

          return el.scrollHeight > el.clientHeight;
        }, parte);

        expect(rola).toBe(true);

        for (const alvo of fixos) {
          await expect(alvo).toBeInViewport({ ratio: 1 });
        }
      }
    });
  }

  test('o expediente recusa turnos sobrepostos e salva o corpo certo', async ({ page }) => {
    const estado = await abrir(page);

    await page.getByRole('tab', { name: 'Expediente' }).click();
    await expect(page.getByText('Pausa das 12:00 às 14:00')).toBeVisible();

    const segunda = page.locator('[data-dia="1"]');

    await segunda.getByRole('button', { name: 'Adicionar turno' }).click();
    // O novo turno nasce depois do último (19:00 às 23:00); puxamos o início para dentro do outro.
    await segunda.getByLabel(/^Início · Turno 3/).fill('17:00');
    await page.getByRole('button', { name: 'Salvar expediente' }).click();
    await expect(page.getByText('Este turno se sobrepõe a outro do mesmo dia.')).toBeVisible();
    expect(estado.chamadas.filter((item) => item.metodo === 'PUT')).toHaveLength(0);

    await segunda.getByLabel(/^Início · Turno 3/).fill('19:00');
    await page.getByRole('button', { name: 'Salvar expediente' }).click();

    await expect
      .poll(() => estado.chamadas.find((item) => item.metodo === 'PUT')?.corpo)
      .toEqual({
        intervalos: [
          { diaSemana: 1, inicio: '08:00', fim: '12:00' },
          { diaSemana: 1, inicio: '14:00', fim: '18:00' },
          { diaSemana: 1, inicio: '19:00', fim: '23:00' },
        ],
      });
  });

  test('copiar a segunda para os dias úteis preenche o rascunho sem gravar', async ({ page }) => {
    const estado = await abrir(page);

    await page.getByRole('tab', { name: 'Expediente' }).click();

    await page
      .locator('[data-dia="1"]')
      .getByRole('button', { name: /Copiar para/ })
      .click();

    await page.getByRole('menuitem', { name: 'Segunda a sexta' }).click();

    await expect(
      page.locator('[data-dia="5"]').getByText('Pausa das 12:00 às 14:00'),
    ).toBeVisible();

    await expect(page.getByText('Você tem alterações não salvas')).toBeVisible();
    expect(estado.chamadas.filter((item) => item.metodo === 'PUT')).toHaveLength(0);
  });

  test('o bloqueio de dia inteiro vai em instantes do fuso da empresa', async ({ page }) => {
    const estado = await abrir(page);

    await page.getByRole('tab', { name: 'Bloqueios' }).click();
    await expect(page.getByText('Nenhum bloqueio')).toBeVisible();
    await page.getByRole('button', { name: 'Novo bloqueio' }).first().click();

    const dialogo = page.getByRole('dialog', { name: 'Novo bloqueio' });

    await dialogo.getByLabel(/^Motivo/).fill('Férias de julho');
    await dialogo.getByLabel(/^Data de início/).fill('2030-07-01');
    await dialogo.getByLabel(/^Data de fim/).fill('2030-07-15');
    await dialogo.getByRole('button', { name: 'Criar bloqueio' }).click();

    await expect.poll(() => chamadas(estado, 'POST', '/agenda/bloqueios').length).toBe(1);

    expect(chamadas(estado, 'POST', '/agenda/bloqueios')[0].corpo).toEqual({
      recursoId: null,
      tipo: 'ferias',
      motivo: 'Férias de julho',
      inicio: '2030-07-01T03:00:00.000Z',
      fim: '2030-07-16T03:00:00.000Z',
    });

    await expect(page.getByText('01/07/2030 a 15/07/2030')).toBeVisible();

    await page.getByRole('button', { name: 'Remover' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Remover bloqueio' }).click();
    await expect.poll(() => estado.bloqueios.length).toBe(0);
  });

  test('a regra converte a unidade e aceita "sem limite"', async ({ page }) => {
    const estado = await abrir(page);

    await page.getByRole('tab', { name: 'Regras' }).click();
    await expect(page.getByText(/vale a padrão do sistema/)).toBeVisible();

    await page.getByRole('textbox', { name: 'Antecedência mínima' }).fill('2');
    await page.getByRole('combobox', { name: 'Unidade' }).click();
    await page.getByRole('option', { name: 'horas' }).click();
    await page.getByLabel('Agendar até daqui a (dias)').fill('60');
    await page.getByRole('checkbox', { name: 'Sem limite por dia' }).uncheck();
    await page.getByLabel('Máximo de atendimentos por dia').fill('0');
    await page.getByRole('button', { name: 'Salvar regra' }).click();
    await expect(page.getByText('Informe um número inteiro de 1 a 1000.')).toBeVisible();

    await page.getByRole('checkbox', { name: 'Sem limite por dia' }).check();
    await page.getByRole('button', { name: 'Salvar regra' }).click();

    await expect
      .poll(() => chamadas(estado, 'PUT', '/agenda/regras')[0]?.corpo)
      .toEqual({
        antecedenciaMinimaMinutos: 120,
        antecedenciaMaximaDias: 60,
        limitePorDia: null,
      });
  });

  test('a regra padrão do sistema salva sem alteração; editar mostra Descartar', async ({
    page,
  }) => {
    const estado = await abrir(page);

    await page.getByRole('tab', { name: 'Regras' }).click();

    const minima = page.getByRole('textbox', { name: 'Antecedência mínima' });
    const original = await minima.inputValue();

    await expect(page.getByRole('button', { name: 'Descartar' })).toHaveCount(0);
    await minima.fill('7');
    await page.getByRole('button', { name: 'Descartar' }).click();
    await expect(minima).toHaveValue(original);

    await page.getByRole('button', { name: 'Salvar regra' }).click();
    await expect.poll(() => chamadas(estado, 'PUT', '/agenda/regras').length).toBe(1);
  });

  test('o OPERADOR só consulta: sem botões de escrita', async ({ page }) => {
    await abrir(page, { role: 'OPERADOR' });

    await expect(page.getByText(/Seu papel só consulta o cadastro/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Novo profissional ou sala' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Excluir' })).toHaveCount(0);
    await expect(page.getByText('Dra. Bia')).toBeVisible();
  });

  test('sem recursos, a agenda leva ao cadastro pelo estado vazio', async ({ page }) => {
    await abrir(page, { url: '/agenda', vazio: true });

    await expect(page.getByText('Nenhum profissional ou sala na agenda')).toBeVisible();
    await page.getByRole('link', { name: 'Cadastrar a agenda' }).click();
    await expect(page).toHaveURL(/\/agenda\/cadastro/);
    await expect(page.getByText('Nenhum profissional ou sala cadastrado')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Três passos para a agenda/ })).toBeVisible();
  });

  test('os primeiros passos só somem com quem atende, serviço e expediente prontos', async ({
    page,
  }) => {
    await abrir(page, { vazio: true });

    const passos = page.getByRole('region', { name: /Três passos para a agenda/ });

    await expect(passos).toContainText('0 de 3 prontos');
    await page.getByRole('button', { name: 'Novo profissional ou sala' }).click();

    const pessoa = page.getByRole('dialog', { name: 'Novo profissional ou sala' });

    await pessoa.getByLabel(/^Nome/).fill('Dr. Caio');
    await pessoa.getByRole('button', { name: 'Cadastrar' }).click();
    await expect(passos).toContainText('1 de 3 prontos');

    await expect(
      page.getByText('Cadastro criado. Próximo passo: cadastrar um serviço.'),
    ).toBeVisible();

    await passos.getByRole('button', { name: 'Próximo passo: cadastrar um serviço' }).click();
    await expect(page).toHaveURL(/aba=servicos/);
    await page.getByRole('button', { name: 'Novo serviço' }).click();

    const servico = page.getByRole('dialog', { name: 'Novo serviço' });

    await servico.getByLabel(/^Nome/).fill('Corte');
    await servico.getByLabel(/^Duração/).fill('30');

    const quemAtende = servico.getByRole('checkbox', { name: /Dr\. Caio/ });

    if (!(await quemAtende.isChecked())) {
      await quemAtende.click();
    }

    await servico.getByRole('button', { name: 'Criar serviço' }).click();
    await expect(passos).toContainText('2 de 3 prontos');

    await passos.getByRole('button', { name: 'Próximo passo: definir o expediente' }).click();
    await page.getByRole('button', { name: /Preencher com horário comercial/ }).click();
    await page.getByRole('button', { name: 'Salvar expediente' }).click();
    await expect(page.getByText('Expediente salvo.')).toBeVisible();
    await expect(passos).toHaveCount(0);
  });

  test('sem serviço, "Novo agendamento" leva ao cadastro de serviços', async ({ page }) => {
    const estado = await abrir(page, { url: '/agenda' });

    estado.servicos = [];
    await page.getByRole('button', { name: 'Novo agendamento' }).first().click();
    await page.getByRole('link', { name: 'Cadastrar serviço' }).click();
    await expect(page).toHaveURL(/\/agenda\/cadastro\?aba=servicos/);
  });

  test('sem serviço, o OPERADOR lê a quem pedir', async ({ page }) => {
    const estado = await abrir(page, { role: 'OPERADOR', url: '/agenda' });

    estado.servicos = [];
    await page.getByRole('button', { name: 'Novo agendamento' }).first().click();

    const dialogo = page.getByRole('dialog', { name: 'Novo agendamento' });

    await expect(dialogo.getByText(/Peça ao proprietário/)).toBeVisible();
    await expect(dialogo.getByRole('link', { name: 'Cadastrar serviço' })).toHaveCount(0);
  });

  test('serviço único já vem escolhido, com quem o atende', async ({ page }) => {
    await abrir(page, { url: '/agenda' });
    await page.getByRole('button', { name: 'Novo agendamento' }).first().click();

    const dialogo = page.getByRole('dialog', { name: 'Novo agendamento' });

    await expect(dialogo.getByLabel('Serviço')).toContainText('Consulta');
    await expect(dialogo.getByLabel('Quem atende')).toContainText('Dra. Bia');
  });

  test('no celular de 390 px nenhuma aba rola na horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrir(page);

    for (const aba of ['Equipe e salas', 'Serviços', 'Expediente', 'Bloqueios', 'Regras']) {
      await page.getByRole('tab', { name: aba }).click();
      await expect(page.getByRole('tab', { name: aba })).toHaveAttribute('aria-selected', 'true');
      await page.waitForTimeout(250);
      expect(await semRolagemHorizontal(page), aba).toBe(true);
    }
  });
});
