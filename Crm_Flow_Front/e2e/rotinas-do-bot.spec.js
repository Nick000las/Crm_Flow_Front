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
  descricao: 'Mover o negócio de etapa no funil',
  modulo: 'crm',
  feature: 'crm.acoes',
  acaoC2: 'x',
  reversivel: true,
  autonomiaPadrao: 'sombra',
  autonomiaMaxima: 'autonomo',
  autonomia: 'sombra',
};
const BASE = '/atendimento/configuracao';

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

test('estado vazio ensina com um exemplo pronto e o assistente cria a rotina desativada', async ({
  page,
}) => {
  const { chamadas } = await mockApi(page);

  await page.goto('/atendimento/configuracoes/rotinas');

  await expect(page.getByText('Você ainda não tem rotinas')).toBeVisible();

  await expect(page.getByRole('region', { name: 'Exemplo pronto' })).toContainText(
    'Orçamento de transplante',
  );

  await page.getByRole('button', { name: 'Usar este exemplo' }).click();

  // Passo 1 preenchido pelo exemplo, com contador.
  await expect(page.getByLabel('Nome da rotina')).toHaveValue('Orçamento de transplante');
  await expect(page.getByText('24 de 80 caracteres')).toBeVisible();
  await expect(page.getByText(/Exemplo preenchido/)).toBeVisible();
  await avancar(page);

  // Passo 2: passo a passo; as opções avançadas já nascem abertas porque o exemplo as preenche.
  await expect(page.getByLabel('Passo a passo')).toHaveValue(/Pergunte o nome/);

  await expect(page.getByLabel('Quando a rotina termina (opcional)')).toHaveValue(
    'Quando tiver nome, perfil e prazo do cliente',
  );

  await avancar(page);

  // Passo 3: catálogo vazio explica que a rotina funciona só com conversa.
  await expect(page.getByText('Ainda não há ferramentas para o bot usar')).toBeVisible();
  await avancar(page);

  // Passo 4: prévia do que o bot recebe, sem termos técnicos.
  await expect(page.getByText('O que o bot vê em toda mensagem')).toBeVisible();
  await expect(page.getByText('Cerca de 12 tokens')).toBeVisible();
  await expect(page.getByText('Cerca de 48 tokens')).toBeVisible();
  await expect(page.getByText(/^- Orçamento de transplante: Quando o cliente pedir/)).toBeVisible();

  await page.getByRole('button', { name: 'Salvar rotina' }).click();

  await expect(
    page.getByText(/Rotina "Orçamento de transplante" salva\. Ela está desativada/),
  ).toBeVisible();

  await expect(page.getByText('Desativada', { exact: true })).toBeVisible();

  expect(chamadas.map(([metodo, caminho]) => `${metodo} ${caminho}`)).toEqual([
    'POST /rotinas/previa',
    'POST /rotinas',
  ]);

  expect(chamadas[1][2]).toEqual({
    titulo: 'Orçamento de transplante',
    quandoUsar: 'Quando o cliente pedir orçamento ou preço de transplante capilar',
    passos: expect.stringContaining('Pergunte o nome do cliente'),
    quandoTermina: 'Quando tiver nome, perfil e prazo do cliente',
    aoTerminar: 'voltar_ao_fluxo',
    ferramentas: [],
  });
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

  await expect(page.getByText(/nunca dá ao bot mais permissão/)).toBeVisible();

  await expect(
    page.getByText(/No piloto, todas as ações do bot passam pela sua aprovação/),
  ).toBeVisible();

  await expect(page.getByText('Você liberou: Pede minha aprovação')).toBeVisible();

  await page.getByRole('checkbox', { name: 'Mover o negócio de etapa no funil' }).click();

  await page.getByLabel('Nesta rotina').selectOption({ label: 'Faz sozinho' });
  // A autonomia que vale é a menor entre a da rotina e a do dono.
  await expect(page.getByText('Na prática: Pede minha aprovação')).toBeVisible();
  await avancar(page);

  await expect(page.getByText('Ferramentas e autonomia na prática')).toBeVisible();
  await page.getByRole('button', { name: 'Salvar rotina' }).click();
  await expect(page.getByText(/Rotina "Mudar de etapa" salva/)).toBeVisible();

  expect(chamadas[1][2].ferramentas).toEqual([{ nome: 'mover_etapa', autonomia: 'autonomo' }]);
});

