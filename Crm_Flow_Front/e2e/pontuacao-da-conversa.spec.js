/**
 * @file E2E da Pontuação da conversa (S2-E06) com a API mockada: o selo com a explicação "Por que
 * esta nota?" no painel da conversa, a coluna e o filtro por faixa na lista de Negócios, e a seção
 * "O que mais conta" (editar um peso, ver a prévia, salvar com confirmação, 409 e erro por campo).
 * O OPERADOR não alcança a tela de Configurações do atendimento (portão de papel do menu).
 */
import { expect, test } from '@playwright/test';

import { etapa, resposta, respostaDoQuadro, semAutomacao } from './helpers/funil';

const CONVERSA = '11111111-1111-4111-8111-111111111111';
const PESSOA = '33333333-3333-4333-8333-333333333331';
const BASE_CONFIG = '/atendimento/configuracoes/pontuacao';

const usuario = (role) => ({
  id: 'u1',
  nome: 'Olívia',
  email: 'olivia@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['atendimento', 'crm', 'kanban'],
  featuresAtivas: ['atendimento.inbox', 'atendimento.ia', 'crm.layout'],
});

const FAIXAS = [
  { chave: 'frio', rotulo: 'Frio', minimo: 0, cor: 'azul' },
  { chave: 'morno', rotulo: 'Morno', minimo: 40, cor: 'amarelo' },
  { chave: 'quente', rotulo: 'Quente', minimo: 70, cor: 'vermelho' },
];

const INTENCOES = Object.fromEntries(
  [
    'compra',
    'orcamento',
    'agendamento',
    'duvida',
    'saudacao',
    'suporte',
    'reclamacao',
    'cancelamento',
    'falar_com_pessoa',
    'agradecimento',
    'outro',
  ].map((chave) => [chave, 5]),
);

const PESOS = {
  base: 20,
  campos: 15,
  perguntouPreco: 10,
  pediuOrcamento: 25,
  pediuAgendamento: 25,
  respondeuRapido: 5,
  objecao: -10,
  origemAnuncio: 5,
  trocasPorMensagem: 2,
  trocasMaximo: 20,
  intencoes: INTENCOES,
  semResposta: [
    { aPartirDeDias: 0, pontos: 0 },
    { aPartirDeDias: 7, pontos: -10 },
  ],
};

const SINAIS = [
  ['base', 'Ponto de partida', 'Toda conversa começa aqui.'],
  ['campos', 'Preencheu dados', 'A pessoa respondeu o que o bot perguntou.'],
  ['perguntouPreco', 'Perguntou o preço', 'Quem pergunta o preço costuma estar perto de decidir.'],
  ['pediuOrcamento', 'Pediu orçamento', 'Pediu uma proposta ou um orçamento.'],
  ['pediuAgendamento', 'Pediu agendamento', 'Quis marcar um horário.'],
  ['respondeuRapido', 'Respondeu rápido', 'Respondeu em poucos minutos.'],
  ['objecao', 'Falou de preço alto ou dúvida na compra', 'Hesitou na hora de fechar.'],
  ['origemAnuncio', 'Veio de anúncio', 'Chegou por um anúncio.'],
  ['trocasPorMensagem', 'Mensagens do cliente', 'Cada mensagem vale alguns pontos.'],
  ['trocasMaximo', 'Limite das mensagens', 'O máximo que as mensagens somam.'],
  ['intencao', 'Intenção entendida pela IA', 'O que a pessoa quer.'],
  ['semResposta', 'Tempo sem resposta', 'Quanto tempo a pessoa ficou sem responder.'],
].map(([chave, rotulo, descricao]) => ({ chave, rotulo, descricao }));

const configuracao = (extra = {}) => ({
  ativo: true,
  pesos: PESOS,
  faixas: FAIXAS,
  fonte: 'tenant',
  versao: 3,
  sinais: SINAIS,
  padrao: { ativo: true, pesos: { ...PESOS, pediuOrcamento: 30 }, faixas: FAIXAS },
  ...extra,
});

