/**
 * @file E2E do painel lateral da conversa (S2-E03) com a API mockada: blocos da pessoa, das
 * etiquetas, das oportunidades abertas (com o orçamento mais recente) e dos próximos
 * agendamentos; falha parcial (um bloco com erro não derruba os outros); teclado (P abre e fecha,
 * Esc fecha a gaveta); celular de 375 px com gaveta e sem rolagem horizontal; e módulos não
 * contratados que escondem os blocos.
 */
import { expect, test } from '@playwright/test';

const CONVERSA = '11111111-1111-4111-8111-111111111111';
const PESSOA = '33333333-3333-4333-8333-333333333331';
const OPORTUNIDADE = '55555555-5555-4555-8555-555555555551';
const HORA = 3_600_000;
const DIA = 24 * HORA;

const usuario = (modulos = ['atendimento', 'crm', 'agenda']) => ({
  id: 'u1',
  nome: 'Olívia',
  email: 'olivia@example.test',
  role: 'OPERADOR',
  tenantId: 't1',
  modulosAtivos: modulos,
  featuresAtivas: ['atendimento.inbox', 'agenda.base', 'crm.orcamentos'],
});

const erro = (status, message) => ({
  status,
  json: { statusCode: status, error: { code: 'INTERNAL', message } },
});

function criarBackend({ modulos, pessoa = true, falhas = [] } = {}) {
  const agora = Date.now();

  return {
    usuario: usuario(modulos),
    falhas: new Set(falhas),
    chamadas: [],
    conversa: {
      id: CONVERSA,
      status: 'aberta',
      modoIa: 'shadow',
      canal: { id: 'canal-1', nome: 'WhatsApp', tipo: 'whatsapp' },
      contato: { id: 'c1', nomePerfil: 'Ana Souza', telefone: '11999990000' },
      pessoa: pessoa ? { id: PESSOA, nome: 'Ana Souza', situacao: 'ativa' } : null,
      responsavel: null,
      ultimaMensagem: null,
      atividadeEm: new Date(agora - HORA).toISOString(),
      criadaEm: new Date(agora - HORA).toISOString(),
      janelaAbertaAte: new Date(agora + 20 * HORA).toISOString(),
      transbordo: null,
      rascunhoPendenteId: null,
      etiquetas: [{ id: 'e1', nome: 'Dúvida', cor: 'azul', ativa: true }],
    },
    resumo: {
      pessoaId: PESSOA,
      total: 1,
      comOrcamentos: true,
      oportunidades: [
        {
          id: OPORTUNIDADE,
          funilId: 'f1',
          funilNome: 'Vendas',
          etapaId: 's1',
          etapaNome: 'Proposta',
          valor: 1500,
          moeda: 'BRL',
          orcamento: {
            id: 'o1',
            numero: 2,
            situacao: 'enviado',
            validade: '2030-01-01',
            totalCentavos: 150000,
            moeda: 'BRL',
          },
        },
      ],
    },
    reservas: {
      fuso: 'America/Sao_Paulo',
      proximas: [
        {
          id: 'r1',
          recursoId: 'rec1',
          recursoNome: 'Dra. Bia',
          servicoId: 'sv1',
          servicoNome: 'Consulta',
          pessoaId: PESSOA,
          inicio: new Date(agora + 2 * DIA).toISOString(),
          fim: new Date(agora + 2 * DIA + HORA).toISOString(),
          estado: 'confirmada',
          expiraEm: null,
          origem: 'equipe',
          criadoPorId: 'u1',
          canceladaEm: null,
          motivoCancelamento: null,
        },
      ],
      passadas: [],
    },
  };
}

