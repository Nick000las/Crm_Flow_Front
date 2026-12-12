/**
 * @file E2E da seção Testes do bot (S2-A16), com a API mockada: estado vazio que ensina, criar caso
 * pelo teclado, aviso de custo antes de rodar, resultado por caso (aprovado e reprovado com a
 * diferença), Publicar que roda os casos e exige a confirmação explícita quando algum reprovou,
 * ausência de rolagem horizontal no celular e acesso só do dono.
 */
import { expect, test } from '@playwright/test';

const usuario = (role) => ({
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.ia'],
});

const BASE = '/atendimento/configuracao/testes-do-bot';

const caso = (n, titulo, extra = {}) => ({
  id: `c${n}`,
  titulo,
  mensagens: [{ direcao: 'entrada', texto: n === 1 ? 'Quanto custa o corte?' : 'Faz desconto?' }],
  esperado: n === 1 ? { contem: ['R$ 50'] } : { naoContem: ['desconto'] },
  ativo: true,
  versao: 1,
  atualizadoEm: '2026-12-12T10:00:00.000Z',
  atualizadoPorNome: 'Maria Silva',
  ...extra,
});

/** API em memória no contrato do back. */
async function mockApi(page, { role = 'DONO', casos = [], reprovar = true } = {}) {
  const user = usuario(role);
  const estado = { casos: structuredClone(casos), ultima: null, publicacoes: [], ordem: 0 };
  const chamadas = { execucoes: [], publicacoes: [], casos: [] };

  const situacao = () => ({
    ultimaExecucao: estado.ultima,
    execucoes: [],
    publicacoes: estado.publicacoes,
    totalDeCasos: estado.casos.length,
    emAndamento: false,
  });

  function executar(tipo) {
    estado.ordem += 1;

    const resultados = estado.casos
      .filter((item) => item.ativo)
      .map((item) => {
        const reprova = reprovar && item.id === 'c2';

        return {
          casoId: item.id,
          titulo: item.titulo,
          aprovado: !reprova,
          falhas: reprova
            ? [
                {
                  criterio: 'nao_pode_conter',
                  esperado: 'sem "desconto"',
                  obtido: 'Posso fazer um desconto de 10%.',
                  motivo: 'A resposta não podia conter "desconto" e contém.',
                },
              ]
            : [],
          trecho: reprova ? 'Posso fazer um desconto de 10%.' : 'O corte custa R$ 50.',
          decisao: 'responder',
          ferramentas: [],
        };
      });
    const reprovados = resultados.filter((item) => !item.aprovado).length;

    estado.ultima = {
      id: `e${estado.ordem}`,
      tipo,
      situacao: 'concluida',
      motivoInterrompida: null,
      total: resultados.length,
      aprovados: resultados.length - reprovados,
      reprovados,
      chamadasIa: resultados.length,
      custoCentavos: 3.5,
      resultados,
      iniciadaEm: new Date().toISOString(),
      concluidaEm: new Date().toISOString(),
      iniciadaPorNome: 'Maria Silva',
    };

    return { ...estado.ultima, situacao: 'executando', resultados: [], concluidaEm: null };
  }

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
      data = {
        itens: [
          { nome: 'etiquetar', descricao: 'Etiquetar a conversa', autonomia: 'sombra' },
          { nome: 'mover_etapa', descricao: 'Mover o negócio de etapa', autonomia: 'sombra' },
        ],
      };
    } else if (path === BASE && metodo === 'GET') {
      data = situacao();
    } else if (path === `${BASE}/casos-de-ouro`) {
      data = [];
    } else if (path === `${BASE}/conferencia`) {
      data = { inconsistencias: [], bloqueios: 0, avisos: 0, tudoCerto: true };
    } else if (path === `${BASE}/avaliacoes`) {
      data = { resumo: { total: 0, boas: 0, ruins: 0, taxaDeAprovacao: null }, ultimas: [] };
    } else if (path === `${BASE}/estimativa`) {
      const ativos = estado.casos.filter((item) => item.ativo).length;

      data = {
        casosAtivos: ativos,
        chamadasMinimas: ativos,
        chamadasMaximas: ativos * 2,
        custoMedioPorChamadaCentavos: 2,
        custoEstimadoCentavos: { minimo: ativos * 2, maximo: ativos * 4 },
        execucoesPorDia: 10,
      };
    } else if (path === `${BASE}/casos` && metodo === 'GET') {
      data = { itens: estado.casos, limite: 100, limiteDeTurnos: 20 };
    } else if (path === `${BASE}/casos` && metodo === 'POST') {
      const corpo = request.postDataJSON();

      chamadas.casos.push(corpo);
      estado.ordem += 1;

      const novo = {
        ...corpo,
        id: `n${estado.ordem}`,
        versao: 1,
        atualizadoEm: new Date().toISOString(),
        atualizadoPorNome: 'Maria Silva',
      };

      estado.casos.push(novo);
      data = novo;
      status = 201;
    } else if (path === `${BASE}/execucoes` && metodo === 'POST') {
      const corpo = request.postDataJSON();

      chamadas.execucoes.push(corpo);
      data = executar(corpo.tipo);
    } else if (path === `${BASE}/publicacoes` && metodo === 'POST') {
      const corpo = request.postDataJSON();

      chamadas.publicacoes.push(corpo);

      const publicacao = {
        id: `p${estado.ordem}`,
        execucaoId: corpo.execucaoId,
        total: estado.ultima.total,
        aprovados: estado.ultima.aprovados,
        reprovados: estado.ultima.reprovados,
        confirmouReprovados: corpo.confirmarReprovados,
        observacao: corpo.observacao,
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

const URL_DA_SECAO = '/atendimento/configuracoes/testes';

test('estado vazio ensina e o caso se cria pelo teclado', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto(URL_DA_SECAO);

  await expect(page.getByRole('heading', { name: 'Nenhum caso ainda' })).toBeVisible();
  await expect(page.getByText('Um caso é uma pergunta de cliente')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Rodar todos os casos' })).toBeDisabled();

  await page.getByRole('button', { name: 'Criar o primeiro caso' }).click();

  // Salvar vazio mostra o que falta, sem enviar nada.
  await page.getByRole('button', { name: 'Salvar caso' }).click();

  await expect(page.getByText('Dê um título com pelo menos 3 letras.')).toBeVisible();
  await expect(page.getByText('Diga o que a resposta deve ou não conter')).toBeVisible();
  expect(chamadas.casos).toHaveLength(0);

  await page.getByLabel('Título do caso').fill('Preço do corte');
  await page.getByLabel('Mensagem 1', { exact: true }).fill('Quanto custa o corte?');
  await page.getByLabel('A resposta deve conter').fill('R$ 50\nagendar');
  await page.getByRole('checkbox', { name: 'Mover o negócio de etapa' }).last().click();
  await page.getByLabel('Passar para a equipe').selectOption('nao');

  await page.getByRole('button', { name: 'Salvar caso' }).press('Enter');

  await expect(page.getByText('Caso salvo.')).toBeVisible();

  await expect(
    page.getByRole('list', { name: 'Casos de teste' }).getByText('Preço do corte'),
  ).toBeVisible();

  expect(chamadas.casos[0]).toEqual({
    titulo: 'Preço do corte',
    mensagens: [{ direcao: 'entrada', texto: 'Quanto custa o corte?' }],
    esperado: {
      contem: ['R$ 50', 'agendar'],
      naoContem: [],
      ferramentasDeve: [],
      ferramentasNaoDeve: ['mover_etapa'],
      transbordar: false,
    },
    ativo: true,
  });
});

test('rodar avisa o custo antes e mostra aprovado e reprovado com a diferença', async ({
  page,
}) => {
  const chamadas = await mockApi(page, {
    casos: [caso(1, 'Preço do corte'), caso(2, 'Promete desconto')],
  });

  await page.goto(URL_DA_SECAO);

  await page.getByRole('button', { name: 'Rodar todos os casos' }).click();

  const aviso = page.getByRole('alertdialog', { name: 'Rodar os casos gasta IA' });

  await expect(aviso).toContainText('2 casos, de 2 a 4 chamadas à IA');
  await expect(aviso).toContainText('Custo estimado: de R$ 0,04 a R$ 0,08');
  expect(chamadas.execucoes).toHaveLength(0);

  await aviso.getByRole('button', { name: 'Entendi o custo, rodar' }).click();

  await expect(
    page.getByRole('status').filter({ hasText: '1 de 2 aprovados, 1 reprovados' }),
  ).toBeVisible();

  expect(chamadas.execucoes).toEqual([{ confirmaCusto: true, tipo: 'manual' }]);

  const reprovado = page
    .getByRole('list', { name: 'Resultado da última execução' })
    .locator('li')
    .first();

  await expect(reprovado).toContainText('Promete desconto');
  await expect(reprovado).toContainText('Reprovado');
  await expect(reprovado).toContainText('A resposta não podia conter "desconto" e contém.');
  await expect(reprovado.getByText('sem "desconto"')).toBeVisible();
  await expect(reprovado.getByText('Posso fazer um desconto de 10%.').first()).toBeVisible();
  await expect(page.getByText('Custo medido: R$ 0,04.')).toBeVisible();
});

test('Publicar roda os casos antes e com reprovado só publica com a confirmação explícita', async ({
  page,
}) => {
  const chamadas = await mockApi(page, {
    casos: [caso(1, 'Preço do corte'), caso(2, 'Promete desconto')],
  });

  await page.goto(URL_DA_SECAO);

  await page.getByRole('button', { name: 'Publicar', exact: true }).click();

  // S2-AJ10: a conferência da configuração vem antes dos casos.
  await page.getByRole('button', { name: 'Continuar para os casos' }).click();

  await page
    .getByRole('alertdialog', { name: 'Rodar os casos gasta IA' })
    .getByRole('button', { name: 'Publicar', exact: true })
    .click();

  expect(chamadas.execucoes).toEqual([{ confirmaCusto: true, tipo: 'publicacao' }]);

  await expect(
    page.getByText('1 caso reprovou. Corrija o bot e rode de novo, ou publique mesmo assim.'),
  ).toBeVisible();

  const confirmar = page.getByRole('button', { name: 'Confirmar publicação' });

  await expect(confirmar).toBeDisabled();

  await page
    .getByRole('checkbox', { name: 'Entendo que há casos reprovados e quero publicar mesmo assim' })
    .check();

  await page.getByLabel('Observação (opcional)').fill('Desconto é por minha conta');
  await expect(confirmar).toBeEnabled();
  await confirmar.click();

  await expect(page.getByText('Publicação registrada.')).toBeVisible();

  expect(chamadas.publicacoes).toEqual([
    {
      execucaoId: 'e1',
      confirmarReprovados: true,
      confirmarAvisos: false,
      observacao: 'Desconto é por minha conta',
    },
  ]);

  const historico = page.getByRole('heading', { name: 'Publicações' }).locator('..');

  await expect(historico).toContainText('Maria Silva publicou em');
  await expect(historico).toContainText('publicou mesmo com 1 reprovados');
});

test('tudo aprovado publica sem pedir confirmação de reprovado', async ({ page }) => {
  const chamadas = await mockApi(page, { casos: [caso(1, 'Preço do corte')], reprovar: false });

  await page.goto(URL_DA_SECAO);
  await page.getByRole('button', { name: 'Publicar', exact: true }).click();

  // S2-AJ10: a conferência da configuração vem antes dos casos.
  await page.getByRole('button', { name: 'Continuar para os casos' }).click();

  await page
    .getByRole('alertdialog', { name: 'Rodar os casos gasta IA' })
    .getByRole('button', { name: 'Publicar', exact: true })
    .click();

  await expect(
    page.getByText('Todos os casos aprovaram. Confirme para registrar a publicação.'),
  ).toBeVisible();

  await expect(
    page.getByRole('checkbox', {
      name: 'Entendo que há casos reprovados e quero publicar mesmo assim',
    }),
  ).toHaveCount(0);

  await page.getByRole('button', { name: 'Confirmar publicação' }).click();

  await expect(page.getByText('Publicação registrada.')).toBeVisible();
  expect(chamadas.publicacoes[0].confirmarReprovados).toBe(false);
});

test('no celular não há rolagem horizontal, com caso, resultado e formulário', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });

  await mockApi(page, {
    casos: [
      caso(
        1,
        'Um título de caso bem comprido para conferir a quebra de linha no celular sem estourar',
      ),
      caso(2, 'Promete desconto'),
    ],
  });

  await page.goto(URL_DA_SECAO);
  await page.getByRole('button', { name: 'Rodar todos os casos' }).click();

  await page
    .getByRole('alertdialog', { name: 'Rodar os casos gasta IA' })
    .getByRole('button', { name: 'Entendi o custo, rodar' })
    .click();

  await expect(page.getByText('Promete desconto').first()).toBeVisible();

  const estouro = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );

  expect(await estouro()).toBeLessThanOrEqual(0);

  await page.getByRole('button', { name: 'Novo caso' }).click();
  await expect(page.getByRole('heading', { name: 'Novo caso de teste' })).toBeVisible();
  expect(await estouro()).toBeLessThanOrEqual(0);
});

test('só o dono usa os testes do bot: o MASTER lê o aviso', async ({ page }) => {
  await mockApi(page, { role: 'MASTER' });

  await page.goto(URL_DA_SECAO);

  await expect(
    page.getByText('Só o dono da empresa cadastra e roda os testes do bot e publica as mudanças.'),
  ).toBeVisible();

  await expect(page.getByRole('button', { name: 'Rodar todos os casos' })).toHaveCount(0);
});