const pontuacaoDaPessoa = {
  leadId: PESSOA,
  score: 82,
  faixa: { chave: 'quente', rotulo: 'Quente', cor: 'vermelho' },
  explicacao: [
    { sinal: 'pediuOrcamento', rotulo: 'Pediu orçamento', pontos: 25 },
    { sinal: 'perguntouPreco', rotulo: 'Perguntou o preço', pontos: 10 },
    { sinal: 'objecao', rotulo: 'Falou de preço alto ou dúvida na compra', pontos: -20 },
  ],
  tendencia: 'subiu',
  historico: [
    { score: 60, em: '2026-12-01T12:00:00.000Z' },
    { score: 82, em: '2026-12-02T12:00:00.000Z' },
  ],
  calculadoEm: '2026-12-02T12:00:00.000Z',
};

/** Resposta de erro no envelope do back. */
const erro = (status, code, message, fields) => ({
  status,
  json: { statusCode: status, data: null, error: { code, message, ...(fields && { fields }) } },
});

/* ---------------------------------------------------------------- painel da conversa */

async function mockPainel(page, { pessoa = true, pontuacao = pontuacaoDaPessoa } = {}) {
  const user = usuario('OPERADOR');
  const conversa = {
    id: CONVERSA,
    status: 'aberta',
    modoIa: 'shadow',
    canal: { id: 'canal-1', nome: 'WhatsApp', tipo: 'whatsapp' },
    contato: { id: 'c1', nomePerfil: 'Ana Souza', telefone: '11999990000' },
    pessoa: pessoa ? { id: PESSOA, nome: 'Ana Souza', situacao: 'ativa' } : null,
    responsavel: null,
    ultimaMensagem: null,
    atividadeEm: new Date().toISOString(),
    criadaEm: new Date().toISOString(),
    janelaAbertaAte: new Date(Date.now() + 20 * 3_600_000).toISOString(),
    transbordo: null,
    rascunhoPendenteId: null,
    etiquetas: [],
  };
  const chamadas = [];

  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api/, '');
    let data = [];

    chamadas.push(path);

    if (path === '/auth/session') {
      data =
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/etiquetas') {
      data = { itens: [], limite: 50 };
    } else if (path === '/atendimento/conversas') {
      data = { itens: [conversa], proximoCursor: null };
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
      data = conversa;
    } else if (path === `/atendimento/conversas/${CONVERSA}/mensagens`) {
      data = { itens: [], proximoCursor: null };
    } else if (path === `/atendimento/conversas/${CONVERSA}/rascunho`) {
      data = { rascunho: null };
    } else if (path === `/atendimento/conversas/${CONVERSA}/historico`) {
      data = { itens: [] };
    } else if (path === `/crm/leads/${PESSOA}/resumo-para-conversa`) {
      data = { pessoaId: PESSOA, total: 0, comOrcamentos: false, oportunidades: [] };
    } else if (path === `/crm/leads/${PESSOA}/pontuacao-da-conversa`) {
      data = pontuacao;
    }

    await route.fulfill({ status: 200, json: { statusCode: 200, data } });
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

  return { chamadas };
}

test.describe('pontuação no painel da conversa', () => {
  test('mostra a faixa com o número e explica "Por que esta nota?" com os pontos com sinal', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await mockPainel(page);
    await page.goto(`/atendimento/inbox?conversa=${CONVERSA}`);

    const bloco = page.locator('[data-painel-bloco="pontuacao"]');
    const selo = bloco.locator('[data-selo-pontuacao]');

    await expect(bloco.getByRole('heading', { name: 'Pontuação da conversa' })).toBeVisible();
    await expect(selo).toContainText('Quente · 82');
    await expect(selo).toContainText('Subiu desde a última conversa');

    await selo.click();

    const explicacao = page.locator('[data-pontuacao-explicacao]');

    await expect(explicacao.getByText('Por que esta nota?')).toBeVisible();
    await expect(explicacao.getByRole('listitem').nth(0)).toContainText('Pediu orçamento');
    await expect(explicacao.getByRole('listitem').nth(0)).toContainText('+25');
    await expect(explicacao.getByRole('listitem').nth(2)).toContainText('−20');
    await expect(explicacao).toContainText('nunca é enviada ao cliente');
  });

  test('o balão abre e fecha só com o teclado', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await mockPainel(page);
    await page.goto(`/atendimento/inbox?conversa=${CONVERSA}`);

    const selo = page.locator('[data-selo-pontuacao]');

    await selo.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-pontuacao-explicacao]')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.locator('[data-pontuacao-explicacao]')).toHaveCount(0);
  });

  test('sem pontuação ainda, o bloco ensina o que falta', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await mockPainel(page, { pontuacao: null });
    await page.goto(`/atendimento/inbox?conversa=${CONVERSA}`);

    const bloco = page.locator('[data-painel-bloco="pontuacao"]');

    await expect(bloco).toContainText('Ainda sem pontuação.');
    await expect(bloco).toContainText('depois que a pessoa conversar');
  });

  test('sem pessoa vinculada, o bloco não existe e nada é pedido', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });

    const { chamadas } = await mockPainel(page, { pessoa: false });

    await page.goto(`/atendimento/inbox?conversa=${CONVERSA}`);

    await expect(page.locator('[data-painel-da-conversa]')).toBeVisible();
    await expect(page.locator('[data-painel-bloco="pontuacao"]')).toHaveCount(0);
    expect(chamadas.some((caminho) => caminho.includes('pontuacao-da-conversa'))).toBe(false);
  });
});

