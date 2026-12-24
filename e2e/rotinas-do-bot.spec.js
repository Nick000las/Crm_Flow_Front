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
const operador = { ...dono, id: 'u2', nome: 'Caio', role: 'OPERADOR' };
const LIMITES = {
  rotinas: 30,
  ativas: 10,
  titulo: 80,
  quandoUsar: 300,
  passos: 4000,
  quandoTermina: 300,
  ferramentas: 10,
  tituloMinimo: 3,
  quandoUsarMinimo: 10,
  passosMinimo: 20,
};
const FERRAMENTA = {
  nome: 'mover_etapa',
  titulo: 'Mover o negócio de etapa',
  descricao: 'Texto para o modelo.',
  modulo: 'crm',
  feature: 'crm.acoes',
  acaoC2: 'x',
  reversivel: true,
  autonomiaPadrao: 'sombra',
  autonomiaMaxima: 'autonomo',
  autonomia: 'sombra',
};
const ETIQUETAR = {
  ...FERRAMENTA,
  nome: 'etiquetar',
  titulo: 'Pôr etiqueta na conversa',
  descricao: 'Texto para o modelo.',
  modulo: 'atendimento',
  feature: 'atendimento.inbox',
  autonomiaMaxima: 'autonomo',
};
const BASE = '/atendimento/configuracao';
const MODELOS = [
  {
    chave: 'recomendar_produto',
    titulo: 'Recomendar produto',
    quandoUsar: 'quando o cliente pedir uma indicação ou não souber o que escolher',
    passos: '1. Pergunte a necessidade do cliente.\n2. Recomende de um a três itens do catálogo.',
    quandoTermina: 'quando o cliente escolher uma opção ou pedir a equipe',
    aoTerminar: 'voltar_ao_fluxo',
    ferramentas: [{ nome: 'etiquetar', autonomia: 'sombra' }],
    explicacao: 'O bot descobre a necessidade e indica de um a três produtos do catálogo.',
    ajustes: ['Cadastre seus produtos no catálogo.', 'Troque as perguntas pelas suas.'],
  },
  {
    chave: 'responder_objecoes',
    titulo: 'Responder objeções',
    quandoUsar: 'quando o cliente disser que está caro, que o prazo é longo ou que vai pensar',
    passos:
      '1. Acolha a dúvida.\n2. Descubra o motivo.\n3. Responda só com o que a empresa informou.',
    quandoTermina: 'quando a dúvida for esclarecida',
    aoTerminar: 'voltar_ao_fluxo',
    ferramentas: [],
    explicacao: 'O bot acolhe a objeção e responde só com o que a empresa informou.',
    ajustes: ['Preencha prazo e garantia na base de conhecimento.'],
  },
];

function rotinaPronta(extra = {}) {
  return {
    id: 'r1',
    titulo: 'Agendar avaliação',
    quandoUsar: 'Quando o cliente quiser marcar uma avaliação',
    passos: '1. Pergunte o melhor dia.\n2. Confirme o horário.',
    quandoTermina: null,
    aoTerminar: 'voltar_ao_fluxo',
    ferramentas: [],
    ativa: false,
    versao: 1,
    criadaEm: '2026-12-01T10:00:00.000Z',
    atualizadaEm: '2026-12-01T10:00:00.000Z',
    atualizadoPor: { id: 'u1', nome: 'Maria Silva' },
    ...extra,
  };
}

function conflito(codigo, message, fields) {
  return {
    status: 409,
    json: {
      statusCode: 409,
      data: null,
      error: { code: 'RESOURCE_CONFLICT', message, details: { codigo }, fields },
      requestId: 'req-409',
    },
  };
}

/**
 * API em memória com o contrato de `/atendimento/configuracao/rotinas`. `falhas` troca a próxima
 * resposta de uma chamada (`'POST'`, `'ativa'`) por um erro.
 */
