/**
 * @file E2E da "Conferência da configuração" ao publicar o bot (S2-AJ10), com a API mockada: um
 * bloqueio impede de seguir (e leva à tela do item pelo teclado), aviso exige "li os avisos" e vai
 * no corpo da publicação, tudo certo segue direto, o "Verificar agora" avulso e a ausência de
 * rolagem horizontal no celular.
 */
import { expect, test } from '@playwright/test';

const BASE = '/atendimento/configuracao/testes-do-bot';
const URL_DA_SECAO = '/atendimento/configuracoes/testes';

const user = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.ia'],
};

const BLOQUEIO = {
  regra: 'rotina_usa_ferramenta_desligada',
  severidade: 'bloqueia',
  chave: 'rotina_usa_ferramenta_desligada:r1:agendar_horario',
  titulo: 'Rotina permite uma ação que está em "Nunca faz"',
  oQue: 'A rotina "Agendar visita" permite a ação "Agendar horário", mas ela está em "Nunca faz".',
  porQue: 'O bot nunca vai conseguir usar essa ação nessa rotina: o passo não será cumprido.',
  comoCorrigir: 'Em Autonomia, libere a ação ou tire-a da rotina.',
  onde: { tela: 'rotinas', itemId: 'r1', itemNome: 'Agendar visita' },
};

const AVISO = {
  regra: 'modo_observacao_ligado',
  severidade: 'avisa',
  chave: 'modo_observacao_ligado:observacao',
  titulo: 'O modo observação está ligado',
  oQue: 'O modo observação está ligado.',
  porQue: 'Enquanto estiver ligado, o bot não responde nem age: só registra o que faria.',
  comoCorrigir: 'Em Autonomia, desligue o modo observação quando quiser que o bot atenda.',
  onde: { tela: 'autonomia', itemId: 'observacao', itemNome: 'Modo observação' },
};

const resultado = (...inconsistencias) => ({
  inconsistencias,
  bloqueios: inconsistencias.filter((item) => item.severidade === 'bloqueia').length,
  avisos: inconsistencias.filter((item) => item.severidade === 'avisa').length,
  tudoCerto: inconsistencias.length === 0,
});

/** API em memória: a conferência é a que o teste manda, e há um caso que aprova. */
async function mockApi(page, inconsistencias) {
  const chamadas = { conferencias: 0, execucoes: [], publicacoes: [] };
  const estado = { ultima: null, publicacoes: [] };

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const metodo = request.method();
    let data = [];
    let status = 200;

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/configuracao/ferramentas') {
      data = { itens: [] };
    } else if (path === BASE && metodo === 'GET') {
      data = {
        ultimaExecucao: estado.ultima,
        execucoes: [],
        publicacoes: estado.publicacoes,
        totalDeCasos: 1,
        emAndamento: false,
      };
    } else if (path === `${BASE}/conferencia`) {
      chamadas.conferencias += 1;
      data = resultado(...inconsistencias);
    } else if (path === `${BASE}/casos-de-ouro`) {
      data = [];
    } else if (path === `${BASE}/avaliacoes`) {
      data = { resumo: { total: 0, boas: 0, ruins: 0, taxaDeAprovacao: null }, ultimas: [] };
    } else if (path === `${BASE}/estimativa`) {
      data = {
        casosAtivos: 1,
        chamadasMinimas: 1,
        chamadasMaximas: 2,
        custoMedioPorChamadaCentavos: 2,
        custoEstimadoCentavos: { minimo: 2, maximo: 4 },
        execucoesPorDia: 10,
      };
    } else if (path === `${BASE}/casos` && metodo === 'GET') {
      data = {
        itens: [
          {
            id: 'c1',
            titulo: 'Preço do corte',
            mensagens: [{ direcao: 'entrada', texto: 'Quanto custa o corte?' }],
            esperado: { contem: ['R$ 50'] },
            ativo: true,
            versao: 1,
            atualizadoEm: '2026-12-12T10:00:00.000Z',
            atualizadoPorNome: 'Maria Silva',
          },
        ],
        limite: 100,
        limiteDeTurnos: 20,
      };
    } else if (path === `${BASE}/execucoes` && metodo === 'POST') {
      chamadas.execucoes.push(request.postDataJSON());

      estado.ultima = {
        id: 'e1',
        tipo: 'publicacao',
        situacao: 'concluida',
        motivoInterrompida: null,
        total: 1,
        aprovados: 1,
        reprovados: 0,
        chamadasIa: 1,
        custoCentavos: 2,
        resultados: [
          {
            casoId: 'c1',
            titulo: 'Preço do corte',
            aprovado: true,
            falhas: [],
            trecho: 'O corte custa R$ 50.',
            decisao: 'responder',
            ferramentas: [],
          },
        ],
        iniciadaEm: new Date().toISOString(),
        concluidaEm: new Date().toISOString(),
        iniciadaPorNome: 'Maria Silva',
      };

      data = { ...estado.ultima, situacao: 'executando', resultados: [], concluidaEm: null };
    } else if (path === `${BASE}/publicacoes` && metodo === 'POST') {
      const corpo = request.postDataJSON();

      chamadas.publicacoes.push(corpo);

      const publicacao = {
        id: 'p1',
        execucaoId: corpo.execucaoId,
        total: 1,
        aprovados: 1,
        reprovados: 0,
        confirmouReprovados: false,
        observacao: corpo.observacao,
        conferencia: {
          bloqueios: 0,
          avisos: inconsistencias.length,
          confirmouAvisos: corpo.confirmarAvisos === true,
          regras: inconsistencias.map((item) => item.regra),
        },
        publicadaEm: new Date().toISOString(),
        publicadaPorNome: 'Maria Silva',
      };

      estado.publicacoes.unshift(publicacao);
      data = publicacao;
      status = 201;
    }

    await route.fulfill({ status, json: data });
  });

  return chamadas;
}

