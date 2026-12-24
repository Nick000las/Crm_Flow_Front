import { expect, test } from '@playwright/test';

const retrato = (texto) => ({ texto, exemplo: { texto: 'Tarefa atrasada: Ligar para Ana' } });
const LIGAR = {
  situacao: 'proposta',
  acao: 'alterar',
  dados: { ativo: true },
  sugeridos: [],
  previa: { ...retrato('Tarefa atrasada: ligado'), antes: retrato('Tarefa atrasada: desligado') },
  salvar: { metodo: 'PUT', caminho: '/alertas/a1' },
};
const CRIAR = {
  situacao: 'proposta',
  acao: 'criar',
  dados: { tipo: 'crm.lead_parado', tempo: 3 },
  sugeridos: [],
  previa: { ...retrato('Lead parado há 3 dias'), antes: null },
  salvar: { metodo: 'POST', caminho: '/alertas' },
};
const PASSOS = [
  {
    alvo: 'core.alertas',
    link: '/alertas',
    titulo: 'Alertas para a equipe',
    modulo: null,
    descricao: 'Avisos internos para a equipe.',
    pergunta: 'Sobre o que a equipe precisa ser avisada?',
    exemplos: ['Me avise quando um lead ficar parado 3 dias'],
    estado: 'pendente',
    sugestoes: [LIGAR, CRIAR],
  },
  {
    alvo: 'crm.lembretes',
    link: '/crm/configuracoes/lembretes',
    titulo: 'Lembretes de tarefa',
    modulo: 'crm',
    descricao: 'Mensagens automáticas ao contato.',
    pergunta: 'Quer que seus contatos recebam um lembrete?',
    exemplos: ['Mande um e-mail 1 dia antes de cada reunião'],
    estado: 'pendente',
    sugestoes: [
      { situacao: 'impedida', texto: 'Cadastre o e-mail para respostas.', campo: 'emailResposta' },
    ],
  },
  {
    alvo: 'novo.alvo',
    link: '/financeiro/contas',
    titulo: 'Assunto novo',
    modulo: null,
    descricao: 'Algo que o front ainda não conhece.',
    pergunta: 'Quer configurar o assunto novo?',
    exemplos: ['Configure o assunto novo'],
    estado: 'pendente',
    sugestoes: [
      {
        ...CRIAR,
        previa: { texto: 'Prévia do assunto novo', exemplo: { qualquer: 1 }, antes: null },
        salvar: { metodo: 'POST', caminho: '/novo' },
      },
    ],
  },
];

const COMISSAO = {
  valorCentavos: 100000,
  forma: 'pix',
  custoCentavos: 0,
  baseCentavos: 100000,
  comissaoCentavos: 10000,
};
const PASSO_COMISSAO = {
  alvo: 'financeiro.comissao',
  link: '/financeiro/comissoes',
  titulo: 'Comissões',
  modulo: 'financeiro',
  descricao: 'Quanto cada pessoa recebe.',
  pergunta: 'Alguém recebe comissão?',
  exemplos: ['Comissão de 10% para todos'],
  estado: 'pendente',
  sugestoes: [],
};

const erro = (status, code, message, fields) => ({
  status,
  json: { statusCode: status, error: { code, message, fields } },
});

