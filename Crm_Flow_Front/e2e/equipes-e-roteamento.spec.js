/**
 * @file E2E de equipes e roteamento (S3-C01 a S3-C03) com a API mockada: o dono liga o
 * roteamento (desligado por padrão), define o limite padrão, cria uma fila com pessoas e o limite
 * de alguém; o atendente marca "Ausente" no inbox (o controle só aparece com o roteamento ligado);
 * a transferência mostra presença e carga e avisa, sem impedir, quando o destino está no limite; e
 * o histórico mostra a atribuição automática.
 */
import { expect, test } from '@playwright/test';

const CONVERSA = '22222222-2222-4222-8222-222222222222';
const BIA = 'u-bia';
const HORA = 3_600_000;
const FILA_DE_VENDAS = {
  id: '33333333-3333-4333-8333-333333333333',
  nome: 'Vendas',
  padrao: false,
};

const usuario = (role, id = 'u1') => ({
  id,
  nome: role === 'DONO' ? 'Maria Silva' : 'Bia Souza',
  email: `${id}@example.test`,
  role,
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.ia', 'atendimento.inbox'],
});

function conversa() {
  return {
    id: CONVERSA,
    status: 'aberta',
    modoIa: 'autopilot',
    canal: { id: 'canal-1', nome: 'WhatsApp Vendas', tipo: 'whatsapp' },
    contato: { id: 'contato-1', nomePerfil: 'Ana', telefone: '+5511999990000' },
    pessoa: null,
    responsavel: { id: 'u1', nome: 'Maria Silva' },
    fila: null,
    ultimaMensagem: null,
    atividadeEm: new Date(Date.now() - HORA).toISOString(),
    criadaEm: new Date(Date.now() - HORA).toISOString(),
    janelaAbertaAte: new Date(Date.now() + HORA).toISOString(),
    transbordo: null,
    rascunhoPendenteId: null,
    etiquetas: [],
  };
}

