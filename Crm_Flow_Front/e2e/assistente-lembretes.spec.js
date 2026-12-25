import { expect, test } from '@playwright/test';

import { esperarProtecaoDoRascunho } from './apoio/rascunho.js';

const REGRAS = '/crm/configuracoes/lembretes/regras';
const regraReuniao = {
  id: 'r1',
  tipoAtividade: 'reuniao',
  canal: 'email',
  antecedenciaMinutos: 60,
  assunto: 'Sua reunião',
  texto: 'Olá, {nome}!',
  templateId: null,
  variaveis: {},
  ativo: true,
  origem: 'dono',
  textoOriginal: null,
  criadoEm: '2026-12-01T10:00:00.000Z',
  atualizadoEm: '2026-12-01T10:00:00.000Z',
};
const criacao = {
  situacao: 'proposta',
  acao: 'criar',
  dados: {
    canal: 'email',
    tipoAtividade: 'reuniao',
    antecedenciaMinutos: 1440,
    assunto: 'Lembrete da reunião',
    texto: 'Olá, {nome}! Até amanhã.',
    ativo: true,
  },
  sugeridos: ['assunto', 'texto'],
  previa: {
    texto: 'E-mail ao contato 1 dia antes de cada tarefa do tipo Reunião',
    exemplo: { assunto: 'Lembrete da reunião', texto: 'Olá, Maria! Até amanhã.' },
    antes: null,
  },
  salvar: { metodo: 'POST', caminho: REGRAS },
  textoOriginal: 'Mande um e-mail antes da reunião\n1 dia antes',
};
const alteracao = {
  situacao: 'proposta',
  acao: 'alterar',
  dados: { antecedenciaMinutos: 1440 },
  sugeridos: [],
  previa: {
    texto: 'E-mail ao contato 1 dia antes de cada tarefa do tipo Reunião',
    exemplo: { assunto: 'Sua reunião', texto: 'Olá, Maria!' },
    antes: {
      texto: 'E-mail ao contato 1 hora antes de cada tarefa do tipo Reunião',
      exemplo: { assunto: 'Sua reunião', texto: 'Olá, Maria!' },
    },
  },
  salvar: { metodo: 'PUT', caminho: `${REGRAS}/r1` },
  textoOriginal: 'mude o de reunião para 1 dia antes',
};

const erro = (status, code, details) => ({
  status,
  json: { statusCode: status, error: { code, message: 'Mensagem do back', details } },
});

