/**
 * @file E2E da Sprint 2 (S2-C04, S2-C05, S2-E04) com a API mockada: validade, arquivamento e
 * categoria dos documentos da base; "Ver fonte" numa resposta do bot, com o diálogo que se fecha
 * com Esc; e o atalho "Ver histórico completo" no painel da conversa.
 */
import { expect, test } from '@playwright/test';

const CONVERSA = '11111111-1111-4111-8111-111111111111';
const PESSOA = '33333333-3333-4333-8333-333333333331';
const MENSAGEM_DO_BOT = 'm-bot-1';

const dono = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento', 'crm'],
  featuresAtivas: ['atendimento.ia', 'atendimento.inbox'],
};

const operador = { ...dono, id: 'u2', nome: 'Olívia', role: 'OPERADOR' };

const limites = {
  FAQ_ITENS: 100,
  FAQ_PERGUNTA: 300,
  FAQ_RESPOSTA: 1500,
  DADOS_FIXOS_ITENS: 30,
  DADOS_FIXOS_ROTULO: 60,
  DADOS_FIXOS_VALOR: 500,
};

const documentos = [
  {
    id: 'doc-vencido',
    nome: 'Promoção de verão',
    tipo: 'pdf',
    estado: 'pronto',
    motivoErro: null,
    versao: 1,
    totalTrechos: 4,
    origem: 'arquivo',
    url: null,
    urlCanonica: null,
    importadoEm: '2026-01-05T12:00:00.000Z',
    validoAte: '2026-02-01',
    arquivadoEm: null,
    categoria: 'geral',
    situacao: 'vencido',
  },
  {
    id: 'doc-vigente',
    nome: 'Política de cancelamento',
    tipo: 'txt',
    estado: 'pronto',
    motivoErro: null,
    versao: 1,
    totalTrechos: 2,
    origem: 'arquivo',
    url: null,
    urlCanonica: null,
    importadoEm: '2026-01-05T12:00:00.000Z',
    validoAte: null,
    arquivadoEm: null,
    categoria: 'politica',
    situacao: 'vigente',
  },
];

const fonteDaResposta = {
  mensagemId: MENSAGEM_DO_BOT,
  rodadaId: 'rod-1',
  criadaEm: '2026-12-10T17:00:00.000Z',
  documentos: [
    {
      documentoId: 'doc-vigente',
      titulo: 'Tabela de prazos',
      disponivel: true,
      paginas: [2],
      pontuacao: 0.91,
      trecho: { trechoId: 'tr-1', pagina: 2, texto: 'Entregamos em cinco dias úteis.' },
    },
  ],
  rotina: null,
  selecaoDeRotina: null,
  regrasDoDono: { instrucoes: false },
  faq: [],
  dadosFixos: [],
  catalogo: [],
};