/* ---------------------------------------------------------------- lista de Negócios */

const funil = {
  id: 'p1',
  nome: 'Vendas',
  tipo: 'sales',
  position: 0,
  padrao: true,
  ativo: true,
  visivelOperador: true,
  oportunidades: 0,
  automacao: semAutomacao,
  status: [etapa('a1', 'novo', 'Novo', 'aberto'), etapa('a2', 'ganho', 'Ganho', 'ganho')],
};

const negocio = (id, pessoa, pontuacao) => ({
  id,
  leadId: `lead-${id}`,
  pipelineId: 'p1',
  origemId: null,
  titulo: null,
  status: 'novo',
  categoria: 'aberto',
  valor: 1000,
  probabilidadeEfetiva: 40,
  responsavelId: 'u1',
  arquivadaEm: null,
  criadaEm: '2026-12-01T12:00:00.000Z',
  atualizadaEm: '2026-12-02T12:00:00.000Z',
  pessoaNome: pessoa,
  funilNome: 'Vendas',
  etapaNome: 'Novo',
  ultimaInteracaoEm: '2026-12-03T12:00:00.000Z',
  excluidaEm: null,
  pontuacao,
});

const QUENTE = { chave: 'quente', rotulo: 'Quente', cor: 'vermelho' };
const FRIO = { chave: 'frio', rotulo: 'Frio', cor: 'azul' };

const NEGOCIOS = [
  negocio('o1', 'Ana Souza', { score: 82, faixa: QUENTE }),
  negocio('o2', 'Bruno Lima', { score: 18, faixa: FRIO }),
  negocio('o3', 'Carla Dias', null),
];

/** O back falso: filtra por `faixaPontuacao` e ordena por `pontuacao` (sem nota vai ao fim). */
function listaPorPontuacao(consulta) {
  let itens = [...NEGOCIOS];

  if (consulta.get('faixaPontuacao')) {
    itens = itens.filter((item) => item.pontuacao?.faixa.chave === consulta.get('faixaPontuacao'));
  }

  if (consulta.get('ordem') === 'pontuacao') {
    const sentido = consulta.get('direcao') === 'asc' ? 1 : -1;

    itens.sort((a, b) => {
      if (!a.pontuacao || !b.pontuacao) {
        return a.pontuacao ? -1 : b.pontuacao ? 1 : 0;
      }

      return (a.pontuacao.score - b.pontuacao.score) * sentido;
    });
  }

  return { itens, total: itens.length, pagina: 1, tamanho: 25 };
}