/** API em memória. `turnos`: as respostas do assistente, na ordem. */
async function mockApi(page, { role = 'DONO', turnos = [], escopo = 'tenant' } = {}) {
  const user = {
    id: 'u1',
    nome: 'Maria Silva',
    email: 'maria@example.test',
    role,
    tenantId: escopo === 'admin' ? null : 't1',
    modulosAtivos: ['crm'],
    featuresAtivas: ['crm.atividades'],
  };
  const chamadas = [];
  const fila = [...turnos];
  let regras = [regraReuniao];

  await page.route('**/api/**', async (route) => {
    const requisicao = route.request();
    const url = new URL(requisicao.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = requisicao.method();
    const corpo = requisicao.postDataJSON?.() ?? null;
    const ok = (json) => route.fulfill({ status: 200, json });

    chamadas.push({ metodo, path, corpo });

    if (path === '/auth/session') {
      const deste = (url.searchParams.get('scope') === 'admin' ? 'admin' : 'tenant') === escopo;

      return ok(deste ? { accessToken: 'token', user } : { accessToken: null, user: null });
    }

    if (path === '/me' || path === '/auth/me') {
      return ok(user);
    }

    if (path === '/notificacoes') {
      return ok({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 });
    }

    if (path === '/notificacoes/nao-lidas') {
      return ok({ total: 0 });
    }

    if (path === '/crm/atividades/tipos') {
      return ok([{ key: 'reuniao', label: 'Reunião', ativo: true, color: null }]);
    }

    if (path === '/crm/configuracoes/lembretes') {
      return ok({
        emailResposta: 'contato@example.test',
        regras,
        opcoes: {
          canais: [{ key: 'email', label: 'E-mail' }],
          antecedencias: [
            { minutos: 60, label: '1 hora' },
            { minutos: 1440, label: '1 dia' },
          ],
          variaveis: ['{nome}'],
          templates: [],
          valoresDeVariavel: [],
        },
      });
    }

    if (path === REGRAS && metodo === 'POST') {
      regras = [...regras, { ...regraReuniao, ...corpo, id: 'r2' }];

      return ok(regras.at(-1));
    }

    if (path === `${REGRAS}/r1` && metodo === 'PUT') {
      regras = [{ ...regraReuniao, ...corpo }];

      return ok(regras[0]);
    }

    if (path === '/assistente/alvos') {
      return ok({
        disponivel: true,
        motivo: null,
        alvos: [{ alvo: 'crm.lembretes', titulo: 'Lembretes de tarefas', modulo: 'crm' }],
      });
    }

    if (path === '/assistente/propostas') {
      const turno = fila.shift();

      return turno.status ? route.fulfill(turno) : ok(turno);
    }

    if (path === '/admin/assistente/demandas') {
      return ok({
        itens: [
          {
            id: 'd1',
            tenantId: 't1',
            tenantNome: 'Loja Azul',
            alvo: 'crm.lembretes',
            pedido: 'me avise por SMS',
            criadaEm: '2026-12-20T10:00:00.000Z',
          },
        ],
        total: 21,
        page: Number(url.searchParams.get('page')),
        perPage: 20,
      });
    }

    return ok([]);
  });

  return chamadas;
}

const pedido = (page) => page.getByRole('textbox', { name: /Seu pedido|Sua resposta|Quer mudar/ });

async function falar(page, texto) {
  await pedido(page).fill(texto);
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
}

test('pergunta, falha sem perder a conversa, prévia e confirmação', async ({ page }) => {
  const chamadas = await mockApi(page, {
    turnos: [
      {
        situacao: 'pergunta',
        texto: 'Quanto tempo antes da tarefa?',
        campo: 'antecedenciaMinutos',
      },
      erro(503, 'EXTERNAL_SERVICE_UNAVAILABLE'),
      criacao,
    ],
  });

  await page.goto('/crm/configuracoes/lembretes');
  await falar(page, 'Mande um e-mail antes da reunião');
  await expect(page.getByText('Quanto tempo antes da tarefa?')).toBeVisible();

  await falar(page, '1 dia antes');
  await expect(page.getByText(/O assistente não respondeu/)).toBeVisible();
  await expect(pedido(page)).toHaveValue('1 dia antes');

  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByText('Olá, Maria! Até amanhã.')).toBeVisible();
  await expect(page.getByText('Sugestão', { exact: true })).toHaveCount(2);

  const turnos = chamadas.filter(({ path }) => path === '/assistente/propostas');

  expect(turnos[2].corpo).toEqual({
    alvo: 'crm.lembretes',
    mensagens: [
      { autor: 'cliente', texto: 'Mande um e-mail antes da reunião' },
      { autor: 'assistente', texto: 'Quanto tempo antes da tarefa?' },
      { autor: 'cliente', texto: '1 dia antes' },
    ],
  });

  await page.getByRole('button', { name: 'Confirmar', exact: true }).click();
  await expect(page.getByText('Regra criada.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Editar Lembrete da reunião' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Seu pedido' })).toHaveValue('');

  expect(chamadas.find(({ path, metodo }) => path === REGRAS && metodo === 'POST').corpo).toEqual({
    ...criacao.dados,
    textoOriginal: criacao.textoOriginal,
  });
});

test('alteração mostra antes e depois; Ajustar salva só o que mudou', async ({ page }) => {
  const chamadas = await mockApi(page, { turnos: [alteracao] });

  await page.goto('/crm/configuracoes/lembretes');
  await falar(page, 'mude o de reunião para 1 dia antes');
  await expect(page.getByText(alteracao.previa.antes.texto)).toBeVisible();
  await expect(page.getByText(alteracao.previa.texto)).toBeVisible();

  await page.getByRole('button', { name: 'Ajustar' }).click();

  const dialog = page.getByRole('dialog', { name: 'Editar regra de lembrete' });

  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByText(alteracao.previa.texto)).toBeVisible();

  await page.getByRole('button', { name: 'Ajustar' }).click();
  await dialog.getByRole('textbox', { name: /Assunto/ }).fill('Novo assunto');
  await dialog.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByText('Regra salva.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Seu pedido' })).toBeVisible();

  expect(chamadas.find(({ metodo }) => metodo === 'PUT').corpo).toEqual({
    antecedenciaMinutos: 1440,
    assunto: 'Novo assunto',
    textoOriginal: alteracao.textoOriginal,
  });
});

test('teto do mês esconde o campo e mantém o formulário', async ({ page }) => {
  await mockApi(page, {
    turnos: [erro(409, 'ASSISTENTE_INDISPONIVEL', { motivo: 'teto_mensal' })],
  });

  await page.goto('/crm/configuracoes/lembretes');
  await falar(page, 'mande um e-mail');
  await expect(page.getByText(/limite de IA deste mês/)).toBeVisible();
  await expect(page.getByText('Descreva o que você quer')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Nova regra' })).toBeEnabled();
});

test('OPERADOR não vê o campo nem consulta o assistente', async ({ page }) => {
  const chamadas = await mockApi(page, { role: 'OPERADOR' });

  await page.goto('/crm/configuracoes/lembretes');
  await expect(page.getByText('Regras por tipo de tarefa')).toBeVisible();
  await expect(page.getByText('Descreva o que você quer')).toHaveCount(0);
  expect(chamadas.some(({ path }) => path.startsWith('/assistente'))).toBe(false);
});

test('MASTER lê os pedidos não atendidos, com paginação', async ({ page }) => {
  await mockApi(page, { role: 'MASTER', escopo: 'admin' });

  await page.goto('/admin/assistente');
  await expect(page.getByRole('cell', { name: 'me avise por SMS' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Loja Azul' })).toBeVisible();
  await page.getByRole('button', { name: 'Próxima' }).click();
  await expect(page.getByText('Página 2 de 2')).toBeVisible();
});

test('regra de lembrete: fechar com algo mudado pede confirmação', async ({ page }) => {
  await mockApi(page);
  await page.goto('/crm/configuracoes/lembretes');

  await page
    .getByRole('button', { name: /^Editar/ })
    .first()
    .click();

  const dialogo = page.getByRole('dialog', { name: 'Editar regra de lembrete' });

  await esperarProtecaoDoRascunho(
    page,
    dialogo,
    dialogo.getByRole('textbox', { name: /Assunto/ }),
    'Outro assunto',
  );
});
