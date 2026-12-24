import { expect, test } from '@playwright/test';

const dono = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.ia'],
};
const ROTINA = {
  id: 'r1',
  titulo: 'Agendar avaliação',
  quandoUsar: 'Quando o cliente quiser marcar uma avaliação',
  passos: '1. Pergunte o melhor dia.\n2. Confirme o horário.',
  quandoTermina: null,
  aoTerminar: 'voltar_ao_fluxo',
  ferramentas: [],
  interativas: [],
  ativa: true,
  versao: 3,
};
const CATALOGO = {
  ferramentas: [
    {
      nome: 'etiquetar',
      titulo: 'Pôr etiqueta',
      tipoDeNo: 'crm_action',
      autonomiaMaxima: 'autonomo',
      autonomiaDoTenant: 'sombra',
      parametros: ['etiquetaId'],
    },
  ],
  funis: [],
  campos: [],
  etiquetas: [{ id: 'e1', nome: 'Interessado' }],
  filas: [],
  servicos: [],
  limites: {},
};
const GRAFO = {
  esquema: 1,
  nos: [
    {
      id: 'inicio',
      tipo: 'trigger',
      posicao: { x: 0, y: 0 },
      dados: { quandoUsar: ROTINA.quandoUsar },
    },
    {
      id: 'pergunta',
      tipo: 'question',
      posicao: { x: 0, y: 160 },
      dados: {
        texto: 'Qual o melhor dia?',
        campo: null,
        resposta: { tipo: 'livre', rotuloDoBotao: null, opcoes: [] },
      },
    },
  ],
  arestas: [{ id: 'a1', de: 'inicio', saida: 'padrao', para: 'pergunta' }],
  fim: { quandoTermina: null, aoTerminar: 'voltar_ao_fluxo' },
};
const BASE = '/atendimento/configuracao';
const URL_DO_FLUXO = '/atendimento/configuracoes/rotinas/r1/fluxo';

const falha = (status, codigo, extra = {}) => ({
  status,
  json: {
    statusCode: status,
    data: null,
    error: { code: 'ERRO', message: `falha ${codigo}`, details: { codigo, ...extra } },
  },
});