/** API em memória com o contrato do back para as três telas. */
async function mockApi(
  page,
  { usuario = dono, janelaAbertaAte = '2026-12-11T17:00:00.000Z' } = {},
) {
  const lista = documentos.map((item) => ({ ...item }));
  const chamadas = [];

  const mensagemDoBot = {
    id: MENSAGEM_DO_BOT,
    direcao: 'saida',
    tipo: 'texto',
    conteudo: 'Entregamos em cinco dias úteis.',
    criadaEm: '2026-12-10T17:00:00.000Z',
    autor: { tipo: 'bot', nome: 'Assistente' },
    erroMotivo: null,
  };

  const conversa = {
    id: CONVERSA,
    status: 'aberta',
    modoIa: 'shadow',
    canal: { id: 'canal-1', nome: 'WhatsApp', tipo: 'whatsapp' },
    contato: { id: 'c1', nomePerfil: 'Ana Souza', telefone: '11999990000' },
    pessoa: { id: PESSOA, nome: 'Ana Souza', situacao: 'ativa' },
    responsavel: null,
    ultimaMensagem: null,
    atividadeEm: '2026-12-10T17:00:00.000Z',
    criadaEm: '2026-12-10T16:00:00.000Z',
    janelaAbertaAte,
    transbordo: null,
    rascunhoPendenteId: null,
    etiquetas: [],
  };

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const metodo = request.method();
    const status = 200;
    let body = { data: null };

    if (path === '/auth/session') {
      body = { data: { accessToken: 'test-access-token', user: usuario } };
    } else if (path === '/me') {
      body = { data: usuario };
    } else if (path === '/notificacoes') {
      body = { data: { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 } };
    } else if (path === '/notificacoes/nao-lidas') {
      body = { data: { total: 0 } };
    } else if (path === '/atendimento/conhecimento') {
      body = { data: { faq: [], dadosFixos: [], limites } };
    } else if (path === '/atendimento/conhecimento/documentos' && metodo === 'GET') {
      body = { data: { itens: lista, limites: { paginasImportadas: 50, importacoesPorHora: 10 } } };
    } else if (path.startsWith('/atendimento/conhecimento/documentos/') && metodo === 'PUT') {
      const id = path.split('/').at(-1);
      const corpo = request.postDataJSON();
      const atual = lista.find((item) => item.id === id);

      chamadas.push(['configurar', id, corpo]);

      Object.assign(atual, {
        validoAte: corpo.validoAte,
        arquivadoEm: corpo.arquivado ? '2026-12-10T17:00:00.000Z' : null,
        categoria: corpo.categoria,
        situacao: corpo.arquivado ? 'arquivado' : 'vigente',
      });

      body = { data: atual };
    } else if (path === '/atendimento/etiquetas') {
      body = { data: { itens: [], limite: 50 } };
    } else if (path === '/atendimento/conversas') {
      body = { data: { itens: [conversa], proximoCursor: null } };
    } else if (path === '/atendimento/conversas/contagens') {
      body = {
        data: {
          minhas: 0,
          semDono: 1,
          comBot: 1,
          aguardandoHumano: 0,
          aguardandoAprovacao: 0,
          encerradas: 0,
        },
      };
    } else if (path === `/atendimento/conversas/${CONVERSA}`) {
      body = { data: conversa };
    } else if (path === `/atendimento/conversas/${CONVERSA}/mensagens` && metodo === 'POST') {
      chamadas.push(['envio']);
    } else if (path === `/atendimento/conversas/${CONVERSA}/mensagens`) {
      body = { data: { itens: [mensagemDoBot], proximoCursor: null } };
    } else if (path === `/atendimento/conversas/${CONVERSA}/rascunho`) {
      body = { data: { rascunho: null } };
    } else if (path === `/atendimento/conversas/${CONVERSA}/historico`) {
      body = { data: { itens: [] } };
    } else if (path === `/atendimento/conversas/${CONVERSA}/lida`) {
      body = { data: { marcada: true } };
    } else if (path === `/atendimento/conversas/${CONVERSA}/mensagens/${MENSAGEM_DO_BOT}/fonte`) {
      chamadas.push(['fonte', MENSAGEM_DO_BOT]);
      body = { data: fonteDaResposta };
    } else if (path === `/atendimento/conversas/${CONVERSA}/copiloto/consulta`) {
      chamadas.push(['consulta', request.postDataJSON()]);

      body = {
        data: {
          disponivel: true,
          resposta: 'A entrega leva cinco dias úteis.',
          fonte: { documentos: fonteDaResposta.documentos },
        },
      };
    } else if (path === `/crm/leads/${PESSOA}/resumo-para-conversa`) {
      body = { data: { pessoaId: PESSOA, total: 0, comOrcamentos: false, oportunidades: [] } };
    } else if (path === `/agenda/pessoas/${PESSOA}/reservas`) {
      body = { data: { fuso: 'America/Sao_Paulo', proximas: [], passadas: [] } };
    } else if (path.startsWith(`/atendimento/pessoas/${PESSOA}/historico`)) {
      body = {
        data: {
          itens: [
            {
              tipo: 'conversa',
              data: '2026-12-10T17:00:00.000Z',
              titulo: 'Conversa pelo WhatsApp',
              referenciaId: CONVERSA,
            },
          ],
          proximoCursor: null,
        },
      };
    }

    await route.fulfill({ status, json: { statusCode: status, ...body } });
  });

  return chamadas;
}