async function mockApi(page, { user = dono, rotinas = [], catalogo = [], falhas = {} } = {}) {
  const estado = { rotinas: [...rotinas], proximo: 0 };
  const chamadas = [];

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const metodo = request.method();
    const casa = path.match(
      /^\/atendimento\/configuracao\/rotinas(?:\/([^/]+))?(?:\/(ativa|versoes))?$/,
    );
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === `${BASE}/rotinas/modelos`) {
      if (falhas.modelos) {
        const falha = falhas.modelos;

        delete falhas.modelos;

        return route.fulfill(falha);
      }

      data = { itens: MODELOS };
    } else if (path === `${BASE}/ferramentas`) {
      data = { itens: catalogo };
    } else if (casa) {
      const [, id, sufixo] = casa;
      const corpo = metodo === 'GET' || metodo === 'DELETE' ? null : request.postDataJSON();
      let chave = metodo;

      if (sufixo === 'ativa') {
        chave = 'ativa';
      } else if (id === 'previa') {
        chave = 'previa';
      }

      const achada = estado.rotinas.find((item) => item.id === id);

      if (metodo !== 'GET') {
        chamadas.push([metodo, path.replace(BASE, ''), corpo]);
      }

      if (falhas[chave]) {
        const falha = falhas[chave];

        delete falhas[chave];

        return route.fulfill(falha);
      }

      if (id === 'previa') {
        data = {
          lista: `- ${corpo.titulo}: ${corpo.quandoUsar}`,
          detalhe: `Rotina "${corpo.titulo}"\n${corpo.passos}`,
          tokensEstimados: { lista: 12, detalhe: 48 },
          ferramentas: corpo.ferramentas.map((item) => ({
            nome: item.nome,
            descricao: FERRAMENTA.descricao,
            autonomiaDoTenant: 'sombra',
            autonomiaNaRotina: item.autonomia,
            autonomiaEfetiva: 'sombra',
            disponivel: true,
          })),
        };
      } else if (sufixo === 'versoes') {
        data = {
          itens: [
            {
              versao: 1,
              acao: 'criada',
              titulo: achada.titulo,
              ativa: false,
              por: { id: 'u1', nome: 'Maria Silva' },
              em: '2026-12-01T10:00:00.000Z',
            },
          ],
        };
      } else if (metodo === 'POST') {
        estado.proximo += 1;
        data = rotinaPronta({ ...corpo, id: `n${estado.proximo}`, ativa: false, versao: 1 });
        estado.rotinas.push(data);
      } else if (sufixo === 'ativa') {
        data = Object.assign(achada, { ativa: corpo.ativa, versao: achada.versao + 1 });
      } else if (metodo === 'PUT') {
        const { versao, ...resto } = corpo;

        data = Object.assign(achada, resto, { versao: versao + 1 });
      } else if (metodo === 'DELETE') {
        estado.rotinas.splice(estado.rotinas.indexOf(achada), 1);
        data = { id, removida: true };
      } else {
        data = { itens: estado.rotinas, limites: LIMITES };
      }
    }

    await route.fulfill({ json: data });
  });

  return { chamadas, estado };
}

async function avancar(page, vezes = 1) {
  for (let i = 0; i < vezes; i += 1) {
    await page.getByRole('button', { name: 'Continuar' }).click();
  }
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
});