/** API em memória; `falhas[chave]` troca a próxima resposta daquela chamada. */
async function mockApi(
  page,
  {
    rascunho = null,
    publicado = null,
    falhas = {},
    temFluxo = false,
    rascunhoDosGatilhos = false,
  } = {},
) {
  const estado = { rascunho, publicado };
  const chamadas = [];
  const gatilhos = {
    funis: [
      {
        id: 'f1',
        nome: 'Vendas',
        tipo: 'vendas',
        etapas: [
          {
            chave: 'novo',
            nome: 'Novo',
            categoria: 'aberto',
            pararBot: false,
            rotinaId: null,
            rotinaIndisponivel: false,
          },
        ],
      },
    ],
    rotinas: [],
    ignorados: 0,
    versao: 2,
  };
  let gatilhosEmRascunho = rascunhoDosGatilhos
    ? { etapas: [], versaoBase: 2, revisao: 1, desatualizado: false }
    : null;

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const metodo = request.method();
    const corpo = ['POST', 'PUT'].includes(metodo) ? request.postDataJSON() : null;
    const curto = path.replace(BASE, '');
    let data = [];

    if (path.startsWith(BASE) && metodo !== 'GET' && curto !== '/rotinas/fluxo/previa') {
      chamadas.push([metodo, curto, corpo]);
    }

    const chave = `${metodo} ${curto}`;

    if (falhas[chave]) {
      const resposta = falhas[chave];

      delete falhas[chave];

      return route.fulfill(resposta);
    }

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user: dono };
    } else if (path === '/me') {
      data = dono;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (curto === '/rotinas') {
      data = { itens: [{ ...ROTINA, temFluxo }], limites: {} };
    } else if (curto === '/rotinas/catalogo-do-fluxo') {
      data = CATALOGO;
    } else if (curto === '/rotinas/fluxo/previa') {
      const erros = corpo.grafo.nos
        .filter((no) => no.tipo === 'question' && !no.dados.texto.trim())
        .map((no) => ({
          codigo: 'texto',
          mensagem: 'Escreva a pergunta.',
          noId: no.id,
          arestaId: null,
          campo: 'texto',
        }));

      data = { valido: !erros.length, erros, pendencias: [], avisos: [], conteudo: null };
    } else if (curto === '/rotinas/r1/converter') {
      data = {
        grafo: GRAFO,
        origem: corpo.modo,
        motivo: null,
        avisos: [],
        custoCentavos: null,
      };
    } else if (curto === '/rotinas/r1/rascunho' && metodo === 'GET') {
      data = {
        rotina: ROTINA,
        publicado: { grafo: estado.publicado },
        rascunho: estado.rascunho,
      };
    } else if (curto === '/rotinas/r1/rascunho' && metodo === 'PUT') {
      estado.rascunho = {
        grafo: corpo.grafo ?? null,
        conteudo: corpo.conteudo ?? {},
        versaoBase: 3,
        revisao: corpo.revisao + 1,
        desatualizado: false,
        pendencias: [],
        avisos: [{ codigo: 'w', mensagem: 'Sem passagem para pessoa.', noId: null }],
        atualizadoEm: '2026-12-22T12:00:00.000Z',
        atualizadoPor: { id: 'u1', nome: 'Maria Silva' },
      };

      data = estado.rascunho;
    } else if (curto === '/rotinas/r1/rascunho') {
      estado.rascunho = null;
      data = { removido: true };
    } else if (curto === '/rotinas/r1/publicar') {
      data = { rotina: ROTINA, conferencia: {}, precisaRodarTestes: true };
    } else if (curto === '/gatilhos-de-etapa') {
      data = gatilhos;
    } else if (curto === '/gatilhos-de-etapa/rascunho') {
      data = { rascunho: gatilhosEmRascunho };
    } else if (curto === '/gatilhos-de-etapa/publicar') {
      gatilhosEmRascunho = null;
      data = { gatilhos, conferencia: {}, precisaRodarTestes: true };
    }

    return route.fulfill({ json: { statusCode: 200, data } });
  });

  return { chamadas };
}

const passo = (page, id) => page.locator(`[data-passo="${id}"]`);