async function mockApi(page, backend) {
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api/, '');
    let data = [];
    const status = 200;

    backend.chamadas.push(path);

    if (path === '/auth/session') {
      data =
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'test-access-token', user: backend.usuario };
    } else if (path === '/me') {
      data = backend.usuario;
    } else if (path === '/auth/settings') {
      data = { email: backend.usuario.email, mfaEnabled: false, mfa: { enabled: false } };
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/etiquetas') {
      data = { itens: [], limite: 50 };
    } else if (path === '/atendimento/conversas') {
      data = { itens: [backend.conversa], proximoCursor: null };
    } else if (path === '/atendimento/conversas/contagens') {
      data = {
        minhas: 0,
        semDono: 1,
        comBot: 0,
        aguardandoHumano: 0,
        aguardandoAprovacao: 0,
        encerradas: 0,
      };
    } else if (path === `/atendimento/conversas/${CONVERSA}`) {
      data = backend.conversa;
    } else if (path === `/atendimento/conversas/${CONVERSA}/mensagens`) {
      data = { itens: [], proximoCursor: null };
    } else if (path === `/atendimento/conversas/${CONVERSA}/rascunho`) {
      data = { rascunho: null };
    } else if (path === `/atendimento/conversas/${CONVERSA}/historico`) {
      data = { itens: [] };
    } else if (path === `/atendimento/conversas/${CONVERSA}/lida`) {
      data = { marcada: true };
    } else if (path === `/crm/leads/${PESSOA}/resumo-para-conversa`) {
      if (backend.falhas.has('oportunidades')) {
        await route.fulfill(erro(500, 'Falha no CRM'));

        return;
      }

      data = backend.resumo;
    } else if (path === `/agenda/pessoas/${PESSOA}/reservas`) {
      if (backend.falhas.has('agendamentos')) {
        await route.fulfill(erro(500, 'Falha na agenda'));

        return;
      }

      data = backend.reservas;
    }

    await route.fulfill({ status, json: { statusCode: status, data } });
  });

  await page.routeWebSocket(/\/socket\.io\//, (ws) => {
    ws.send(
      `0${JSON.stringify({ sid: 'eio-1', upgrades: [], pingInterval: 25000, pingTimeout: 60000, maxPayload: 1000000 })}`,
    );

    ws.onMessage((pacote) => {
      if (typeof pacote === 'string' && pacote.startsWith('40/atendimento')) {
        ws.send(`40/atendimento,${JSON.stringify({ sid: 'socket-1' })}`);
      }
    });
  });
}

async function abrir(page, opcoes) {
  const backend = criarBackend(opcoes);

  await mockApi(page, backend);
  await page.goto(`/atendimento/inbox?conversa=${CONVERSA}`);

  return backend;
}

const painel = (page) => page.locator('[data-painel-da-conversa]');
const semRolagemHorizontal = async (page) => {
  const largo = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );

  expect(largo).toBe(false);
};