/** API em memória. `respostas`: erro por `MÉTODO caminho`; `turnos`: respostas do assistente. */
async function mockApi(
  page,
  {
    role = 'DONO',
    oferecer = false,
    impersonacao,
    disponivel = true,
    passos = PASSOS,
    respostas = {},
    turnos = [],
  } = {},
) {
  const user = {
    id: 'u1',
    nome: 'Maria Silva',
    email: 'maria@example.test',
    role,
    tenantId: 't1',
    modulosAtivos: ['crm', 'atendimento', 'financeiro'],
    featuresAtivas: ['atendimento.inbox', 'atendimento.canal_whatsapp', 'crm.atividades'],
    onboarding: { score: 40, oculto: true, obrigatoriosFeitos: false, oferecerRoteiro: oferecer },
    ...(impersonacao && { impersonacao }),
  };
  const chamadas = [];
  const fila = [...turnos];
  let atuais = passos;
  const mudar = (alvo, novo) => {
    atuais = atuais.map((passo) => (passo.alvo === alvo ? { ...passo, ...novo(passo) } : passo));
  };

  await page.route('**/api/**', async (route) => {
    const requisicao = route.request();
    const url = new URL(requisicao.url());
    const path = decodeURIComponent(url.pathname.replace(/^\/api/, ''));
    const metodo = requisicao.method();
    const corpo = requisicao.postDataJSON?.() ?? null;
    const ok = (json) => route.fulfill({ status: 200, json });

    chamadas.push({ metodo, path, corpo });

    if (respostas[`${metodo} ${path}`]) {
      return route.fulfill(respostas[`${metodo} ${path}`]);
    }

    if (path === '/auth/session') {
      return ok(
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'token', user },
      );
    }

    if (path === '/me' || path === '/auth/me') {
      return ok(user);
    }

    if (path === '/onboarding/roteiro') {
      return ok({
        assistente: { disponivel, motivo: disponivel ? null : 'IA_INDISPONIVEL' },
        passos: atuais,
        proximo: atuais.find(({ estado }) => estado === 'pendente')?.alvo ?? null,
        pendencias: [
          { chave: 'whatsapp_conectado', obrigatorio: true },
          { chave: 'usuario_convidado', obrigatorio: false },
        ],
      });
    }

    if (path === '/onboarding/roteiro/oferecido') {
      user.onboarding = { ...user.onboarding, oferecerRoteiro: false };

      return ok({ oferecerRoteiro: false });
    }

    if (path.startsWith('/onboarding/roteiro/passos/')) {
      const alvo = path.split('/').at(-1);

      mudar(alvo, () => ({ estado: corpo.pulado ? 'pulado' : 'pendente' }));

      return ok({ alvo, pulado: corpo.pulado });
    }

    if (path === '/assistente/alvos') {
      return ok({
        disponivel,
        motivo: null,
        alvos: passos.map(({ alvo, link, titulo, modulo, descricao, pergunta, exemplos }) => ({
          alvo,
          link,
          titulo,
          modulo,
          descricao,
          pergunta,
          exemplos,
        })),
      });
    }

    if (path === '/assistente/propostas') {
      return ok(fila.shift());
    }

    if (path === '/alertas' && metodo === 'GET') {
      return ok({
        limite: 20,
        tipos: [
          {
            tipo: 'crm.lead_parado',
            titulo: 'Lead parado',
            modulo: 'crm',
            unidade: 'dias',
            tempo: { minimo: 1, maximo: 90, padrao: 3 },
            prioridade: 'normal',
            destinatarios: ['responsavel', 'dono'],
          },
        ],
        alertas: [],
      });
    }

    if (path.startsWith('/alertas') && metodo !== 'GET') {
      mudar('core.alertas', (passo) => {
        const sugestoes = passo.sugestoes.filter(({ salvar }) => salvar.metodo !== metodo);

        return { sugestoes, estado: sugestoes.length ? 'pendente' : 'feito' };
      });

      return ok({ id: 'a1', ...corpo });
    }

    if (path === '/notificacoes') {
      return ok({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 });
    }

    if (path === '/regras' && metodo === 'POST') {
      return ok({ id: 'r1', nome: corpo.nome, tipo: 'financeiro.comissao' });
    }

    if (path === '/regras/r1/previa') {
      return ok({
        sensivel: true,
        texto: 'Prévia da ativação.',
        exemplo: COMISSAO,
        previaHash: 'h1',
      });
    }

    if (path === '/regras/r1/ativar') {
      mudar('financeiro.comissao', () => ({ estado: 'feito' }));

      return ok({ id: 'r1', nome: 'Comissão' });
    }

    if (path === '/atendimento/conversas') {
      return ok({ itens: [], proximoCursor: null });
    }

    return ok([]);
  });

  return chamadas;
}

const de = (chamadas, metodo, path) =>
  chamadas.filter((item) => item.metodo === metodo && item.path === path);
const titulo = (page) => page.getByRole('heading', { name: 'Configurar com o assistente' }).first();

test('abre sozinho uma vez, avisa o back e não prende a pessoa', async ({ page }) => {
  const chamadas = await mockApi(page, { oferecer: true });

  await page.goto('/alertas');
  await expect(page).toHaveURL(/\/roteiro$/);
  await expect(page.getByText('0 de 3 passos prontos')).toBeVisible();
  await expect.poll(() => de(chamadas, 'POST', '/onboarding/roteiro/oferecido').length).toBe(1);

  await page.goto('/alertas');
  await expect(page.getByRole('button', { name: 'Novo alerta' })).toBeVisible();
  await expect(page).toHaveURL(/\/alertas$/);

  await page.getByRole('link', { name: 'Configurar com o assistente' }).click();
  await expect(titulo(page)).toBeVisible();
  expect(de(chamadas, 'POST', '/onboarding/roteiro/oferecido')).toHaveLength(1);
});