async function mockLista(page, { configuracao: config = 'ok', features } = {}) {
  const user = { ...usuario('DONO'), ...(features && { featuresAtivas: features }) };
  const pedidos = [];

  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api/, '');

    if (path === '/auth/session') {
      return route.fulfill(resposta({ accessToken: 'test-access-token', user }));
    }

    if (path === '/auth/preferencias') {
      return route.fulfill(resposta({ menu: { recolhido: false, gruposAbertos: [] } }));
    }

    if (path === '/me') {
      return route.fulfill(resposta(user));
    }

    if (path === '/crm/configuracoes/pipelines') {
      return route.fulfill(resposta([funil]));
    }

    if (path === '/crm/leads/fields') {
      return route.fulfill(resposta([]));
    }

    if (path === '/crm/usuarios') {
      return route.fulfill(resposta([{ id: 'u1', nome: 'Dora Dona' }]));
    }

    if (path === BASE_CONFIG) {
      return config === 'ok'
        ? route.fulfill(resposta(configuracao()))
        : route.fulfill(
            erro(403, 'FEATURE_NOT_ENABLED', 'Esta funcionalidade ainda não está disponível.'),
          );
    }

    if (path === '/crm/oportunidades') {
      pedidos.push(url.searchParams);

      return route.fulfill(resposta(listaPorPontuacao(url.searchParams)));
    }

    return route.fulfill(resposta(respostaDoQuadro(path, funil.status)));
  });

  return { pedidos };
}