/** API em memória, com o envelope `{ data }` do back. */
async function mockApi(page, { eu = usuario('DONO'), ativo = false } = {}) {
  const gravacoes = [];
  let sla = { prazoMinutos: null, reencaminhar: false, maxReencaminhamentos: 1 };
  const estado = {
    ativo,
    limitePadrao: null,
    disponivel: true,
    filas: [
      { id: 'f-padrao', nome: 'Atendimento', padrao: true, membros: ['u1', BIA], semDono: 2 },
    ],
    limites: { u1: null, [BIA]: null },
  };
  const atendentes = () => [
    {
      usuarioId: 'u1',
      nome: 'Maria Silva',
      papel: 'DONO',
      disponivel: true,
      disponivelAgora: true,
      presencaEm: null,
      limite: estado.limites.u1,
      limiteEfetivo: estado.limites.u1 ?? estado.limitePadrao,
      abertas: 1,
      noLimite: false,
    },
    {
      usuarioId: BIA,
      nome: 'Bia Souza',
      papel: 'OPERADOR',
      disponivel: false,
      disponivelAgora: false,
      presencaEm: null,
      limite: estado.limites[BIA],
      limiteEfetivo: estado.limites[BIA] ?? estado.limitePadrao,
      abertas: 3,
      noLimite: (estado.limites[BIA] ?? estado.limitePadrao ?? Infinity) <= 3,
    },
  ];
  const painel = () => ({
    ativo: estado.ativo,
    limitePadrao: estado.limitePadrao,
    dentroDoHorario: true,
    filas: estado.filas,
    atendentes: atendentes(),
    limites: { nomeDaFila: 60, filas: 30, membrosPorFila: 200, limiteMinimo: 1, limiteMaximo: 200 },
  });

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = request.method();
    let data = [];
    let status = 200;

    if (metodo !== 'GET') {
      gravacoes.push({ metodo, path, corpo: request.postDataJSON() });
    }

    if (path === '/auth/session') {
      data =
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'test-access-token', user: eu };
    } else if (path === '/me') {
      data = eu;
    } else if (path === '/auth/settings') {
      data = { email: eu.email, mfaEnabled: false, mfa: { enabled: false } };
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/roteamento') {
      if (metodo === 'PUT') {
        Object.assign(estado, request.postDataJSON());
      }

      data = painel();
    } else if (path === '/atendimento/sla') {
      if (metodo === 'PUT') {
        sla = request.postDataJSON();
      }

      data = { ...sla, roteamentoAtivo: estado.ativo };
    } else if (path === '/atendimento/filas' && metodo === 'POST') {
      const corpo = request.postDataJSON();

      estado.filas = [...estado.filas, { id: 'f-nova', ...corpo, padrao: false, semDono: 0 }];
      status = 201;
      data = painel();
    } else if (path.startsWith('/atendimento/atendentes/')) {
      estado.limites[path.split('/')[3]] = request.postDataJSON().limite;
      data = painel();
    } else if (path === '/atendimento/presenca') {
      if (metodo === 'PUT') {
        estado.disponivel = request.postDataJSON().disponivel;
      }

      data = {
        roteamentoAtivo: estado.ativo,
        podeMarcar: eu.role !== 'MASTER',
        disponivel: estado.disponivel,
        disponivelAgora: estado.disponivel,
        dentroDoHorario: true,
        presencaEm: null,
        abertas: 2,
        limite: 5,
      };
    } else if (path === '/atendimento/usuarios-para-transferencia') {
      data = {
        roteamentoAtivo: estado.ativo,
        itens: [
          {
            id: 'u1',
            nome: 'Maria Silva',
            papel: 'DONO',
            disponivelAgora: true,
            abertas: 1,
            limite: 3,
          },
          {
            id: BIA,
            nome: 'Bia Souza',
            papel: 'OPERADOR',
            disponivelAgora: false,
            abertas: 3,
            limite: 3,
          },
        ],
      };
    } else if (path === '/atendimento/conversas') {
      data = { itens: [conversa()], proximoCursor: null };
    } else if (path.startsWith(`/atendimento/conversas/${CONVERSA}`)) {
      const sufixo = path.slice(`/atendimento/conversas/${CONVERSA}`.length);

      if (!sufixo) {
        data = conversa();
      } else if (sufixo === '/mensagens') {
        data = {
          itens: [
            {
              id: 'm1',
              direcao: 'entrada',
              tipo: 'texto',
              tipoExterno: null,
              conteudo: 'Oi, quero falar com alguém',
              transcricao: null,
              template: null,
              midia: null,
              autor: { tipo: 'cliente', usuarioId: null, nome: 'Ana' },
              statusEntrega: null,
              envioEstado: null,
              erroCodigo: null,
              erroMotivo: null,
              respondendoA: null,
              criadaEm: new Date(Date.now() - HORA).toISOString(),
              seq: '1',
            },
          ],
          proximoCursor: null,
        };
      } else if (sufixo === '/historico') {
        data = {
          itens: [
            {
              id: 'ev1',
              tipo: 'roteamento',
              criadoEm: new Date(Date.now() - HORA / 2).toISOString(),
              nota: 'Responsável pelo cliente',
              autor: null,
              de: null,
              para: { id: 'u1', nome: 'Maria Silva' },
              transbordo: null,
            },
          ],
        };
      } else if (sufixo === '/lida') {
        data = { marcada: true };
      }
    }

    await route.fulfill({ status, json: { statusCode: status, data } });
  });

  return gravacoes;
}