test('falha ao avisar o back não fecha o roteiro nem repete o pedido', async ({ page }) => {
  const chamadas = await mockApi(page, {
    oferecer: true,
    respostas: { 'POST /onboarding/roteiro/oferecido': erro(500, 'INTERNAL', 'Falhou') },
  });

  await page.goto('/alertas');
  await expect(page.getByText('0 de 3 passos prontos')).toBeVisible();
  await page.getByRole('link', { name: 'Abrir Alertas' }).click();
  await expect(page.getByRole('button', { name: 'Novo alerta' })).toBeVisible();
  expect(de(chamadas, 'POST', '/onboarding/roteiro/oferecido')).toHaveLength(1);
});

test('sugestões: confirma uma por vez, só com os dados, até o passo ficar feito', async ({
  page,
}) => {
  const chamadas = await mockApi(page);

  await page.goto('/roteiro');
  await page.getByRole('button', { name: 'Confirmar: Tarefa atrasada: ligado' }).click();
  await expect(page.getByText('Configuração salva.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Confirmar/ })).toHaveCount(1);
  expect(de(chamadas, 'PUT', '/alertas/a1')[0].corpo).toEqual({ ativo: true });

  await page.getByRole('button', { name: 'Confirmar: Lead parado há 3 dias' }).click();
  await expect(page.getByText('1 de 3 passos prontos')).toBeVisible();
  expect(de(chamadas, 'POST', '/alertas')[0].corpo).toEqual({ tipo: 'crm.lead_parado', tempo: 3 });

  await page.getByRole('button', { name: 'Próximo passo' }).click();
  await expect(page.getByText('Cadastre o e-mail para respostas.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Abrir Lembretes de tarefa' }).first()).toBeVisible();
});

test('alerta igual: mostra a mensagem do back na sugestão e no formulário', async ({ page }) => {
  const mensagem = 'Já existe um alerta igual a este. Altere o que você já tem.';

  await mockApi(page, {
    respostas: { 'POST /alertas': erro(400, 'VALIDATION_ERROR', mensagem, { tipo: [mensagem] }) },
  });

  await page.goto('/roteiro');
  await page.getByRole('button', { name: 'Confirmar: Lead parado há 3 dias' }).click();
  await expect(page.getByRole('alert').getByText(mensagem).first()).toBeVisible();

  await page.goto('/alertas');
  await page.getByRole('button', { name: 'Novo alerta' }).click();
  await page.getByRole('button', { name: 'Criar alerta' }).click();
  await expect(page.getByRole('dialog').getByText(mensagem).first()).toBeVisible();
});

test('pular leva ao próximo; retomar devolve o passo', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/roteiro');
  await page.getByRole('button', { name: 'Está bom assim, pular' }).click();
  await expect(page.getByText('Quer que seus contatos recebam um lembrete?')).toBeVisible();

  await page.getByRole('button', { name: 'Alertas para a equipe: Pulado' }).click();
  await page.getByRole('button', { name: 'Retomar este passo' }).click();
  await expect(page.getByRole('button', { name: /^Confirmar/ })).toHaveCount(2);

  expect(
    de(chamadas, 'PUT', '/onboarding/roteiro/passos/core.alertas').map(({ corpo }) => corpo),
  ).toEqual([{ pulado: true }, { pulado: false }]);
});