const painel = (page) => page.getByRole('region', { name: 'Conferência da configuração' });

async function abrirPublicar(page) {
  await page.goto(URL_DA_SECAO);
  await page.getByRole('button', { name: 'Publicar', exact: true }).click();
}

async function rodarCasos(page) {
  await page
    .getByRole('alertdialog', { name: 'Rodar os casos gasta IA' })
    .getByRole('button', { name: 'Publicar', exact: true })
    .click();
}

test('bloqueio impede de seguir, mostra o item e leva à tela pelo teclado', async ({ page }) => {
  const chamadas = await mockApi(page, [BLOQUEIO, AVISO]);

  await abrirPublicar(page);

  await expect(painel(page)).toContainText('1 problema impede de publicar e há 1 aviso.');

  const itens = painel(page).getByRole('list', { name: 'Itens da conferência' }).locator('li');

  await expect(itens).toHaveCount(2);
  // Bloqueia vem primeiro, com a gravidade escrita (não só a cor).
  await expect(itens.first()).toContainText('Bloqueia');
  await expect(itens.first()).toContainText('Rotina permite uma ação que está em "Nunca faz"');
  await expect(itens.first()).toContainText('A rotina "Agendar visita" permite a ação');
  await expect(itens.first()).toContainText('Por que importa');
  await expect(itens.first()).toContainText('Como corrigir');
  await expect(itens.nth(1)).toContainText('Aviso');

  // Nem o "li os avisos" libera: com bloqueio o botão fica desligado e não há caixa.
  await expect(
    painel(page).getByRole('button', { name: 'Continuar para os casos' }),
  ).toBeDisabled();

  await expect(painel(page).getByRole('checkbox')).toHaveCount(0);
  expect(chamadas.execucoes).toHaveLength(0);

  // O "Ir para" é um link: alcança a tela do item pelo teclado.
  const irPara = painel(page).getByRole('link', { name: 'Ir para Rotinas: Agendar visita' });

  await irPara.focus();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/\/atendimento\/configuracoes\/rotinas$/);
});

test('aviso exige "li os avisos" e a confirmação vai no corpo da publicação', async ({ page }) => {
  const chamadas = await mockApi(page, [AVISO]);

  await abrirPublicar(page);

  await expect(painel(page)).toContainText('1 aviso na configuração');

  const continuar = painel(page).getByRole('button', { name: 'Continuar para os casos' });

  await expect(continuar).toBeDisabled();

  await painel(page)
    .getByRole('checkbox', { name: 'Li os avisos e quero continuar assim mesmo' })
    .check();

  await expect(continuar).toBeEnabled();
  await continuar.click();

  await rodarCasos(page);
  expect(chamadas.execucoes).toEqual([{ confirmaCusto: true, tipo: 'publicacao' }]);

  await page.getByRole('button', { name: 'Confirmar publicação' }).click();

  await expect(page.getByText('Publicação registrada.')).toBeVisible();

  expect(chamadas.publicacoes).toEqual([
    { execucaoId: 'e1', confirmarReprovados: false, confirmarAvisos: true, observacao: null },
  ]);

  await expect(page.getByText('Conferência: 1 aviso lido e confirmado')).toBeVisible();
});

test('tudo certo segue sem confirmar nada e não manda confirmarAvisos', async ({ page }) => {
  const chamadas = await mockApi(page, []);

  await abrirPublicar(page);

  await expect(painel(page)).toContainText('Tudo certo: nenhuma contradição na configuração.');
  await expect(painel(page).getByRole('checkbox')).toHaveCount(0);

  await painel(page).getByRole('button', { name: 'Continuar para os casos' }).click();
  await rodarCasos(page);
  await page.getByRole('button', { name: 'Confirmar publicação' }).click();

  await expect(page.getByText('Publicação registrada.')).toBeVisible();
  expect(chamadas.publicacoes[0].confirmarAvisos).toBe(false);
});

test('Verificar agora confere sem publicar e "Conferir de novo" lê outra vez', async ({ page }) => {
  const chamadas = await mockApi(page, [AVISO]);

  await page.goto(URL_DA_SECAO);
  await page.getByRole('button', { name: 'Verificar agora' }).click();

  await expect(painel(page)).toContainText('1 aviso na configuração');

  // Avulso: sem "continuar" nem caixa; só fecha ou confere de novo.
  await expect(painel(page).getByRole('button', { name: 'Continuar para os casos' })).toHaveCount(
    0,
  );

  await expect(painel(page).getByRole('checkbox')).toHaveCount(0);

  const antes = chamadas.conferencias;

  await painel(page).getByRole('button', { name: 'Conferir de novo' }).click();
  await expect.poll(() => chamadas.conferencias).toBeGreaterThan(antes);

  await painel(page).getByRole('button', { name: 'Fechar' }).click();
  await expect(painel(page)).toHaveCount(0);
  expect(chamadas.execucoes).toHaveLength(0);
});

test('no celular o painel não tem rolagem horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });

  await mockApi(page, [
    {
      ...BLOQUEIO,
      oQue: `${BLOQUEIO.oQue} ${'Texto bem comprido para conferir a quebra de linha. '.repeat(3)}`,
    },
    AVISO,
  ]);

  await abrirPublicar(page);
  await expect(painel(page)).toContainText('1 problema impede de publicar');

  const estouro = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );

  expect(estouro).toBeLessThanOrEqual(0);
});
