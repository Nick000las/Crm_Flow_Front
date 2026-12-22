/**
 * @file E2E dos casos de ouro e das avaliações 👍/👎 (S2-AJ11 e S2-A17), com a API mockada: ligar
 * e desligar um caso de ouro (desligar pede confirmação), marcar resposta boa e ruim num resultado
 * e no Simulador, criar caso a partir de resposta ruim (preenche e não salva), teclado e celular
 * sem rolagem horizontal.
 */
import { expect, test } from '@playwright/test';

const BASE = '/atendimento/configuracao/testes-do-bot';
const URL_DA_SECAO = '/atendimento/configuracoes/testes';
const URL_DO_SIMULADOR = '/atendimento/configuracoes/simulador';
const EXECUCAO = '5b0c2d9e-0000-4000-8000-0000000000e1';
const TITULO_OURO_1 = 'Não pede de novo o nome que o cliente já deu';
const TITULO_OURO_3 = 'Cidade vizinha não recebe convite para visita';

const user = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.ia', 'crm.catalogo'],
};

const OURO = [
  {
    id: 'ouro-1',
    titulo: TITULO_OURO_1,
    porQue: 'O bot esqueceu o nome dado na 2ª mensagem.',
    mensagens: [{ direcao: 'entrada', texto: 'Quero saber sobre o plano mensal.' }],
    esperado: { naoContem: ['qual e o seu nome'] },
    ouro: true,
    ativo: true,
    atualizadoEm: null,
    atualizadoPorNome: null,
  },
  {
    id: 'ouro-3',
    titulo: TITULO_OURO_3,
    porQue: 'Convite presencial que a empresa não oferece.',
    mensagens: [{ direcao: 'entrada', texto: 'Sou de Campinas, dá para vocês atenderem?' }],
    esperado: { naoContem: ['visita'] },
    ouro: true,
    ativo: true,
    atualizadoEm: null,
    atualizadoPorNome: null,
  },
];

const CASO_DO_DONO = {
  id: 'c1',
  titulo: 'Preço do corte',
  mensagens: [{ direcao: 'entrada', texto: 'Quanto custa o corte?' }],
  esperado: {
    contem: ['R$ 50'],
    naoContem: [],
    ferramentasDeve: [],
    ferramentasNaoDeve: [],
    transbordar: null,
  },
  ativo: true,
  versao: 1,
  atualizadoEm: '2026-12-12T10:00:00.000Z',
  atualizadoPorNome: 'Maria Silva',
};

const RESPOSTA_DO_SIMULADOR = {
  resultado: 'concluida',
  decisao: 'responder',
  motivo: 'decisao_do_modelo',
  entrega: 'envio',
  resposta: 'O corte custa R$ 50,00.',
  envioSimulado: { tipo: 'texto', texto: 'O corte custa R$ 50,00.' },
  motivoSemIA: null,
};

const PAT_OURO = /^\/atendimento\/configuracao\/testes-do-bot\/casos-de-ouro\/([^/]+)\/ativo$/;

