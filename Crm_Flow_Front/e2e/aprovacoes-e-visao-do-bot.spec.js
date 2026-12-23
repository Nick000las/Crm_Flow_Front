/**
 * @file E2E da rejeição com motivo, da taxa de aprovação por ação, da visão única do bot e dos
 * exemplos por segmento (S2-A13, S2-A14, S2-A15), com a API mockada. Teclado e celular sem rolagem
 * horizontal.
 */
import { expect, test } from '@playwright/test';

const ANA = '11111111-1111-4111-8111-111111111111';
const HORA = 3_600_000;
const DEZ = 10;

const usuario = (role) => ({
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.ia', 'atendimento.inbox'],
});

const ACAO = {
  nome: 'etiquetar',
  titulo: 'Etiquetar a conversa',
  explicacao: 'Marca a conversa.',
  reversivel: true,
  autonomiaPadrao: 'sombra',
  autonomiaMaxima: 'autonomo',
  autonomia: 'sombra',
  limite: null,
  casosQuePedemAprovacao: null,
  concedeDesconto: false,
  bloqueio: null,
};

const MODELOS = [
  ['recomendar_produto', 'generico', 'Recomendar produto'],
  ['clinica_primeira_consulta', 'clinica', 'Clínica: primeira consulta'],
  ['tatuagem_orcamento', 'tatuagem', 'Tatuagem: pedido de orçamento'],
].map(([chave, segmento, titulo]) => ({
  chave,
  segmento,
  titulo,
  quandoUsar: 'quando o cliente perguntar',
  passos: '1. Pergunte o que o cliente precisa. Nunca invente preço.',
  quandoTermina: 'quando terminar',
  aoTerminar: 'voltar_ao_fluxo',
  ferramentas: [],
  explicacao: 'Explicação do exemplo para o dono, em português.',
  ajustes: ['Ajuste o que quiser.'],
}));

const ROTINA = {
  id: 'r1',
  titulo: 'Responder objeções',
  quandoUsar: 'quando disser que está caro',
  passos: '1. Acolha a dúvida. Nunca invente desconto.',
  quandoTermina: null,
  aoTerminar: 'voltar_ao_fluxo',
  ferramentas: [],
  interativas: [],
  ativa: true,
  versao: 1,
  criadaEm: '2026-12-01T10:00:00Z',
  atualizadaEm: '2026-12-01T10:00:00Z',
  atualizadoPor: null,
};