test('edita uma rotina com a versão atual e vê o histórico recolhido', async ({ page }) => {
  const { chamadas } = await mockApi(page, { rotinas: [rotinaPronta({ versao: 3 })] });

  await page.goto('/atendimento/configuracoes/rotinas');
  await expect(page.getByText('Agendar avaliação', { exact: true })).toBeVisible();
  await expect(page.getByText('versão 3')).toBeVisible();
  await expect(page.getByText('Só conversa, sem ferramentas')).toBeVisible();

  await page.getByRole('button', { name: 'Histórico da rotina Agendar avaliação' }).click();
  await expect(page.getByText(/Versão 1 · Criada por Maria Silva/)).toBeVisible();

  await page.getByRole('button', { name: 'Ações da rotina Agendar avaliação' }).click();
  await page.getByRole('menuitem', { name: 'Editar' }).click();
  await expect(page.getByLabel('Nome da rotina')).toHaveValue('Agendar avaliação');
  await page.getByLabel('Nome da rotina').fill('Agendar visita');
  await avancar(page, 3);
  await page.getByRole('button', { name: 'Salvar rotina' }).click();

  await expect(page.getByText('Rotina "Agendar visita" atualizada.')).toBeVisible();
  await expect(page.getByText('versão 4')).toBeVisible();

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

  await expect(page.getByText('Ativa', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Desfazer' }).click();

  await expect(
    page.getByText('Pronto, a rotina "Agendar avaliação" voltou ao que era.'),
  ).toBeVisible();

  await expect(page.getByText('Desativada', { exact: true })).toBeVisible();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);

  expect(chamadas).toEqual([
    ['PUT', '/rotinas/r1/ativa', { ativa: true }],
    ['PUT', '/rotinas/r1/ativa', { ativa: false }],
  ]);
});

test('apagar pede confirmação e cancelar não chama o back', async ({ page }) => {
  const { chamadas } = await mockApi(page, { rotinas: [rotinaPronta()] });

  await page.goto('/atendimento/configuracoes/rotinas');
  await page.getByRole('button', { name: 'Ações da rotina Agendar avaliação' }).click();
  await page.getByRole('menuitem', { name: 'Apagar' }).click();

  const dialogo = page.getByRole('alertdialog');

  await expect(dialogo.getByText(/Isso não tem como desfazer/)).toBeVisible();
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  expect(chamadas).toEqual([]);

  await page.getByRole('button', { name: 'Ações da rotina Agendar avaliação' }).click();
  await page.getByRole('menuitem', { name: 'Apagar' }).click();
  await page.getByRole('button', { name: 'Apagar rotina' }).click();

  await expect(page.getByText('Rotina "Agendar avaliação" apagada.')).toBeVisible();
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
  await page.getByRole('button', { name: 'Salvar rotina' }).click();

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

  await expect(page.getByText('Desativada', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Nova rotina' }).click();
  await page.getByLabel('Nome da rotina').fill('Outra rotina');
  await page.getByLabel('Quando o bot deve usar esta rotina').fill('Quando o cliente perguntar');
  await avancar(page);
  await page.getByLabel('Passo a passo').fill('1. Responda a pergunta do cliente.');
  await avancar(page, 2);
  await page.getByRole('button', { name: 'Salvar rotina' }).click();

  await expect(
    page.getByText('Você chegou a 30 rotinas. Apague uma que não usa para criar outra.'),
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