/** API em memória no contrato do back (os caminhos e as formas do S2-AJ11 e do S2-A17). */
async function mockApi(page, { ouro = OURO, reprovar = true, respostasDoSimulador = [] } = {}) {
  const estado = {
    ouro: structuredClone(ouro),
    casos: [structuredClone(CASO_DO_DONO)],
    ultima: null,
    avaliacoes: [],
  };
  const chamadas = { ouro: [], avaliacoes: [], casos: [], simulador: [] };
  const respostas = [...respostasDoSimulador];

  const situacao = () => ({
    ultimaExecucao: estado.ultima,
    execucoes: [],
    publicacoes: [],
    totalDeCasos: estado.casos.length,
    emAndamento: false,
  });

  function executar() {
    const resultados = estado.casos.map((caso) => ({
      casoId: caso.id,
      titulo: caso.titulo,
      ouro: false,
      aprovado: !reprovar,
      falhas: reprovar
        ? [
            {
              criterio: 'nao_pode_conter',
              esperado: 'sem "desconto"',
              obtido: 'Posso fazer um desconto de 10%.',
              motivo: 'A resposta não podia conter "desconto" e contém.',
            },
          ]
        : [],
      trecho: reprovar ? 'Posso fazer um desconto de 10%.' : 'O corte custa R$ 50.',
      decisao: 'responder',
      ferramentas: [],
    }));
    const reprovados = resultados.filter((item) => !item.aprovado).length;

    estado.ultima = {
      id: EXECUCAO,
      tipo: 'manual',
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

    const ouroAlvo = path.match(PAT_OURO);

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/crm/catalogo') {
      data = { itens: [], truncado: false };
    } else if (path === '/atendimento/uso-ia') {
      data = {
        mes: '2026-12',
        totalCentavos: 125,
        tetoCentavos: 5000,
        percentual: 2.5,
        porModelo: [],
        permitido: true,
      };
    } else if (path === '/atendimento/configuracao/ferramentas') {
      data = { itens: [] };
    } else if (path === BASE && metodo === 'GET') {
      data = situacao();
    } else if (path === `${BASE}/estimativa`) {
      data = {
        casosAtivos: estado.casos.length,
        chamadasMinimas: estado.casos.length,
        chamadasMaximas: estado.casos.length * 2,
        custoMedioPorChamadaCentavos: 2,
        custoEstimadoCentavos: { minimo: 2, maximo: 4 },
        execucoesPorDia: 10,
      };
    } else if (path === `${BASE}/casos` && metodo === 'GET') {
      data = { itens: estado.casos, limite: 100, limiteDeTurnos: 20 };
    } else if (path === `${BASE}/casos-de-ouro` && metodo === 'GET') {
      data = estado.ouro;
    } else if (ouroAlvo && metodo === 'PUT') {
      const corpo = request.postDataJSON();
      const id = decodeURIComponent(ouroAlvo[1]);

      chamadas.ouro.push({ id, ...corpo });

      const alvo = estado.ouro.find((item) => item.id === id);

      alvo.ativo = corpo.ativo;
      data = { id, ativo: corpo.ativo, atualizadoEm: new Date().toISOString() };
    } else if (path === `${BASE}/avaliacoes` && metodo === 'GET') {
      const total = estado.avaliacoes.length;
      const boas = estado.avaliacoes.filter((item) => item.avaliacao === 'boa').length;

      data = {
        resumo: {
          total,
          boas,
          ruins: total - boas,
          taxaDeAprovacao: total === 0 ? null : Math.round((boas / total) * 100),
        },
        ultimas: estado.avaliacoes,
      };
    } else if (path === `${BASE}/avaliacoes` && metodo === 'POST') {
      const corpo = request.postDataJSON();

      chamadas.avaliacoes.push(corpo);
      data = { id: `a${chamadas.avaliacoes.length}`, ...corpo, criadaEm: new Date().toISOString() };
      estado.avaliacoes.unshift({ ...data, avaliadaPorNome: 'Maria Silva' });
      status = 201;
    } else if (path === `${BASE}/execucoes` && metodo === 'POST') {
      data = executar();
    } else if (path === '/atendimento/simulador') {
      chamadas.simulador.push(request.postDataJSON());
      data = respostas.shift() ?? RESPOSTA_DO_SIMULADOR;
    }

    await route.fulfill({ status, json: data });
  });

  return chamadas;
}

test('casos de ouro: selo Ouro, sem editar nem apagar, e desligar pede confirmação', async ({
  page,
}) => {
  const chamadas = await mockApi(page);

  await page.goto(URL_DA_SECAO);

  const lista = page.getByRole('list', { name: 'Casos de ouro', exact: true });

  await expect(lista.getByText('Ouro', { exact: true })).toHaveCount(2);
  await expect(page.getByRole('button', { name: `Editar: ${TITULO_OURO_1}` })).toHaveCount(0);
  await expect(page.getByRole('button', { name: `Apagar: ${TITULO_OURO_1}` })).toHaveCount(0);

  await page.getByRole('switch', { name: `Rodar o caso de ouro ${TITULO_OURO_1}` }).click();

  await expect(
    page.getByText(`Desligar o caso de ouro “${TITULO_OURO_1}” nesta empresa?`),
  ).toBeVisible();

  await expect(
    page.getByText('Desligado, ele deixa de bloquear a publicação', { exact: false }),
  ).toBeVisible();

  expect(chamadas.ouro).toHaveLength(0);

  await page.getByRole('button', { name: 'Desligar nesta empresa' }).click();

  await expect(page.getByText(`Caso de ouro “${TITULO_OURO_1}” desligado.`)).toBeVisible();
  expect(chamadas.ouro).toEqual([{ id: 'ouro-1', ativo: false, confirmaDesligar: true }]);
});

test('caso de ouro desligado religa direto, sem confirmação', async ({ page }) => {
  const chamadas = await mockApi(page, {
    ouro: OURO.map((item) => (item.id === 'ouro-3' ? { ...item, ativo: false } : item)),
  });

  await page.goto(URL_DA_SECAO);

  await page.getByRole('switch', { name: `Rodar o caso de ouro ${TITULO_OURO_3}` }).click();

  await expect(page.getByText(`Caso de ouro “${TITULO_OURO_3}” ligado.`)).toBeVisible();
  expect(chamadas.ouro).toEqual([{ id: 'ouro-3', ativo: true, confirmaDesligar: false }]);
});

test('resultado ruim: marcar como ruim com comentário e salvar a avaliação', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto(URL_DA_SECAO);

  await page.getByRole('button', { name: 'Rodar todos os casos' }).click();
  await page.getByRole('button', { name: 'Entendi o custo, rodar' }).click();

  await expect(page.getByRole('button', { name: 'Marcar a resposta como ruim' })).toBeVisible();
  await page.getByRole('button', { name: 'Marcar a resposta como ruim' }).click();
  await page.getByLabel('Comentário (opcional)').fill('Ofereceu desconto sem motivo');
  await page.getByRole('button', { name: 'Salvar avaliação' }).click();

  await expect(page.getByText('Resposta marcada como Ruim')).toBeVisible();

  expect(chamadas.avaliacoes).toEqual([
    {
      origem: 'caso',
      avaliacao: 'ruim',
      comentario: 'Ofereceu desconto sem motivo',
      trechoDaResposta: 'Posso fazer um desconto de 10%.',
      casoReferencia: 'c1',
      execucaoId: EXECUCAO,
    },
  ]);

  await expect(page.getByText('0 de 1 respostas boas (0%)')).toBeVisible();
});