test('base de conhecimento: validade vencida, arquivar, reativar e categoria', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const chamadas = await mockApi(page);

  await page.goto('/atendimento/configuracoes/base');

  const bloco = page.getByRole('region', { name: 'Validade e categoria' });

  await expect(bloco.getByText(/Preço e composição vêm do catálogo, não daqui/)).toHaveCount(2);
  await expect(bloco.getByText('Vencido', { exact: true })).toBeVisible();
  await expect(bloco.getByText(/Venceu em 01\/02\/2026/)).toBeVisible();

  // Arquivar grava na hora, com o arquivado e a validade que já estavam na tela.
  await bloco.getByRole('button', { name: 'Arquivar Política de cancelamento' }).click();
  await expect(page.getByText('Configuração salva.')).toBeVisible();

  await expect(
    bloco.getByRole('button', { name: 'Reativar Política de cancelamento' }),
  ).toBeVisible();

  expect(chamadas.at(-1)).toEqual([
    'configurar',
    'doc-vigente',
    { validoAte: null, arquivado: true, categoria: 'politica' },
  ]);

  // Mudar a categoria do documento vencido.
  await bloco.getByLabel('Categoria').first().selectOption('faq');
  await expect(page.getByText('Configuração salva.')).toBeVisible();

  expect(chamadas.at(-1)).toEqual([
    'configurar',
    'doc-vencido',
    { validoAte: '2026-02-01', arquivado: false, categoria: 'faq' },
  ]);

  // Sem rolagem horizontal.
  const larguras = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);

  expect(larguras[0]).toBeLessThanOrEqual(larguras[1]);
});

test('inbox: "Ver fonte" numa resposta do bot abre o diálogo e fecha com Esc', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const chamadas = await mockApi(page, { usuario: operador });

  await page.goto(`/atendimento/inbox?conversa=${CONVERSA}`);

  const bolha = page.locator(`[data-mensagem-id="${MENSAGEM_DO_BOT}"]`);

  await expect(bolha.getByText('Entregamos em cinco dias úteis.')).toBeVisible();

  // Teclado: o botão recebe foco e abre com Enter.
  const botao = bolha.getByRole('button', { name: 'Ver fonte' });

  await botao.focus();
  await page.keyboard.press('Enter');

  const dialogo = page.getByRole('dialog', { name: 'Fonte da resposta' });

  await expect(dialogo.getByText('Tabela de prazos')).toBeVisible();
  await expect(dialogo.getByText('página 2')).toBeVisible();
  await expect(dialogo.getByText('Entregamos em cinco dias úteis.')).toBeVisible();
  expect(chamadas).toContainEqual(['fonte', MENSAGEM_DO_BOT]);

  await page.keyboard.press('Escape');
  await expect(dialogo).toHaveCount(0);
  await expect(botao).toBeFocused();

  // O painel da conversa (tecla P) leva ao histórico completo da pessoa.
  await page.locator('body').press('p');
  await expect(page.getByRole('link', { name: /Ver histórico completo/ })).toBeVisible();
});

test('inbox: consulta à base mostra a fonte e só insere no campo', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  // Janela de 24 h aberta: é quando o campo aceita texto.
  const janelaAbertaAte = new Date(Date.now() + 3_600_000).toISOString();
  const chamadas = await mockApi(page, { usuario: operador, janelaAbertaAte });

  await page.goto(`/atendimento/inbox?conversa=${CONVERSA}`);
  await page.getByRole('button', { name: 'Consultar a base' }).click();
  await page.getByLabel('Pergunta à base de conhecimento').fill('Qual o prazo de entrega?');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();

  const barra = page.locator('[data-consulta-a-base]');

  await expect(barra.getByText('A entrega leva cinco dias úteis.')).toBeVisible();
  await expect(barra.getByText('Fonte: Tabela de prazos')).toBeVisible();

  await barra.getByRole('button', { name: 'Ver fonte' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Fonte da resposta' });

  await expect(dialogo.getByText('página 2')).toBeVisible();
  await page.keyboard.press('Escape');

  await barra.getByRole('button', { name: 'Inserir no campo' }).click();

  await expect(page.locator('[data-campo-de-resposta]')).toHaveValue(
    'A entrega leva cinco dias úteis.',
  );

  expect(chamadas).toContainEqual(['consulta', { pergunta: 'Qual o prazo de entrega?' }]);
  expect(chamadas).not.toContainEqual(['envio']);
});