async function mockApi(page, { role = 'DONO' } = {}) {
  const user = usuario(role);
  const estado = {
    rejeicoes: [],
    aprovacoes: [],
    niveis: [],
    sugestoes: [
      {
        id: 'k1',
        conversaId: ANA,
        ferramenta: 'etiquetar',
        autonomia: 'sombra',
        modoIa: 'shadow',
        situacao: 'sugerida',
        codigo: null,
        resumo: 'Etiquetar a conversa como "Orçamento"',
        criadaEm: new Date(Date.now() - HORA).toISOString(),
        decisao: null,
      },
    ],
    acao: { ...ACAO },
    metricas: {
      janelaDias: 30,
      desde: '2026-11-11T00:00:00Z',
      itens: [
        {
          ferramenta: 'etiquetar',
          sugeridas: DEZ,
          aprovadasSemEdicao: 6,
          rejeitadas: 3,
          semDecisao: 1,
          taxaAprovacaoSemEdicao: 0.6,
          motivosDaRejeicao: { dados_incorretos: 2, outro: 1 },
        },
      ],
    },
  };

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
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
    } else if (path === '/atendimento/configuracao/bot') {
      data = { ligado: true, canais: [] };
    } else if (path === '/atendimento/configuracao/ferramentas/metricas') {
      data = estado.metricas;
    } else if (path === '/atendimento/configuracao/ferramentas/historico') {
      data = { itens: [] };
    } else if (path === '/atendimento/configuracao/ferramentas' && metodo === 'GET') {
      data = {
        itens: [estado.acao],
        observacao: { ligado: false, atualizadoEm: null, atualizadoPor: null },
        tetoDeDesconto: {
          percentualMaximo: null,
          porProduto: [],
          atualizadoEm: null,
          atualizadoPor: null,
        },
      };
    } else if (path.startsWith('/atendimento/configuracao/ferramentas/') && metodo === 'PUT') {
      const { autonomia } = request.postDataJSON();

      estado.niveis.push(autonomia);
      estado.acao.autonomia = autonomia;

      data = {
        itens: [estado.acao],
        observacao: { ligado: false, atualizadoEm: null, atualizadoPor: null },
        tetoDeDesconto: {
          percentualMaximo: null,
          porProduto: [],
          atualizadoEm: null,
          atualizadoPor: null,
        },
      };
    } else if (path === '/atendimento/configuracao/rotinas/modelos') {
      data = { itens: MODELOS };
    } else if (path === '/atendimento/configuracao/rotinas/previa') {
      data = {
        lista: 'R1: Responder objeções',
        detalhe: 'Passo a passo da rotina',
        tokensEstimados: { lista: 5, detalhe: 9 },
        ferramentas: [],
      };
    } else if (path === '/atendimento/configuracao/rotinas') {
      data = { itens: [ROTINA], limites: { rotinas: 30, ativas: 10, ferramentas: 5 } };
    } else if (path === '/atendimento/conversas') {
      data = {
        itens: [
          {
            id: ANA,
            status: 'aberta',
            modoIa: 'shadow',
            canal: { id: 'c1', nome: 'WhatsApp', tipo: 'whatsapp' },
            contato: { id: 'ct1', nomePerfil: 'Ana', telefone: '+5511999990000' },
            pessoa: null,
            responsavel: null,
            ultimaMensagem: null,
            atividadeEm: new Date(Date.now() - HORA).toISOString(),
            criadaEm: new Date(Date.now() - HORA).toISOString(),
            janelaAbertaAte: new Date(Date.now() + HORA).toISOString(),
            transbordo: null,
            rascunhoPendenteId: null,
          },
        ],
        proximoCursor: null,
      };
    } else if (path === `/atendimento/conversas/${ANA}`) {
      data = {
        id: ANA,
        status: 'aberta',
        modoIa: 'shadow',
        canal: { id: 'c1', nome: 'WhatsApp', tipo: 'whatsapp' },
        contato: { id: 'ct1', nomePerfil: 'Ana', telefone: '+5511999990000' },
        pessoa: null,
        responsavel: null,
        ultimaMensagem: null,
        atividadeEm: new Date(Date.now() - HORA).toISOString(),
        criadaEm: new Date(Date.now() - HORA).toISOString(),
        janelaAbertaAte: new Date(Date.now() + HORA).toISOString(),
        transbordo: null,
        rascunhoPendenteId: null,
      };
    } else if (
      path === `/atendimento/conversas/${ANA}/mensagens` ||
      path === `/atendimento/conversas/${ANA}/historico`
    ) {
      data = { itens: [], proximoCursor: null };
    } else if (path === `/atendimento/conversas/${ANA}/ferramentas`) {
      data = { itens: estado.sugestoes };
    } else if (path === `/atendimento/conversas/${ANA}/ferramentas/k1/rejeitar`) {
      const corpo = request.postDataJSON();

      estado.rejeicoes.push(corpo);
      estado.sugestoes = estado.sugestoes.map((item) => ({ ...item, situacao: 'rejeitada' }));
      data = { ...estado.sugestoes[0] };
    } else if (path === `/atendimento/conversas/${ANA}/ferramentas/k1/aprovar`) {
      estado.aprovacoes.push('k1');
      estado.sugestoes = estado.sugestoes.map((item) => ({ ...item, situacao: 'executada' }));
      data = { ...estado.sugestoes[0] };
    }

    await route.fulfill({ status: 200, json: { statusCode: 200, data } });
  });

  return estado;
}