test.describe('pontuação na lista de Negócios', () => {
  test('a coluna Pontuação mostra faixa e número, e "Sem pontuação" para quem não tem', async ({
    page,
  }) => {
    await mockLista(page);
    await page.goto('/crm/negocios?visao=lista');

    await expect(page.getByRole('columnheader', { name: /Pontuação/ })).toBeVisible();

    const linhaAna = page.getByRole('row', { name: /Ana Souza/ });
    const linhaCarla = page.getByRole('row', { name: /Carla Dias/ });

    await expect(linhaAna.locator('[data-selo-pontuacao]')).toContainText('Quente · 82');
    await expect(linhaCarla).toContainText('Sem pontuação');
  });

  test('o filtro por faixa pede ao back e fica na URL; limpar volta tudo', async ({ page }) => {
    const { pedidos } = await mockLista(page);

    await page.goto('/crm/negocios?visao=lista');
    await expect(page.getByRole('link', { name: 'Abrir Ana Souza' })).toBeVisible();

    await page.getByRole('combobox', { name: 'Filtrar por pontuação' }).click();
    await page.getByRole('option', { name: 'Quente' }).click();

    await expect(page).toHaveURL(/faixa=quente/);
    await expect(page.getByRole('link', { name: 'Abrir Ana Souza' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Abrir Bruno Lima' })).toHaveCount(0);
    expect(pedidos.at(-1).get('faixaPontuacao')).toBe('quente');

    await page.getByRole('combobox', { name: 'Filtrar por pontuação' }).click();
    await page.getByRole('option', { name: 'Todas as pontuações' }).click();
    await expect(page.getByRole('link', { name: 'Abrir Bruno Lima' })).toBeVisible();
    await expect(page).not.toHaveURL(/faixa=/);
  });

  test('ordenar pela coluna manda ordem=pontuacao e deixa quem não tem nota por último', async ({
    page,
  }) => {
    const { pedidos } = await mockLista(page);

    await page.goto('/crm/negocios?visao=lista');
    await expect(page.getByRole('link', { name: 'Abrir Ana Souza' })).toBeVisible();
    await page.getByRole('button', { name: /^Pontuação/ }).click();

    await expect(page).toHaveURL(/ordem=pontuacao/);
    await expect.poll(() => pedidos.at(-1).get('ordem')).toBe('pontuacao');
    expect(pedidos.at(-1).get('direcao')).toBe('desc');

    const nomes = await page
      .getByRole('row')
      .filter({ has: page.getByRole('link') })
      .allInnerTexts();

    expect(nomes[0]).toContain('Ana Souza');
    expect(nomes.at(-1)).toContain('Carla Dias');
  });

  test('quem não lê a configuração (403) fica sem o filtro, e a coluna continua', async ({
    page,
  }) => {
    await mockLista(page, { configuracao: 'negada' });
    await page.goto('/crm/negocios?visao=lista');

    await expect(page.getByRole('link', { name: 'Abrir Ana Souza' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Filtrar por pontuação' })).toHaveCount(0);
    await expect(page.getByRole('columnheader', { name: /Pontuação/ })).toBeVisible();
  });
});

/* ---------------------------------------------------------------- O que mais conta */

/** Back falso da configuração: guarda a versão, as gravações e as prévias. */
async function mockConfig(page, { role = 'DONO', conflito = false, erroDeCampo = false } = {}) {
  // Sem a flag do inbox: o aviso de conversas novas não entra nesta tela.
  const user = { ...usuario(role), featuresAtivas: ['atendimento.ia'] };
  const estado = {
    config: configuracao(),
    puts: [],
    previas: [],
    conflitoPendente: conflito,
    erroPendente: erroDeCampo,
  };

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = request.method();

    if (path === '/auth/session') {
      return route.fulfill(resposta({ accessToken: 'test-access-token', user }));
    }

    if (path === '/me') {
      return route.fulfill(resposta(user));
    }

    if (path.startsWith('/notificacoes')) {
      return route.fulfill(resposta({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 }));
    }

    if (path === BASE_CONFIG && metodo === 'GET') {
      return route.fulfill(resposta(estado.config));
    }

    if (path === `${BASE_CONFIG}/previa`) {
      const corpo = request.postDataJSON();

      estado.previas.push(corpo);

      return route.fulfill(
        resposta({
          total: 40,
          mudaram: 9,
          media: { atual: 52.4, previa: 58 },
          porFaixa: [
            { chave: 'frio', rotulo: 'Frio', cor: 'azul', atual: 10, previa: 5 },
            { chave: 'morno', rotulo: 'Morno', cor: 'amarelo', atual: 18, previa: 17 },
            { chave: 'quente', rotulo: 'Quente', cor: 'vermelho', atual: 12, previa: 18 },
          ],
        }),
      );
    }

    if (path === BASE_CONFIG && metodo === 'PUT') {
      const corpo = request.postDataJSON();

      estado.puts.push(corpo);

      if (estado.conflitoPendente) {
        estado.conflitoPendente = false;
        // Outra pessoa salvou antes: a versão e o peso mudaram no servidor.
        estado.config = configuracao({ versao: 4, pesos: { ...PESOS, pediuOrcamento: 35 } });

        return route.fulfill(
          erro(409, 'CONFLICT', 'Outra pessoa salvou esta regra antes de você.'),
        );
      }

      if (estado.erroPendente) {
        estado.erroPendente = false;

        return route.fulfill(
          erro(400, 'VALIDATION_ERROR', 'Revise os dados enviados.', {
            'pesos.pediuOrcamento': ['Esse peso é alto demais para a regra.'],
          }),
        );
      }

      estado.config = configuracao({ ...corpo, versao: estado.config.versao + 1 });

      return route.fulfill(resposta(estado.config));
    }

    return route.fulfill(resposta([]));
  });

  return estado;
}

const campoPeso = (page, rotulo) => page.getByLabel(rotulo, { exact: true });

/** Os pesos ficam recolhidos em "Ajuste avançado". */
async function abrirAvancado(page) {
  await page.goto('/atendimento/configuracoes/pontuacao');
  await page.getByText('Ajuste avançado').click();
}

test.describe('aba "Pontuação da conversa"', () => {
  test('o dono vê os sinais em linguagem comum, a prévia e o aviso de privacidade', async ({
    page,
  }) => {
    const estado = await mockConfig(page);

    await page.goto('/atendimento/configuracoes/pontuacao');

    await expect(campoPeso(page, 'Pediu orçamento')).toBeHidden();
    await page.getByText('Ajuste avançado').click();
    await expect(page.getByRole('switch', { name: 'Ligar pontuação' })).toBeChecked();
    await expect(campoPeso(page, 'Pediu orçamento')).toHaveValue('25');
    await expect(page.getByRole('heading', { name: 'Tempo sem resposta' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Privacidade' })).toBeVisible();
    await expect(page.getByText('nunca é enviada ao cliente').first()).toBeVisible();
    await expect(page.getByText('Mude um peso ou uma faixa para ver o efeito aqui.')).toBeVisible();
    expect(estado.previas).toEqual([]);
  });

  test('editar um peso mostra a prévia, e salvar pede a confirmação de recalcular', async ({
    page,
  }) => {
    const estado = await mockConfig(page);

    await abrirAvancado(page);
    await campoPeso(page, 'Pediu orçamento').fill('30');

    await expect(
      page.getByText('Hoje 12 pessoas estão em Quente; com esta mudança, 18.'),
    ).toBeVisible();

    await expect(page.getByText('9 pessoas mudariam de nota.')).toBeVisible();
    expect(estado.previas).toHaveLength(1);
    expect(estado.previas[0].pesos.pediuOrcamento).toBe(30);

    await page.getByRole('button', { name: 'Salvar', exact: true }).click();

    const dialogo = page.getByRole('alertdialog');

    await expect(dialogo).toContainText('recalculadas');
    expect(estado.puts).toEqual([]);

    await dialogo.getByRole('button', { name: 'Salvar e recalcular' }).click();

    await expect(page.getByText('As notas das pessoas estão sendo recalculadas.')).toBeVisible();
    expect(estado.puts).toHaveLength(1);
    expect(estado.puts[0].pesos.pediuOrcamento).toBe(30);
    expect(estado.puts[0].versaoAtual).toBe(3);
    await expect(campoPeso(page, 'Pediu orçamento')).toHaveValue('30');
  });

  test('um valor fora de −50 a 50 mostra o erro no campo e não abre a confirmação', async ({
    page,
  }) => {
    const estado = await mockConfig(page);

    await abrirAvancado(page);
    await campoPeso(page, 'Pediu orçamento').fill('80');
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();

    await expect(page.getByText('Use um valor de −50 a 50.').first()).toBeVisible();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(campoPeso(page, 'Pediu orçamento')).toBeFocused();
    expect(estado.puts).toEqual([]);
  });

  test('409: avisa que outra pessoa salvou e carrega a versão atual', async ({ page }) => {
    await mockConfig(page, { conflito: true });

    await abrirAvancado(page);
    await campoPeso(page, 'Pediu orçamento').fill('30');
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await page.getByRole('button', { name: 'Salvar e recalcular' }).click();

    await expect(page.getByText('Outra pessoa salvou antes de você')).toBeVisible();

    await page.getByRole('button', { name: 'Carregar a versão atual' }).click();

    await expect(page.getByText('Outra pessoa salvou antes de você')).toHaveCount(0);
    await expect(campoPeso(page, 'Pediu orçamento')).toHaveValue('35');
  });

  test('400 do back aparece no campo certo', async ({ page }) => {
    await mockConfig(page, { erroDeCampo: true });

    await abrirAvancado(page);
    await campoPeso(page, 'Pediu orçamento').fill('30');
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await page.getByRole('button', { name: 'Salvar e recalcular' }).click();

    await expect(page.getByText('Esse peso é alto demais para a regra.')).toBeVisible();
    await expect(campoPeso(page, 'Pediu orçamento')).toHaveAttribute('aria-invalid', 'true');
  });

  test('Restaurar padrão volta os pesos do padrão e exige salvar', async ({ page }) => {
    const estado = await mockConfig(page);

    await abrirAvancado(page);
    await page.getByRole('button', { name: 'Restaurar padrão' }).click();

    await expect(campoPeso(page, 'Pediu orçamento')).toHaveValue('30');
    await expect(page.getByText('Alterações não salvas')).toBeVisible();
    expect(estado.puts).toEqual([]);
  });

  test('as faixas se editam e o celular não rola para o lado', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await mockConfig(page);
    await page.goto('/atendimento/configuracoes/pontuacao');

    await expect(page.getByRole('heading', { name: 'Faixas' })).toBeVisible();
    await page.getByRole('button', { name: 'Adicionar faixa' }).click();
    await expect(page.locator('[data-faixa]')).toHaveCount(4);
    await page.getByRole('button', { name: /^Remover a faixa Nova faixa/ }).click();
    await expect(page.locator('[data-faixa]')).toHaveCount(3);

    const largo = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );

    expect(largo).toBe(false);
  });

  test('o operador não alcança as Configurações do atendimento (só o dono edita)', async ({
    page,
  }) => {
    await mockConfig(page, { role: 'OPERADOR' });
    await page.goto('/atendimento/configuracoes/pontuacao');

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('switch', { name: 'Ligar pontuação' })).toHaveCount(0);
  });
});