test('criar caso a partir de resposta ruim preenche o formulário e não salva nada', async ({
  page,
}) => {
  const chamadas = await mockApi(page);

  await page.goto(URL_DA_SECAO);

  await page.getByRole('button', { name: 'Rodar todos os casos' }).click();
  await page.getByRole('button', { name: 'Entendi o custo, rodar' }).click();
  await page.getByRole('button', { name: 'Marcar a resposta como ruim' }).click();
  await page.getByRole('button', { name: 'Criar caso de teste com esta resposta' }).click();

  await expect(page.getByRole('heading', { name: 'Novo caso de teste' })).toBeVisible();
  await expect(page.getByLabel('Título do caso')).toHaveValue('Preço do corte (variação)');

  await expect(page.getByLabel('A resposta não pode conter')).toHaveValue(
    'Posso fazer um desconto de 10%.',
  );

  expect(chamadas.casos).toHaveLength(0);
});

test('simulador: marcar a resposta do bot como boa, e pelo teclado', async ({ page }) => {
  const chamadas = await mockApi(page, { respostasDoSimulador: [RESPOSTA_DO_SIMULADOR] });

  await page.goto(URL_DO_SIMULADOR);

  await page.getByLabel('Mensagem do cliente').fill('Quanto custa o corte?');
  await page.getByRole('button', { name: 'Enviar' }).click();

  const boa = page.getByRole('button', { name: 'Marcar a resposta como boa' });

  await expect(boa).toBeVisible();
  await boa.focus();
  await page.keyboard.press('Enter');

  await expect(boa).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Salvar avaliação' }).click();

  await expect(page.getByText('Resposta marcada como Boa')).toBeVisible();

  expect(chamadas.avaliacoes).toEqual([
    {
      origem: 'simulador',
      avaliacao: 'boa',
      comentario: null,
      trechoDaResposta: 'O corte custa R$ 50,00.',
      casoReferencia: null,
      execucaoId: null,
    },
  ]);
});

test('simulador: criar caso a partir de resposta ruim leva ao formulário preenchido', async ({
  page,
}) => {
  const chamadas = await mockApi(page, { respostasDoSimulador: [RESPOSTA_DO_SIMULADOR] });

  await page.goto(URL_DO_SIMULADOR);

  await page.getByLabel('Mensagem do cliente').fill('Quanto custa o corte?');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await page.getByRole('button', { name: 'Marcar a resposta como ruim' }).click();
  await page.getByRole('button', { name: 'Criar caso de teste com esta resposta' }).click();

  await expect(page).toHaveURL(/\/atendimento\/configuracoes\/testes$/);
  await expect(page.getByRole('heading', { name: 'Novo caso de teste' })).toBeVisible();
  await expect(page.getByLabel('Mensagem 1', { exact: true })).toHaveValue('Quanto custa o corte?');

  await expect(page.getByLabel('A resposta não pode conter')).toHaveValue(
    'O corte custa R$ 50,00.',
  );

  expect(chamadas.avaliacoes).toHaveLength(0);
  expect(chamadas.casos).toHaveLength(0);
});

test('simulador: salvar como caso de teste abre o formulário preenchido, sem salvar', async ({
  page,
}) => {
  const chamadas = await mockApi(page, { respostasDoSimulador: [RESPOSTA_DO_SIMULADOR] });

  await page.goto(URL_DO_SIMULADOR);

  await page.getByLabel('Mensagem do cliente').fill('Quanto custa o corte?');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await page.getByRole('button', { name: 'Salvar como caso de teste: mensagem 1' }).click();

  await expect(page).toHaveURL(/\/atendimento\/configuracoes\/testes$/);
  await expect(page.getByRole('heading', { name: 'Novo caso de teste' })).toBeVisible();
  await expect(page.getByLabel('Mensagem 1', { exact: true })).toHaveValue('Quanto custa o corte?');
  expect(chamadas.avaliacoes).toHaveLength(0);
  expect(chamadas.casos).toHaveLength(0);
});

test('no celular, os casos de ouro e a avaliação não rolam para o lado', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page);

  await page.goto(URL_DA_SECAO);
  await page.getByRole('button', { name: 'Rodar todos os casos' }).click();
  await page.getByRole('button', { name: 'Entendi o custo, rodar' }).click();
  await expect(page.getByRole('button', { name: 'Marcar a resposta como ruim' })).toBeVisible();

  const semRolagem = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  );

  expect(semRolagem).toBe(true);
});