async function abrirConversa(page) {
  await page.routeWebSocket(/\/socket\.io\//, () => {});
  await page.goto(`/atendimento/inbox?conversa=${ANA}`);
}

test('rejeitar sem motivo mostra o erro; com motivo e texto grava e tira a sugestão', async ({
  page,
}) => {
  const estado = await mockApi(page, { role: 'OPERADOR' });

  await abrirConversa(page);

  const painel = page.getByRole('region', { name: 'O bot sugeriu uma ação' });

  await expect(painel).toContainText('Etiquetar a conversa como "Orçamento"');
  await painel.getByRole('button', { name: /^Rejeitar a sugestão/ }).click();

  await page.getByRole('button', { name: /^Confirmar rejeição/ }).click();
  await expect(painel.getByRole('alert')).toContainText('Escolha um motivo');
  expect(estado.rejeicoes).toEqual([]);

  await painel.getByRole('radio', { name: 'Os dados estão incorretos' }).check();
  await painel.getByLabel('Quer explicar melhor? (opcional)').fill('  Faltou o nome  ');
  await page.getByRole('button', { name: /^Confirmar rejeição/ }).click();

  await expect
    .poll(() => estado.rejeicoes)
    .toEqual([{ motivo: 'dados_incorretos', texto: 'Faltou o nome' }]);

  await expect(painel).toHaveCount(0);
});

test('o formulário de rejeição funciona só com teclado e Escape cancela', async ({ page }) => {
  const estado = await mockApi(page, { role: 'DONO' });

  await abrirConversa(page);

  const painel = page.getByRole('region', { name: 'O bot sugeriu uma ação' });

  await painel.getByRole('button', { name: /^Rejeitar a sugestão/ }).focus();
  await page.keyboard.press('Enter');

  // O foco vai para o grupo de motivos; as setas mudam a escolha.
  await expect(painel.getByRole('radio').first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(painel.getByRole('radio').nth(1)).toBeChecked();

  await page.keyboard.press('Escape');
  await expect(painel.getByRole('radiogroup')).toHaveCount(0);
  expect(estado.rejeicoes).toEqual([]);
});

test('aprovar executa e o MASTER só lê, sem botões', async ({ page }) => {
  const estado = await mockApi(page, { role: 'DONO' });

  await abrirConversa(page);
  await page.getByRole('button', { name: /^Aprovar a sugestão/ }).click();
  await expect.poll(() => estado.aprovacoes).toEqual(['k1']);

  const master = await mockApi(page, { role: 'MASTER' });

  await page.reload();

  await expect(page.getByRole('region', { name: 'O bot sugeriu uma ação' })).toContainText(
    'Só o proprietário',
  );

  await expect(page.getByRole('button', { name: /^Aprovar a sugestão/ })).toHaveCount(0);
  expect(master.aprovacoes).toEqual([]);
});

test('O que o bot pode fazer mostra a taxa de aprovação sem edição por ação e a leitura', async ({
  page,
}) => {
  await mockApi(page);
  await page.goto('/atendimento/configuracoes/autonomia');

  const taxa = page.locator('[data-acao="etiquetar"] [data-taxa-de-aprovacao]');

  await expect(taxa).toContainText('60% aprovadas sem edição (6 de 10 sugestões)');
  await expect(taxa).toContainText('3 rejeitadas');
  await expect(taxa).toContainText('Motivo mais comum: Os dados estão incorretos');
  await expect(taxa).toContainText('acerta parte das vezes');
});

test('a antiga visão do bot abre "O que o bot pode fazer" e o nível muda num seletor; a rotina abre no texto', async ({
  page,
}) => {
  const estado = await mockApi(page);

  await page.goto('/atendimento/configuracoes/visao');

  await expect(page).toHaveURL(/configuracoes\/autonomia$/);
  await page.getByRole('combobox', { name: 'Etiquetar a conversa' }).selectOption('desligado');
  await expect.poll(() => estado.niveis).toEqual(['desligado']);

  // Editar abre o assistente já com a rotina.
  await page.getByRole('tab', { name: 'Rotinas' }).click();
  await page.getByRole('button', { name: 'Ações da rotina Responder objeções' }).click();
  await page.getByRole('menuitem', { name: 'Editar' }).click();
  await expect(page.getByRole('heading', { name: 'Editar rotina' })).toBeVisible();
  await expect(page.getByLabel('Nome da rotina')).toHaveValue('Responder objeções');

  // Prévia ao vivo, sem sair do passo.
  await page.getByRole('button', { name: 'Ver prévia do que o bot recebe' }).click();
  await expect(page.getByText('Passo a passo da rotina')).toBeVisible();
});

test('exemplos filtram por segmento e "Usar este exemplo" só preenche', async ({ page }) => {
  await mockApi(page);
  await page.goto('/atendimento/configuracoes/rotinas?exemplos=1');

  const exemplos = page.getByRole('region', { name: 'Exemplos prontos' });

  await expect(exemplos.getByRole('listitem')).toHaveCount(3);
  await exemplos.getByRole('button', { name: 'Clínica', exact: true }).click();
  await expect(exemplos.getByRole('listitem')).toHaveCount(1);
  await expect(exemplos).toContainText('Clínica: primeira consulta');

  await exemplos.getByRole('button', { name: /^Usar este exemplo/ }).click();
  await expect(page.getByRole('heading', { name: 'Nova rotina' })).toBeVisible();
});

test.describe('celular', () => {
  test.use({ viewport: { width: 375, height: 700 } });

  test('visão, autonomia e rejeição não rolam na horizontal', async ({ page }) => {
    await mockApi(page);

    for (const url of [
      '/atendimento/configuracoes/rotinas',
      '/atendimento/configuracoes/autonomia',
    ]) {
      await page.goto(url);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      const sobra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );

      expect(sobra).toBeLessThanOrEqual(0);
    }

    await abrirConversa(page);
    // No celular as pendências nascem fechadas, para a conversa caber.
    await page.getByRole('button', { name: /para aprovar$/ }).click();
    await page.getByRole('button', { name: /^Rejeitar a sugestão/ }).click();

    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );

    expect(sobra).toBeLessThanOrEqual(0);
  });
});

test('no celular, o espaço do rascunho não deixa faixa vazia sem pendência', async ({ page }) => {
  const estado = await mockApi(page);

  estado.sugestoes = [];
  await page.setViewportSize({ width: 375, height: 700 });
  await abrirConversa(page);

  const espaco = page.locator('[data-inbox-espaco="rascunho"]');

  await expect(espaco).toBeAttached();
  await expect.poll(async () => (await espaco.boundingBox())?.height ?? 0).toBe(0);
});