test('abre pela lista, monta o desenho, salva e descarta o rascunho', async ({ page }) => {
  const { chamadas } = await mockApi(page);

  await page.goto('/atendimento/configuracoes/rotinas');
  await page.getByRole('button', { name: 'Ações da rotina Agendar avaliação' }).click();
  await page.getByRole('menuitem', { name: 'Editar' }).click();
  await page.locator('summary', { hasText: 'Avançado' }).click();
  await page.getByRole('button', { name: 'Ver como desenho' }).click();

  await expect(page).toHaveURL(new RegExp(`${URL_DO_FLUXO}$`));
  await expect(page.getByText('Esta rotina ainda não tem um desenho')).toBeVisible();
  await expect(page.getByText(/ao publicar, o bot passa a seguir/)).toBeVisible();

  await page.getByRole('button', { name: 'Montar o desenho a partir do texto' }).click();
  await expect(page.locator('.react-flow__node')).toHaveCount(2);
  await expect(page.locator('.react-flow__edge')).toHaveCount(1);

  await page.getByRole('button', { name: 'Salvar rascunho' }).click();
  await expect(page.getByText('Rascunho salvo.', { exact: true })).toBeVisible();

  expect(chamadas.at(-1)).toEqual([
    'PUT',
    '/rotinas/r1/rascunho',
    { grafo: GRAFO, revisao: 0, versaoLida: 3 },
  ]);

  await page.getByRole('button', { name: 'Descartar rascunho' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Descartar rascunho' }).click();
  await expect(page.getByText('Esta rotina ainda não tem um desenho')).toBeVisible();
  expect(chamadas.at(-1).slice(0, 2)).toEqual(['DELETE', '/rotinas/r1/rascunho']);
});

test('edita, mostra o erro no nó e publica confirmando os avisos', async ({ page }) => {
  const falhas = {
    'POST /rotinas/r1/publicar': falha(409, 'AVISOS_NAO_CONFIRMADOS', {
      bloqueios: 0,
      avisos: 1,
      inconsistencias: [{ regra: 'x', severidade: 'avisa', oQue: 'Duas rotinas parecidas.' }],
    }),
  };
  const { chamadas } = await mockApi(page, { publicado: GRAFO, falhas });

  await page.goto(URL_DO_FLUXO);
  await page.locator('.react-flow__node', { hasText: '2. Pergunta' }).click();

  const painel = page.getByRole('region', { name: 'Passo selecionado' });

  await painel.getByLabel('Texto da pergunta').fill('');
  await expect(painel.getByText('Escreva a pergunta.')).toBeVisible();
  await expect(page.locator('.react-flow__node', { hasText: 'Com erro' })).toHaveCount(1);

  await painel.getByLabel('Texto da pergunta').fill('Que dia prefere?');
  await expect(page.getByText('Escreva a pergunta.')).toHaveCount(0);

  await painel.getByLabel('Como o cliente responde').selectOption('botoes');
  await painel.getByLabel('Botão ou item 1').fill('Segunda');

  await page.getByRole('button', { name: 'Publicar', exact: true }).click();

  // Sem o que está saindo: a confirmação dos avisos entra enquanto a anterior fecha.
  const dialogo = page.locator('[role=alertdialog]:not([data-closing])');

  await expect(dialogo).toContainText('o bot muda na hora');
  await expect(dialogo).toContainText('Sem passagem para pessoa.');
  await dialogo.getByRole('button', { name: 'Publicar com avisos' }).click();
  await expect(dialogo).toContainText('Duas rotinas parecidas.');
  expect(chamadas.at(-1)[2].confirmarAvisos).toBe(false);
  await dialogo.getByRole('button', { name: 'Publicar com avisos' }).click();

  await expect(page.getByText(/Rotina publicada/)).toBeVisible();

  await expect(page.getByRole('link', { name: 'Ir para Testes salvos' })).toHaveAttribute(
    'href',
    '/atendimento/configuracoes/testes',
  );

  expect(chamadas.at(-1)).toEqual([
    'POST',
    '/rotinas/r1/publicar',
    { revisao: 1, confirmarAvisos: true },
  ]);
});

test('409 ao salvar pede para recarregar; 400 marca o passo', async ({ page }) => {
  const falhas = {
    'PUT /rotinas/r1/rascunho': falha(409, 'RASCUNHO_DESATUALIZADO'),
  };

  await mockApi(page, { publicado: GRAFO, falhas });
  await page.goto(URL_DO_FLUXO);
  await page.getByRole('button', { name: /Editar 2\. Pergunta/ }).click();
  await page.getByLabel('Texto da pergunta').fill('Outra');
  await page.getByRole('button', { name: 'Salvar rascunho' }).click();

  await expect(
    page.getByText('Outra pessoa salvou este rascunho.', { exact: false }),
  ).toBeVisible();

  falhas['PUT /rotinas/r1/rascunho'] = falha(400, 'FLUXO_INVALIDO', {
    erros: [{ codigo: 'x', mensagem: 'Pergunta recusada.', noId: 'pergunta', arestaId: null }],
  });

  await page.getByRole('button', { name: 'Salvar rascunho' }).click();
  await expect(passo(page, 'pergunta').getByText('Pergunta recusada.')).toBeVisible();

  falhas['PUT /rotinas/r1/rascunho'] = falha(409, 'versao_desatualizada');
  await page.getByRole('button', { name: 'Salvar rascunho' }).click();
  await page.getByRole('button', { name: 'Recarregar' }).click();
  await expect(page.getByLabel('Texto da pergunta')).toHaveCount(0);
});

test('só com o teclado: adiciona um passo e liga pelo "Vai para"', async ({ page }) => {
  const { chamadas } = await mockApi(page, { publicado: GRAFO });

  await page.goto(URL_DO_FLUXO);
  await page.getByRole('button', { name: 'Adicionar passo' }).waitFor();
  await page.getByLabel('Tipo do passo novo').selectOption('human_handoff');
  await page.getByRole('button', { name: 'Adicionar passo' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.react-flow__node')).toHaveCount(3);

  const vaiPara = page.getByLabel('Vai para (Depois) do passo 2. Pergunta');

  await vaiPara.focus();
  await page.keyboard.press('ArrowDown');
  await expect(vaiPara).toHaveValue('passo_1');
  await page.getByRole('button', { name: 'Salvar rascunho' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Rascunho salvo.', { exact: true })).toBeVisible();

  expect(chamadas.at(-1)[2].grafo.arestas).toContainEqual({
    id: 'a_1',
    de: 'pergunta',
    saida: 'padrao',
    para: 'passo_1',
  });
});

test('390 px: desenho só leitura, lista editável e sem rolagem lateral', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page, { publicado: GRAFO });
  await page.goto(URL_DO_FLUXO);

  await expect(page.getByText(/No celular o desenho é só para ver/)).toBeVisible();
  await expect(page.locator('.react-flow__node').first()).not.toHaveClass(/\bdraggable\b/);
  await expect(page.getByLabel('Vai para (Depois) do passo 2. Pergunta')).toBeVisible();

  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

  expect(sobra).toBeLessThanOrEqual(0);
});

test('rotina com desenho: "Editar" abre o texto e só o apaga com confirmação', async ({ page }) => {
  const { chamadas } = await mockApi(page, { publicado: GRAFO, temFluxo: true });

  await page.goto('/atendimento/configuracoes/rotinas');
  await page.getByRole('button', { name: 'Ações da rotina Agendar avaliação' }).click();
  await page.getByRole('menuitem', { name: 'Editar', exact: true }).click();
  await page.getByLabel('Nome da rotina').fill('Agendar visita');

  for (let i = 0; i < 3; i += 1) {
    await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  }

  await page.getByRole('button', { name: 'Salvar rotina' }).click();

  const confirmacao = page.getByRole('alertdialog');

  await expect(confirmacao).toContainText('Salvar o texto e apagar o desenho?');
  expect(chamadas.filter(([metodo]) => metodo === 'PUT')).toHaveLength(0);

  await confirmacao.getByRole('button', { name: 'Salvar e apagar o desenho' }).click();
  await expect.poll(() => chamadas.filter(([metodo]) => metodo === 'PUT').length).toBe(1);
});

test('o desenho abre pelo menu da rotina, em "Desenho (avançado)"', async ({ page }) => {
  await mockApi(page, { temFluxo: true });

  await page.goto('/atendimento/configuracoes/rotinas');
  await page.getByRole('button', { name: 'Ações da rotina Agendar avaliação' }).click();
  await page.getByRole('menuitem', { name: 'Desenho (avançado)' }).click();

  await expect(page).toHaveURL(new RegExp(`${URL_DO_FLUXO}$`));
});

test('gatilhos de etapa: publica um rascunho antigo; a tela não cria outro', async ({ page }) => {
  const { chamadas } = await mockApi(page, { rascunhoDosGatilhos: true });

  await page.goto('/atendimento/configuracoes/etapas');
  await expect(page.getByText('Há um rascunho das etapas', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Salvar como rascunho' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Publicar rascunho' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Publicar agora' }).click();
  await expect(page.getByText(/Etapas publicadas/)).toBeVisible();

  expect(chamadas).toEqual([
    ['POST', '/gatilhos-de-etapa/publicar', { revisao: 1, confirmarAvisos: false }],
  ]);
});