test.describe('painel lateral da conversa (tela larga)', () => {
  test.use({ viewport: { width: 1600, height: 900 } });

  test('mostra pessoa, etiquetas, oportunidade com orçamento e agendamento', async ({ page }) => {
    await abrir(page);

    await expect(painel(page)).toBeVisible();
    await expect(page.locator('[data-painel-bloco="pessoa"]')).toContainText('Ana Souza');
    await expect(page.locator('[data-painel-telefone]')).toHaveText('(11) 99999-0000');

    await expect(
      page.locator('[data-painel-bloco="pessoa"]').getByRole('link', { name: /Abrir ficha/ }),
    ).toBeVisible();

    await expect(page.locator('[data-painel-bloco="etiquetas"]')).toContainText('Dúvida');

    const oportunidade = page.locator('[data-painel-bloco="oportunidades"]');

    await expect(oportunidade).toContainText('Vendas');
    await expect(oportunidade).toContainText('Proposta');
    await expect(oportunidade).toContainText('R$');
    await expect(oportunidade.locator('[data-orcamento]')).toContainText('#2');

    await expect(oportunidade.getByRole('link', { name: /Abrir negócio/ })).toHaveAttribute(
      'href',
      new RegExp(`/crm/negocios/oportunidades/${OPORTUNIDADE}`),
    );

    const agendamentos = page.locator('[data-painel-bloco="agendamentos"]');

    await expect(agendamentos).toContainText('Confirmado');
    await expect(agendamentos).toContainText('Dra. Bia');
    await semRolagemHorizontal(page);
  });

  test('falha parcial: o bloco com erro ensina a tentar de novo e os outros seguem', async ({
    page,
  }) => {
    const backend = await abrir(page, { falhas: ['oportunidades'] });
    const oportunidades = page.locator('[data-painel-bloco="oportunidades"]');

    await expect(oportunidades.getByRole('button', { name: 'Tentar de novo' })).toBeVisible();
    await expect(page.locator('[data-painel-bloco="agendamentos"]')).toContainText('Confirmado');
    await expect(page.locator('[data-painel-bloco="pessoa"]')).toContainText('Ana Souza');

    backend.falhas.clear();
    await oportunidades.getByRole('button', { name: 'Tentar de novo' }).click();
    await expect(oportunidades).toContainText('Proposta');
  });

  test('estados vazios ensinam o próximo passo', async ({ page }) => {
    const backend = criarBackend();

    backend.resumo = { pessoaId: PESSOA, total: 0, comOrcamentos: false, oportunidades: [] };
    backend.reservas = { fuso: 'America/Sao_Paulo', proximas: [], passadas: [] };
    backend.conversa.etiquetas = [];
    await mockApi(page, backend);
    await page.goto(`/atendimento/inbox?conversa=${CONVERSA}`);

    await expect(page.getByText('Nenhuma oportunidade aberta.')).toBeVisible();
    await expect(page.getByText('Nenhum agendamento marcado.')).toBeVisible();

    // OPERADOR põe e tira etiqueta: sem etiquetas, o painel mostra o editor com o botão "Adicionar".
    await expect(
      page
        .locator('[data-painel-bloco="etiquetas"]')
        .getByRole('button', { name: 'Adicionar etiqueta à conversa' }),
    ).toBeVisible();
  });

  test('sem pessoa ligada só há pessoa e etiquetas, e o slot das ações existe', async ({
    page,
  }) => {
    const backend = await abrir(page, { pessoa: false });

    await expect(page.getByText('Sem pessoa do CRM nesta conversa')).toBeVisible();
    await expect(page.locator('[data-painel-bloco="oportunidades"]')).toHaveCount(0);
    await expect(page.locator('[data-painel-bloco="agendamentos"]')).toHaveCount(0);
    await expect(page.locator('[data-inbox-espaco="acoes-do-painel"]')).toHaveCount(1);
    expect(backend.chamadas.some((c) => c.includes('resumo-para-conversa'))).toBe(false);
  });

  test('sem o módulo agenda ou CRM contratado, os blocos somem e nada é pedido', async ({
    page,
  }) => {
    const backend = await abrir(page, { modulos: ['atendimento'] });

    await expect(painel(page)).toBeVisible();
    await expect(page.locator('[data-painel-bloco="oportunidades"]')).toHaveCount(0);
    await expect(page.locator('[data-painel-bloco="agendamentos"]')).toHaveCount(0);
    expect(backend.chamadas.some((c) => c.startsWith('/agenda'))).toBe(false);
    expect(backend.chamadas.some((c) => c.includes('resumo-para-conversa'))).toBe(false);
  });

  test('a tecla P e o botão abrem e fecham o painel; a preferência fica salva', async ({
    page,
  }) => {
    await abrir(page);

    const botao = page.locator('[data-botao-painel]');

    await expect(botao).toHaveAttribute('aria-expanded', 'true');
    await expect(botao).toHaveAttribute('aria-controls', 'painel-da-conversa');

    await page.locator('body').press('p');
    await expect(painel(page)).toHaveCount(0);
    await expect(botao).toHaveAttribute('aria-expanded', 'false');

    await page.reload();
    await expect(painel(page)).toHaveCount(0);

    await botao.click();
    await expect(painel(page)).toBeVisible();
  });
});

test.describe('painel lateral da conversa (celular)', () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test('é gaveta: começa fechado, abre pelo botão, fecha com Esc e não cria rolagem horizontal', async ({
    page,
  }) => {
    await abrir(page);

    await expect(painel(page)).toHaveCount(0);
    await semRolagemHorizontal(page);

    const botao = page.locator('[data-botao-painel]');

    await botao.click();
    await expect(page.getByRole('dialog', { name: 'Painel da pessoa' })).toBeVisible();
    await expect(page.locator('[data-painel-bloco="oportunidades"]')).toContainText('Proposta');
    await semRolagemHorizontal(page);

    await page.keyboard.press('Escape');
    await expect(painel(page)).toHaveCount(0);
    await expect(botao).toBeFocused();
  });
});