test('estado vazio oferece os dois exemplos prontos e o assistente cria a rotina desativada', async ({
  page,
}) => {
  const { chamadas } = await mockApi(page, { catalogo: [ETIQUETAR] });

  await page.goto('/atendimento/configuracoes/rotinas');

  await expect(page.getByText('Você ainda não tem rotinas')).toBeVisible();

  const exemplos = page.getByRole('region', { name: 'Exemplos prontos' });

  await expect(exemplos).toContainText('Recomendar produto');
  await expect(exemplos).toContainText('Responder objeções');
  // Usar o exemplo só preenche o formulário: nada foi gravado.
  expect(chamadas).toEqual([]);

  await page.getByRole('button', { name: 'Usar este exemplo: Recomendar produto' }).click();

  // Passo extra: o que o exemplo faz e o que ajustar.
  await expect(
    page.getByRole('heading', { name: 'Sobre o exemplo "Recomendar produto"' }),
  ).toBeVisible();

  await expect(
    page.getByText(/descobre a necessidade e indica de um a três produtos/),
  ).toBeVisible();

  await expect(page.getByText('Cadastre seus produtos no catálogo.')).toBeVisible();
  await expect(page.getByText('Passo 1 de 5', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Nome da rotina')).toBeHidden();
  expect(chamadas).toEqual([]);

  await page.getByRole('button', { name: 'Entendi, ver o formulário' }).click();

  // Passo 1 preenchido pelo exemplo, com contador.
  await expect(page.getByLabel('Nome da rotina')).toHaveValue('Recomendar produto');
  await expect(page.getByText('18 de 80 caracteres')).toBeVisible();
  await expect(page.getByText(/Exemplo preenchido/)).toBeVisible();
  await avancar(page);

  // Passo 2: passo a passo; as opções avançadas já nascem abertas porque o exemplo as preenche.
  await expect(page.getByLabel('Passo a passo')).toHaveValue(/Pergunte a necessidade/);

  await expect(page.getByLabel('Quando a rotina termina (opcional)')).toHaveValue(
    'quando o cliente escolher uma opção ou pedir a equipe',
  );

  await avancar(page);

  // Passo 3: a ferramenta sugerida pelo exemplo já vem marcada, pedindo a aprovação do dono.
  await expect(page.getByRole('checkbox', { name: 'Pôr etiqueta na conversa' })).toBeChecked();
  await avancar(page);

  // Passo 4: prévia do que o bot recebe, sem termos técnicos.
  await expect(page.locator('[data-resumo-da-rotina]')).toContainText('Recomendar produto');
  await expect(page.getByText('O que o bot vê em toda mensagem')).toBeHidden();
  await page.getByText('Ver detalhes técnicos').click();
  await expect(page.getByText('O que o bot vê em toda mensagem')).toBeVisible();
  await expect(page.getByText('Cerca de 12 tokens')).toBeVisible();
  await expect(page.getByText('Cerca de 48 tokens')).toBeVisible();

  await page.getByRole('button', { name: 'Salvar desativada' }).click();

  await expect(
    page.getByText(/Rotina "Recomendar produto" salva\. Ela está desativada/),
  ).toBeVisible();

  await expect(
    page.getByRole('switch', { name: 'Rotina Recomendar produto ativa' }),
  ).not.toBeChecked();

  expect(chamadas.map(([metodo, caminho]) => `${metodo} ${caminho}`)).toEqual([
    'POST /rotinas/previa',
    'POST /rotinas',
  ]);

  // Nunca ativa sozinho: a rotina foi criada e continua desativada; sem chamada de ativar.
  expect(chamadas[1][2]).toEqual({
    titulo: 'Recomendar produto',
    quandoUsar: 'quando o cliente pedir uma indicação ou não souber o que escolher',
    passos: expect.stringContaining('Pergunte a necessidade do cliente'),
    quandoTermina: 'quando o cliente escolher uma opção ou pedir a equipe',
    aoTerminar: 'voltar_ao_fluxo',
    ferramentas: [{ nome: 'etiquetar', autonomia: 'sombra' }],
    interativas: [],
  });
});

test('o segundo exemplo abre com a explicação própria e o dono volta ao passo anterior', async ({
  page,
}) => {
  await mockApi(page);

  await page.goto('/atendimento/configuracoes/rotinas');
  await page.getByRole('button', { name: 'Usar este exemplo: Responder objeções' }).click();

  await expect(
    page.getByText(/acolhe a objeção e responde só com o que a empresa informou/),
  ).toBeVisible();

  await expect(page.getByText('Preencha prazo e garantia na base de conhecimento.')).toBeVisible();

  await page.getByRole('button', { name: 'Entendi, ver o formulário' }).click();
  await expect(page.getByLabel('Nome da rotina')).toHaveValue('Responder objeções');

  // Voltar do passo 1 reabre a explicação.
  await page.getByRole('button', { name: 'Voltar', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Sobre o exemplo/ })).toBeVisible();
});

test('com rotinas na lista os exemplos ficam a um clique; falha ao carregar não trava o "começar do zero"', async ({
  page,
}) => {
  await mockApi(page, {
    rotinas: [rotinaPronta()],
    falhas: {
      modelos: {
        status: 404,
        json: { statusCode: 404, data: null, error: { code: 'NOT_FOUND', message: 'x' } },
      },
    },
  });

  await page.goto('/atendimento/configuracoes/rotinas');
  await expect(page.getByText('Agendar avaliação', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Ver exemplos prontos' }).click();
  await expect(page.getByText(/Não foi possível carregar os exemplos prontos/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nova rotina' })).toBeEnabled();
});

test('escolhe ferramentas com a autonomia do dono à vista e a da rotina', async ({ page }) => {
  const { chamadas } = await mockApi(page, { catalogo: [FERRAMENTA] });

  await page.goto('/atendimento/configuracoes/rotinas');
  await page.getByRole('button', { name: 'Começar do zero' }).click();

  await page.getByLabel('Nome da rotina').fill('Mudar de etapa');

  await page
    .getByLabel('Quando o bot deve usar esta rotina')
    .fill('Quando o cliente confirmar a compra');

  await avancar(page);
  await page.getByLabel('Passo a passo').fill('1. Confirme a compra.\n2. Mova o negócio.');

  // Opções avançadas recolhidas até o dono querer mexer nelas.
  await expect(page.getByLabel('Quando a rotina termina (opcional)')).toBeHidden();
  await page.getByRole('button', { name: 'Opções avançadas' }).click();
  await expect(page.getByLabel('Quando a rotina termina (opcional)')).toBeVisible();
  await avancar(page);

  await expect(page.getByText(/Vale sempre o limite que você definiu/)).toBeVisible();

  await expect(
    page.getByText(/tudo o que o bot escreve ou muda passa pela aprovação da equipe/),
  ).toBeVisible();

  await expect(page.getByText('Você liberou: Pede minha aprovação')).toBeVisible();

  await page.getByRole('checkbox', { name: 'Mover o negócio de etapa' }).click();

  // Sem modo automático, a rotina não oferece "Faz sozinho".
  await expect(page.getByLabel('Nesta rotina').getByRole('option')).toHaveText([
    'Pede minha aprovação',
  ]);

  await expect(page.getByText('Na prática: Pede minha aprovação')).toBeVisible();
  await avancar(page);

  await expect(page.locator('[data-resumo-da-rotina]')).toContainText('O que pode fazer');
  await page.getByRole('button', { name: 'Salvar desativada' }).click();
  await expect(page.getByText(/Rotina "Mudar de etapa" salva/)).toBeVisible();

  expect(chamadas[1][2].ferramentas).toEqual([{ nome: 'mover_etapa', autonomia: 'sombra' }]);
});

async function preencherRotinaNova(page) {
  await page.goto('/atendimento/configuracoes/rotinas');
  await page.getByRole('button', { name: 'Nova rotina' }).click();
  await page.getByLabel('Nome da rotina').fill('Tirar dúvidas');
  await page.getByLabel('Quando o bot deve usar esta rotina').fill('Quando o cliente perguntar');
  await avancar(page);
  await page.getByLabel('Passo a passo').fill('1. Responda a pergunta do cliente.');
  await avancar(page, 2);
}

test('"Salvar e ativar" cria e já ativa a rotina', async ({ page }) => {
  const { chamadas } = await mockApi(page, { rotinas: [rotinaPronta()] });

  await preencherRotinaNova(page);
  await page.getByRole('button', { name: 'Salvar e ativar' }).click();

  await expect(page.getByText(/Rotina "Tirar dúvidas" salva e ativada/)).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Rotina Tirar dúvidas ativa' })).toBeChecked();
  expect(chamadas.at(-1)[2]).toMatchObject({ ativa: true });
});

test('salvou mas não ativou: a lista diz o motivo e a rotina não se perde', async ({ page }) => {
  await mockApi(page, {
    rotinas: [rotinaPronta()],
    falhas: { ativa: conflito('limite_de_ativas', 'Já há 10 rotinas ativas.') },
  });

  await preencherRotinaNova(page);
  await page.getByRole('button', { name: 'Salvar e ativar' }).click();

  await expect(
    page.getByText(/A rotina "Tirar dúvidas" foi salva, mas não foi ativada\./),
  ).toBeVisible();

  await expect(page.getByRole('switch', { name: 'Rotina Tirar dúvidas ativa' })).not.toBeChecked();
});

test('edita uma rotina com a versão atual e vê o histórico recolhido', async ({ page }) => {
  const { chamadas } = await mockApi(page, { rotinas: [rotinaPronta({ versao: 3 })] });

  await page.goto('/atendimento/configuracoes/rotinas');
  await expect(page.getByText('Agendar avaliação', { exact: true })).toBeVisible();
  await expect(page.getByText('Só conversa', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Ações da rotina Agendar avaliação' }).click();
  await page.getByRole('menuitem', { name: 'Histórico' }).click();
  await expect(page.getByText(/Versão 1 · Criada por Maria Silva/)).toBeVisible();

  await page.getByRole('button', { name: 'Ações da rotina Agendar avaliação' }).click();
  await page.getByRole('menuitem', { name: 'Editar' }).click();
  await expect(page.getByLabel('Nome da rotina')).toHaveValue('Agendar avaliação');
  await page.getByLabel('Nome da rotina').fill('Agendar visita');
  await avancar(page, 3);
  await page.getByRole('button', { name: 'Salvar rotina' }).click();

  await expect(page.getByText('Rotina "Agendar visita" atualizada.')).toBeVisible();

  const put = chamadas.find(([metodo]) => metodo === 'PUT');

  expect(put[1]).toBe('/rotinas/r1');
  expect(put[2]).toMatchObject({ titulo: 'Agendar visita', versao: 3, quandoTermina: null });
});

test('ativa e desativa com desfazer, sem pedir confirmação', async ({ page }) => {
  const { chamadas } = await mockApi(page, { rotinas: [rotinaPronta()] });

  await page.goto('/atendimento/configuracoes/rotinas');

  const chave = page.getByRole('switch', { name: 'Rotina Agendar avaliação ativa' });

  await chave.click();

  await expect(
    page.getByText('Rotina "Agendar avaliação" ativada. O bot já pode usá-la.'),
  ).toBeVisible();

  await expect(chave).toBeChecked();

  await page.getByRole('button', { name: 'Desfazer' }).click();

  await expect(
    page.getByText('Pronto, a rotina "Agendar avaliação" voltou ao que era.'),
  ).toBeVisible();

  await expect(chave).not.toBeChecked();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);

  expect(chamadas).toEqual([
    ['PUT', '/rotinas/r1/ativa', { ativa: true }],
    ['PUT', '/rotinas/r1/ativa', { ativa: false }],
  ]);
});

test('excluir pede confirmação e cancelar não chama o back', async ({ page }) => {
  const { chamadas } = await mockApi(page, { rotinas: [rotinaPronta()] });

  await page.goto('/atendimento/configuracoes/rotinas');
  await page.getByRole('button', { name: 'Ações da rotina Agendar avaliação' }).click();
  await page.getByRole('menuitem', { name: 'Excluir' }).click();

  const dialogo = page.getByRole('alertdialog');

  await expect(dialogo.getByText(/Isso não tem como desfazer/)).toBeVisible();
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  expect(chamadas).toEqual([]);

  await page.getByRole('button', { name: 'Ações da rotina Agendar avaliação' }).click();
  await page.getByRole('menuitem', { name: 'Excluir' }).click();
  await page.getByRole('button', { name: 'Excluir rotina' }).click();

  await expect(page.getByText('Rotina "Agendar avaliação" excluída.')).toBeVisible();
  await expect(page.getByText('Você ainda não tem rotinas')).toBeVisible();
  expect(chamadas).toEqual([['DELETE', '/rotinas/r1', null]]);
});

test('campo curto ou longo demais mostra erro que ensina, leva o foco e não chama o back', async ({
  page,
}) => {
  const { chamadas } = await mockApi(page);

  await page.goto('/atendimento/configuracoes/rotinas');
  await page.getByRole('button', { name: 'Começar do zero' }).click();

  await page.getByLabel('Nome da rotina').fill('ab');
  await page.getByLabel('Quando o bot deve usar esta rotina').fill('curto');
  await avancar(page);

  await expect(page.getByText(/Dê um nome à rotina, com pelo menos 3 caracteres/)).toBeVisible();

  await expect(
    page.getByText(/Diga quando o bot deve usar esta rotina, com pelo menos 10 caracteres/),
  ).toBeVisible();

  await expect(page.getByLabel('Nome da rotina')).toBeFocused();
  await expect(page.getByLabel('Nome da rotina')).toHaveAttribute('aria-invalid', 'true');

  await page.getByLabel('Nome da rotina').fill('a'.repeat(81));
  await expect(page.getByText('81 de 80 caracteres')).toBeVisible();
  await avancar(page);
  await expect(page.getByText('Use um nome mais curto, com até 80 caracteres.')).toBeVisible();

  await page.getByLabel('Nome da rotina').fill('Rotina válida');
  await page.getByLabel('Quando o bot deve usar esta rotina').fill('Quando o cliente pedir algo');
  await avancar(page);

  await avancar(page);

  await expect(
    page.getByText(/Escreva o passo a passo com pelo menos 20 caracteres/),
  ).toBeVisible();

  await expect(page.getByLabel('Passo a passo')).toBeFocused();

  expect(chamadas).toEqual([]);
});

test('erros do back vão para o campo certo e os 409 dizem o que fazer', async ({ page }) => {
  const { chamadas } = await mockApi(page, {
    rotinas: [rotinaPronta()],
    falhas: {
      POST: conflito('titulo_repetido', 'Já existe uma rotina com este título', {
        titulo: ['Já existe uma rotina com este título'],
      }),
    },
  });

  await page.goto('/atendimento/configuracoes/rotinas');
  await page.getByRole('button', { name: 'Nova rotina' }).click();
  await page.getByLabel('Nome da rotina').fill('Agendar avaliação');

  await page
    .getByLabel('Quando o bot deve usar esta rotina')
    .fill('Quando o cliente quiser marcar');

  await avancar(page);
  await page.getByLabel('Passo a passo').fill('1. Pergunte o melhor dia.\n2. Confirme.');
  await avancar(page, 2);
  await page.getByRole('button', { name: 'Salvar desativada' }).click();

  // Volta ao passo 1 com o erro no campo do nome e o foco nele.
  await expect(page.getByText('Já existe uma rotina com este título')).toBeVisible();
  await expect(page.getByLabel('Nome da rotina')).toBeFocused();

  expect(
    chamadas.filter(([metodo, caminho]) => metodo === 'POST' && caminho === '/rotinas'),
  ).toHaveLength(1);
});

test('limite de rotinas e de ativas mostram a mensagem que diz o que fazer', async ({ page }) => {
  await mockApi(page, {
    rotinas: [rotinaPronta()],
    falhas: {
      POST: conflito('limite_de_rotinas', 'Você chegou a 30 rotinas.'),
      ativa: conflito('limite_de_ativas', 'Já há 10 rotinas ativas.'),
    },
  });

  await page.goto('/atendimento/configuracoes/rotinas');

  await page.getByRole('switch', { name: 'Rotina Agendar avaliação ativa' }).click();

  await expect(
    page.getByText('Já há 10 rotinas ativas. Desative uma para ativar esta.'),
  ).toBeVisible();

  await expect(
    page.getByRole('switch', { name: 'Rotina Agendar avaliação ativa' }),
  ).not.toBeChecked();

  await page.getByRole('button', { name: 'Nova rotina' }).click();
  await page.getByLabel('Nome da rotina').fill('Outra rotina');
  await page.getByLabel('Quando o bot deve usar esta rotina').fill('Quando o cliente perguntar');
  await avancar(page);
  await page.getByLabel('Passo a passo').fill('1. Responda a pergunta do cliente.');
  await avancar(page, 2);
  await page.getByRole('button', { name: 'Salvar desativada' }).click();

  await expect(
    page.getByText('Você chegou a 30 rotinas. Exclua uma que não usa para criar outra.'),
  ).toBeVisible();

  // O texto digitado continua lá.
  await page.getByRole('button', { name: 'Voltar', exact: true }).click();
  await page.getByRole('button', { name: 'Voltar', exact: true }).click();
  await page.getByRole('button', { name: 'Voltar', exact: true }).click();
  await expect(page.getByLabel('Nome da rotina')).toHaveValue('Outra rotina');
});

test('erro ao carregar ensina e deixa tentar de novo', async ({ page }) => {
  let falhar = true;

  await mockApi(page);

  await page.route('**/api/atendimento/configuracao/rotinas', async (route) => {
    if (falhar) {
      return route.fulfill({
        status: 500,
        json: { statusCode: 500, data: null, error: { code: 'INTERNAL', message: 'x' } },
      });
    }

    return route.fallback();
  });

  await page.goto('/atendimento/configuracoes/rotinas');

  await expect(page.getByText('Não foi possível carregar as rotinas')).toBeVisible({
    timeout: 20000,
  });

  await expect(page.getByText('Suas rotinas continuam salvas')).toBeVisible();

  falhar = false;
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByText('Você ainda não tem rotinas')).toBeVisible();
});

test('o operador não chega às rotinas: a área é só do dono e nenhuma rotina é pedida', async ({
  page,
}) => {
  let chamouRotinas = false;

  await mockApi(page, { user: operador, rotinas: [rotinaPronta()] });

  page.on('request', (request) => {
    if (request.url().includes('/atendimento/configuracao/')) {
      chamouRotinas = true;
    }
  });

  await page.goto('/atendimento/configuracoes/rotinas');
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText('Agendar avaliação')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Nova rotina' })).toHaveCount(0);
  expect(chamouRotinas).toBe(false);
});

test('o dono vê a seção Rotinas no menu das configurações', async ({ page }) => {
  await mockApi(page, { rotinas: [rotinaPronta()] });

  await page.goto('/atendimento/configuracoes/rotinas');

  await expect(page.getByRole('link', { name: 'Rotinas' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { name: 'Rotinas', exact: true })).toBeVisible();
  await expect(page.getByText('Agendar avaliação', { exact: true })).toBeVisible();
});

/** Cria uma rotina nova e chega ao passo a passo, onde mora o bloco "Botões ou lista". */
async function irAoPassoAPasso(page) {
  await page.goto('/atendimento/configuracoes/rotinas');
  await page.getByRole('button', { name: 'Começar do zero' }).click();
  await page.getByLabel('Nome da rotina').fill('Escolher plano');

  await page
    .getByLabel('Quando o bot deve usar esta rotina')
    .fill('Quando o cliente quiser um plano');

  await avancar(page);
  await page.getByLabel('Passo a passo').fill('1. Pergunte o objetivo.\n2. Mande a mensagem 1.');
}

test('botões: monta a mensagem, vê a prévia do WhatsApp, os contadores e salva com a rotina', async ({
  page,
}) => {
  const { chamadas } = await mockApi(page);

  await irAoPassoAPasso(page);

  await expect(page.getByRole('heading', { name: 'Botões ou lista (opcional)' })).toBeVisible();
  await expect(page.getByText(/A equipe vê as opções e aprova/)).toBeVisible();
  await expect(page.getByText('Nenhuma mensagem com botões ou lista nesta rotina.')).toBeVisible();

  await page.getByRole('button', { name: 'Adicionar botões' }).click();

  const mensagem = page.getByRole('region', { name: 'Mensagem 1', exact: true });

  await mensagem.getByLabel('Texto da mensagem').fill('Qual plano combina com você?');
  await mensagem.getByLabel('Botão 1', { exact: true }).fill('Plano básico');
  await mensagem.getByLabel('Botão 2', { exact: true }).fill('Plano completo');

  // Contadores de limite da Meta.
  await expect(mensagem.getByText('12 de 20')).toBeVisible();
  await expect(mensagem.getByText('2 de 3 botões')).toBeVisible();
  await expect(mensagem.getByText('28 de 1024 caracteres')).toBeVisible();

  // Prévia do que o cliente verá.
  const previa = page.getByRole('figure', { name: 'Prévia da mensagem 1 no WhatsApp' });

  await expect(previa).toContainText('Qual plano combina com você?');
  await expect(previa.getByRole('listitem')).toHaveText(['Plano básico', 'Plano completo']);

  // No terceiro botão o limite chega: o próximo não deixa adicionar.
  await mensagem.getByRole('button', { name: 'Adicionar botão' }).click();
  await mensagem.getByLabel('Botão 3', { exact: true }).fill('Falar com a equipe');
  await expect(mensagem.getByText('3 de 3 botões')).toBeVisible();
  await expect(mensagem.getByRole('button', { name: 'Adicionar botão' })).toBeDisabled();

  await avancar(page, 2);

  // Revisão mostra a prévia de novo antes de salvar.
  await expect(
    page.getByRole('region', { name: 'Como o cliente vai ver no WhatsApp' }),
  ).toContainText('Falar com a equipe');

  await page.getByRole('button', { name: 'Salvar desativada' }).click();
  await expect(page.getByText(/Rotina "Escolher plano" salva/)).toBeVisible();

  expect(chamadas.at(-1)[2].interativas).toEqual([
    {
      tipo: 'botoes',
      corpo: 'Qual plano combina com você?',
      opcoes: [
        { titulo: 'Plano básico' },
        { titulo: 'Plano completo' },
        { titulo: 'Falar com a equipe' },
      ],
    },
  ]);
});

test('validação que ensina: botão longo, repetido e vazio travam o avanço e levam o foco ao bloco', async ({
  page,
}) => {
  const { chamadas } = await mockApi(page);

  await irAoPassoAPasso(page);
  await page.getByRole('button', { name: 'Adicionar botões' }).click();

  const mensagem = page.getByRole('region', { name: 'Mensagem 1', exact: true });

  await mensagem.getByLabel('Texto da mensagem').fill('Escolha');
  await mensagem.getByLabel('Botão 1', { exact: true }).fill('a'.repeat(21));

  // O erro aparece na hora, com o limite e o que fazer; o contador fica visível.
  await expect(mensagem.getByText('21 de 20')).toBeVisible();

  await expect(
    mensagem.getByText(/cabe em até 20 letras\. Encurte ou use uma lista/),
  ).toBeVisible();

  await mensagem.getByLabel('Botão 1', { exact: true }).fill('Sim');
  await mensagem.getByLabel('Botão 2', { exact: true }).fill('sim');
  await expect(mensagem.getByText(/Cada opção precisa de um texto diferente/)).toBeVisible();

  await mensagem.getByLabel('Botão 2', { exact: true }).fill('');
  await avancar(page);

  // Não avança: o aviso do passo aparece, o foco vai ao bloco e o campo vazio ganha o seu erro.
  await expect(
    page.getByText('Corrija as mensagens com botões ou lista marcadas abaixo.'),
  ).toBeVisible();

  await expect(page.getByText('Escreva o texto desta opção ou remova-a.')).toBeVisible();

  await expect(
    page.locator('section[aria-labelledby$="-titulo"]', { hasText: 'Botões ou lista' }).first(),
  ).toBeFocused();

  await expect(page.getByLabel('Passo a passo')).toBeVisible();
  expect(chamadas).toEqual([]);

  // Remover a opção vazia resolve.
  await mensagem.getByRole('button', { name: 'Remover o botão 2' }).click();
  await avancar(page);

  await expect(
    page.getByRole('heading', { name: 'O que o bot pode fazer nesta rotina' }),
  ).toBeVisible();
});

test('lista: itens com descrição, nome do botão e limite de 10 itens', async ({ page }) => {
  const { chamadas } = await mockApi(page);

  await irAoPassoAPasso(page);
  await page.getByRole('button', { name: 'Adicionar lista' }).click();

  const mensagem = page.getByRole('region', { name: 'Mensagem 1', exact: true });

  await mensagem.getByLabel('Texto da mensagem').fill('Escolha o assunto');
  await mensagem.getByLabel('Nome do botão que abre a lista').fill('Ver assuntos');
  await mensagem.getByLabel('Item 1', { exact: true }).fill('Preço');
  await mensagem.getByLabel('Descrição do item 1 (opcional)').fill('Valores e formas de pagamento');
  await mensagem.getByLabel('Item 2', { exact: true }).fill('Prazo');

  const previa = page.getByRole('figure', { name: 'Prévia da mensagem 1 no WhatsApp' });

  await expect(previa).toContainText('Ver assuntos');
  await expect(previa).toContainText('Valores e formas de pagamento');

  for (let i = 3; i <= 10; i += 1) {
    await mensagem.getByRole('button', { name: 'Adicionar item' }).click();
    await mensagem.getByLabel(`Item ${i}`, { exact: true }).fill(`Assunto ${i}`);
  }

  await expect(mensagem.getByText('10 de 10 itens')).toBeVisible();
  await expect(mensagem.getByRole('button', { name: 'Adicionar item' })).toBeDisabled();

  // Título do item passa de 24 letras: erro na hora.
  await mensagem.getByLabel('Item 2', { exact: true }).fill('x'.repeat(25));
  await expect(mensagem.getByText(/O texto do item cabe em até 24 letras/)).toBeVisible();
  await mensagem.getByLabel('Item 2', { exact: true }).fill('Prazo');

  await avancar(page, 2);
  await page.getByRole('button', { name: 'Salvar desativada' }).click();
  await expect(page.getByText(/Rotina "Escolher plano" salva/)).toBeVisible();

  const [mensagemEnviada] = chamadas.at(-1)[2].interativas;

  expect(mensagemEnviada).toMatchObject({
    tipo: 'lista',
    corpo: 'Escolha o assunto',
    rotuloDoBotao: 'Ver assuntos',
  });

  expect(mensagemEnviada.opcoes).toHaveLength(10);

  expect(mensagemEnviada.opcoes[0]).toEqual({
    titulo: 'Preço',
    descricao: 'Valores e formas de pagamento',
  });
});

test('teclado: setas trocam o tipo, Enter adiciona e remove', async ({ page }) => {
  await mockApi(page);
  await irAoPassoAPasso(page);

  await page.getByRole('button', { name: 'Adicionar botões' }).focus();
  await page.keyboard.press('Enter');

  const mensagem = page.getByRole('region', { name: 'Mensagem 1', exact: true });
  const botoes = mensagem.getByRole('radio', { name: /Botões/ });
  const lista = mensagem.getByRole('radio', { name: /Lista/ });

  await botoes.focus();
  await page.keyboard.press('ArrowDown');
  await expect(lista).toBeChecked();
  await page.keyboard.press('ArrowUp');
  await expect(botoes).toBeChecked();

  await mensagem.getByRole('button', { name: 'Remover a mensagem 1' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Mensagem 1', exact: true })).toHaveCount(0);
});

test('o erro do back em uma opção aparece no bloco e leva ao passo a passo', async ({ page }) => {
  await mockApi(page, {
    falhas: {
      POST: {
        status: 400,
        json: {
          statusCode: 400,
          data: null,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos',
            fields: {
              'interativas.0.opcoes.0.titulo': ['O texto do botão cabe em até 20 caracteres.'],
            },
          },
          requestId: 'req-400',
        },
      },
    },
  });

  await irAoPassoAPasso(page);
  await page.getByRole('button', { name: 'Adicionar botões' }).click();

  const mensagem = page.getByRole('region', { name: 'Mensagem 1', exact: true });

  await mensagem.getByLabel('Texto da mensagem').fill('Escolha');
  await mensagem.getByLabel('Botão 1', { exact: true }).fill('Sim');
  await mensagem.getByLabel('Botão 2', { exact: true }).fill('Não');
  await avancar(page, 2);
  await page.getByRole('button', { name: 'Salvar desativada' }).click();

  await expect(page.getByText('O texto do botão cabe em até 20 caracteres.')).toBeVisible();
  await expect(page.getByLabel('Passo a passo')).toBeVisible();
});

test('editar uma rotina que já tem botões carrega a mensagem e devolve a mesma ao salvar', async ({
  page,
}) => {
  const { chamadas } = await mockApi(page, {
    rotinas: [
      rotinaPronta({
        interativas: [
          {
            id: 'I1',
            tipo: 'lista',
            corpo: 'Escolha o assunto',
            rotuloDoBotao: null,
            opcoes: [
              { titulo: 'Preço', descricao: null },
              { titulo: 'Prazo', descricao: 'Em dias' },
            ],
          },
        ],
      }),
    ],
  });

  await page.goto('/atendimento/configuracoes/rotinas');
  await page.getByRole('button', { name: 'Ações da rotina Agendar avaliação' }).click();
  await page.getByRole('menuitem', { name: 'Editar' }).click();
  await avancar(page);

  const mensagem = page.getByRole('region', { name: 'Mensagem 1', exact: true });

  await expect(mensagem.getByLabel('Texto da mensagem')).toHaveValue('Escolha o assunto');
  await expect(mensagem.getByLabel('Item 2', { exact: true })).toHaveValue('Prazo');
  await expect(mensagem.getByLabel('Descrição do item 2 (opcional)')).toHaveValue('Em dias');

  await avancar(page, 2);
  await page.getByRole('button', { name: 'Salvar rotina' }).click();
  await expect(page.getByText(/Rotina "Agendar avaliação" atualizada/)).toBeVisible();

  const put = chamadas.find(([metodo]) => metodo === 'PUT');

  expect(put[2].interativas).toEqual([
    {
      tipo: 'lista',
      corpo: 'Escolha o assunto',
      opcoes: [{ titulo: 'Preço' }, { titulo: 'Prazo', descricao: 'Em dias' }],
    },
  ]);
});