test('conversa: exemplo preenche o campo, ir e voltar não apaga, e Ajustar abre o formulário', async ({
  page,
}) => {
  const chamadas = await mockApi(page, {
    turnos: [{ ...CRIAR, textoOriginal: 'Me avise quando um lead ficar parado 3 dias' }],
  });

  await page.goto('/roteiro');
  await page.getByRole('button', { name: 'Me avise quando um lead ficar parado 3 dias' }).click();

  await expect(page.locator('#assistente-pedido')).toHaveValue(
    'Me avise quando um lead ficar parado 3 dias',
  );

  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ajustar' })).toBeVisible();

  expect(de(chamadas, 'POST', '/assistente/propostas')[0].corpo).toMatchObject({
    alvo: 'core.alertas',
  });

  await page.getByRole('button', { name: 'Lembretes de tarefa: Pendente' }).click();
  await expect(page.getByRole('button', { name: 'Ajustar' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Alertas para a equipe: Pendente' }).click();
  await page.getByRole('button', { name: 'Ajustar' }).click();
  await expect(page).toHaveURL(/\/alertas$/);
  await expect(page.getByRole('dialog').getByRole('textbox', { name: /Tempo/ })).toHaveValue('3');
});

test('sem IA: esconde a conversa e o painel, mantém sugestões e o formulário', async ({ page }) => {
  await mockApi(page, { disponivel: false });

  await page.goto('/roteiro');
  await expect(page.getByRole('button', { name: /^Confirmar/ })).toHaveCount(2);
  await expect(page.locator('#assistente-pedido')).toHaveCount(0);
  await expect(page.getByText('use o formulário da tela')).toBeVisible();
  await page.getByRole('link', { name: 'Abrir Alertas' }).click();
  await expect(page).toHaveURL(/\/alertas$/);
});

test('alvo que o front não conhece, painel e pendências', async ({ page }) => {
  await mockApi(page);

  await page.goto('/roteiro');
  await page.getByRole('button', { name: 'Assunto novo: Pendente' }).click();

  await expect(
    page.getByRole('paragraph').filter({ hasText: 'Prévia do assunto novo' }),
  ).toBeVisible();

  await expect(page.getByRole('link', { name: 'Abrir Contas' })).toHaveAttribute(
    'href',
    '/financeiro/contas',
  );

  await page.getByRole('button', { name: 'O que o assistente configura hoje' }).click();
  await expect(page.getByText('“Mande um e-mail 1 dia antes de cada reunião”')).toBeVisible();

  const pendencias = page.getByRole('list', { name: 'Pendências' });

  await pendencias.getByRole('button', { name: 'Ir: Incluir outra pessoa na equipe' }).click();
  await expect(page).toHaveURL(/\/configuracoes\/equipe/);
  await page.goto('/roteiro');
  await pendencias.getByRole('button', { name: 'Ir: Conectar o WhatsApp' }).click();
  await expect(page).toHaveURL(/\/atendimento\/canais/);
});

test('sessão de suporte: não abre sozinho e só lê', async ({ page }) => {
  const chamadas = await mockApi(page, {
    oferecer: true,
    impersonacao: { id: 'i1', admin: 'Suporte', expiraEm: '2099-01-01T00:00:00.000Z' },
  });

  await page.goto('/alertas');
  await expect(page.getByRole('link', { name: 'Configurar com o assistente' })).toBeVisible();
  await expect(page).toHaveURL(/\/alertas$/);

  await page.goto('/roteiro');
  await expect(page.getByText('0 de 3 passos prontos')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Confirmar|pular/ })).toHaveCount(0);
  await expect(page.locator('#assistente-pedido')).toHaveCount(0);

  expect(
    chamadas.filter(({ metodo, path }) => metodo !== 'GET' && path.startsWith('/onboarding')),
  ).toEqual([]);
});

test('OPERADOR não vê nem abre o roteiro', async ({ page }) => {
  await mockApi(page, { role: 'OPERADOR', oferecer: true });

  await page.goto('/roteiro');
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('link', { name: 'Configurar com o assistente' })).toHaveCount(0);
});

test('comissão: salva o rascunho e só fica feita depois de ativar a prévia', async ({ page }) => {
  const chamadas = await mockApi(page, {
    passos: [PASSO_COMISSAO],
    turnos: [
      {
        situacao: 'proposta',
        acao: 'criar',
        dados: { nome: 'Comissão', dados: {} },
        sugeridos: [],
        previa: { texto: 'Todos recebem 10%.', exemplo: COMISSAO, antes: null },
        salvar: { metodo: 'POST', caminho: '/regras' },
        textoOriginal: 'Comissão de 10% para todos',
      },
    ],
  });

  await page.goto('/roteiro');
  await page.getByRole('button', { name: 'Comissão de 10% para todos' }).click();
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await page.getByRole('button', { name: 'Salvar e ver prévia' }).click();
  await expect(page.getByRole('dialog').getByText('Prévia da ativação.')).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar e ativar' }).click();
  await expect(page.getByText('1 de 1 passo pronto')).toBeVisible();
  await expect(page.getByText('Regra ativada.')).toBeVisible();

  expect(de(chamadas, 'POST', '/regras')[0].corpo.textoOriginal).toBe('Comissão de 10% para todos');
  expect(de(chamadas, 'POST', '/regras/r1/ativar')[0].corpo).toEqual({ previaHash: 'h1' });
});