test('o dono liga a distribuição, define o limite padrão, cria uma fila e o limite de alguém', async ({
  page,
}) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/equipes');

  const secao = page.locator('[data-secao-equipes]');
  const chave = secao.getByRole('switch', { name: 'Distribuir conversas automaticamente' });

  await expect(chave).not.toBeChecked();
  await expect(secao).toContainText('Desligado: as conversas chegam sem responsável');

  await chave.click();
  await expect(chave).toBeChecked();
  await expect(secao).toContainText('Ligado: conversas novas e as que o bot passa');

  await secao.getByLabel('Limite de conversas abertas por pessoa').fill('0');
  await expect(secao).toContainText('Informe um número inteiro de 1 a 200');
  await secao.getByLabel('Limite de conversas abertas por pessoa').fill('4');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect
    .poll(() => gravacoes.filter((g) => g.path === '/atendimento/roteamento').map((g) => g.corpo))
    .toEqual([
      { ativo: true, limitePadrao: null },
      { ativo: true, limitePadrao: 4 },
    ]);

  await secao.getByRole('button', { name: 'Nova fila' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Nova fila' });

  await dialogo.getByRole('button', { name: 'Salvar fila' }).click();
  await expect(dialogo).toContainText('Informe o nome da fila.');
  await dialogo.getByLabel('Nome da fila').fill('Suporte');
  await dialogo.getByRole('checkbox', { name: 'Bia Souza' }).click();
  await dialogo.getByRole('button', { name: 'Salvar fila' }).click();

  await expect(dialogo).toBeHidden();

  await expect
    .poll(() => gravacoes.find((g) => g.path === '/atendimento/filas')?.corpo)
    .toEqual({ nome: 'Suporte', membros: [BIA] });

  await expect(secao.locator('[data-fila="f-nova"]')).toContainText('Suporte');

  const bia = secao.locator(`[data-atendente="${BIA}"]`);

  await expect(bia).toContainText('Ausente');
  await bia.getByLabel('Limite próprio de Bia Souza').fill('2');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect
    .poll(() => gravacoes.find((g) => g.path.startsWith('/atendimento/atendentes/'))?.corpo)
    .toEqual({ limite: 2 });

  await expect(bia).toContainText('No limite');
});

test('o OPERADOR não abre a configuração (a rota é do dono)', async ({ page }) => {
  await mockApi(page, { eu: usuario('OPERADOR', BIA) });

  await page.goto('/atendimento/configuracoes/equipes');

  await expect(page.getByRole('heading', { name: 'Olá, Bia' })).toBeVisible();
  await expect(page.locator('[data-secao-equipes]')).toHaveCount(0);
});

test('inbox: "Disponível/Ausente" só com o roteamento ligado; transferir avisa do limite', async ({
  page,
}) => {
  await page.routeWebSocket(/\/socket\.io\//, () => {});

  // Desligado: nada muda no inbox.
  await mockApi(page, { ativo: false });
  await page.goto('/atendimento/inbox');
  await expect(page.getByRole('heading', { level: 1, name: 'Conversas' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Disponível para novas conversas' })).toHaveCount(0);

  await page.unrouteAll({ behavior: 'ignoreErrors' });

  const gravacoes = await mockApi(page, { ativo: true });

  await page.goto(`/atendimento/inbox?conversa=${CONVERSA}`);

  const presenca = page.getByRole('group', { name: 'Disponível para novas conversas' });

  await expect(presenca).toContainText('Disponível');
  await expect(presenca).toContainText('2 de 5 conversas');
  await presenca.getByRole('switch').click();
  await expect(presenca).toContainText('Ausente');

  await expect
    .poll(() => gravacoes.find((g) => g.path === '/atendimento/presenca')?.corpo)
    .toEqual({ disponivel: false });

  await expect(page.locator('[data-evento="roteamento"]')).toContainText(
    'Atribuída automaticamente a Maria Silva: Responsável pelo cliente',
  );

  await page.getByRole('button', { name: 'Transferir' }).click();

  const dialogo = page.getByRole('dialog');
  const seletor = dialogo.getByRole('combobox');

  await expect(seletor.locator('option', { hasText: 'Bia Souza · ausente · 3 de 3' })).toHaveCount(
    1,
  );

  await seletor.selectOption(BIA);

  await expect(dialogo.locator('[data-aviso-limite]')).toContainText(
    'Bia Souza já está com 3 de 3 conversas',
  );

  await expect(dialogo.getByRole('button', { name: 'Transferir conversa' })).toBeEnabled();
});

test('canais: o DONO liga o número a uma fila e vê o estado do bot (S3-C06)', async ({ page }) => {
  const eu = {
    ...usuario('DONO'),
    featuresAtivas: ['atendimento.ia', 'atendimento.inbox', 'atendimento.canal_whatsapp'],
  };
  const vinculos = [];
  let canal = {
    id: 'canal-1',
    tipo: 'whatsapp',
    nome: 'WhatsApp Vendas',
    numeroExibicao: '+55 11 4000-0000',
    phoneNumberId: '123456',
    wabaId: null,
    filaId: null,
    estado: 'inativo',
    tokenConfigurado: false,
  };

  await mockApi(page, { eu });

  // Registradas depois: valem antes da rota geral.
  await page.route('**/api/atendimento/canais**', async (route) => {
    const request = route.request();
    let data = [canal];

    if (request.method() === 'PUT') {
      vinculos.push({ path: new URL(request.url()).pathname, corpo: request.postDataJSON() });
      canal = { ...canal, ...request.postDataJSON() };
      data = canal;
    }

    await route.fulfill({ json: { statusCode: 200, data } });
  });

  await page.route('**/api/atendimento/filas', (route) =>
    route.fulfill({ json: { statusCode: 200, data: { itens: [FILA_DE_VENDAS] } } }),
  );

  await page.route('**/api/atendimento/configuracao/bot', (route) =>
    route.fulfill({
      json: {
        statusCode: 200,
        data: { ligado: true, canais: [{ id: 'canal-1', nome: canal.nome, ligado: false }] },
      },
    }),
  );

  await page.goto('/atendimento/canais');

  await expect(page.locator('[data-bot-do-canal="canal-1"]')).toContainText(
    'Desligado neste número',
  );

  const seletor = page.getByRole('combobox', { name: 'Fila do número WhatsApp Vendas' });

  await seletor.selectOption(FILA_DE_VENDAS.id);
  await expect(seletor).toHaveValue(FILA_DE_VENDAS.id);

  await expect
    .poll(() => vinculos)
    .toEqual([
      { path: '/api/atendimento/canais/canal-1/fila', corpo: { filaId: FILA_DE_VENDAS.id } },
    ]);
});

test('inbox: filtro por fila e aviso de limite ao atribuir a mim (S3-C06)', async ({ page }) => {
  await page.routeWebSocket(/\/socket\.io\//, () => {});

  const consultas = [];

  await mockApi(page, { ativo: true });

  await page.route('**/api/atendimento/filas', (route) =>
    route.fulfill({
      json: {
        statusCode: 200,
        data: { itens: [FILA_DE_VENDAS, { ...FILA_DE_VENDAS, id: 'f-suporte', nome: 'Suporte' }] },
      },
    }),
  );

  await page.route(/\/api\/atendimento\/conversas\?/, async (route) => {
    consultas.push(new URL(route.request().url()).searchParams.get('fila'));
    await route.fallback();
  });

  await page.route(`**/api/atendimento/conversas/${CONVERSA}`, (route) =>
    route.fulfill({ json: { statusCode: 200, data: { ...conversa(), responsavel: null } } }),
  );

  await page.route(`**/api/atendimento/conversas/${CONVERSA}/atribuir`, (route) =>
    route.fulfill({
      json: {
        statusCode: 200,
        data: { alterou: true, aviso: { codigo: 'acima_do_limite', abertas: 6, limite: 5 } },
      },
    }),
  );

  await page.goto(`/atendimento/inbox?conversa=${CONVERSA}`);

  await page.getByRole('button', { name: /^Filtros/ }).click();

  const filtro = page.locator('[data-filtro-fila]').getByRole('combobox');

  await filtro.selectOption(FILA_DE_VENDAS.id);
  await expect(page).toHaveURL(new RegExp(`fila=${FILA_DE_VENDAS.id}`));
  await expect.poll(() => consultas.at(-1)).toBe(FILA_DE_VENDAS.id);

  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Atribuir a mim' }).click();

  await expect(
    page.getByText('Você ficou com 6 conversas abertas, acima do seu limite de 5.'),
  ).toBeVisible();
});

test('prazo de resposta: o dono define o prazo e o reencaminhamento; o inbox mostra o selo (S3-C04)', async ({
  page,
}) => {
  await page.routeWebSocket(/\/socket\.io\//, () => {});

  const gravacoes = await mockApi(page, { ativo: true });

  await page.goto('/atendimento/configuracoes/equipes');

  const secao = page.locator('[data-secao-equipes]');

  await secao.getByLabel('Prazo em minutos de atendimento').fill('30');

  await secao
    .getByRole('switch', { name: 'Reencaminhar quando ninguém responder no prazo' })
    .click();

  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect
    .poll(() => gravacoes.find((g) => g.path === '/atendimento/sla')?.corpo)
    .toEqual({ prazoMinutos: 30, reencaminhar: true, maxReencaminhamentos: 1 });

  const vencida = {
    ...conversa(),
    sla: {
      desde: new Date(Date.now() - HORA).toISOString(),
      pertoEm: new Date(Date.now() - HORA / 2).toISOString(),
      prazoEm: new Date(Date.now() - HORA / 4).toISOString(),
    },
  };

  await page.route(/\/api\/atendimento\/conversas(\?.*)?$/, (route) =>
    route.fulfill({
      json: { statusCode: 200, data: { itens: [vencida], proximoCursor: null } },
    }),
  );

  await page.goto('/atendimento/inbox');

  await expect(page.locator('[data-sla="estourado"]')).toContainText('Prazo estourado');
});
