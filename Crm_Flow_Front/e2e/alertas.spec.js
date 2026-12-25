import { expect, test } from '@playwright/test';

import { esperarProtecaoDoRascunho } from './apoio/rascunho.js';

const TIPOS = [
  {
    tipo: 'crm.tarefa_atrasada',
    titulo: 'Tarefa atrasada',
    modulo: 'crm',
    unidade: null,
    tempo: null,
    prioridade: 'normal',
    destinatarios: ['responsavel', 'dono'],
  },
  {
    tipo: 'crm.antes_da_tarefa',
    titulo: 'Antes da tarefa',
    modulo: 'crm',
    unidade: 'minutos',
    tempo: { minimo: 5, maximo: 10080, padrao: 30 },
    prioridade: 'normal',
    destinatarios: ['responsavel', 'dono'],
  },
];
const atrasada = {
  id: 'a1',
  tipo: 'crm.tarefa_atrasada',
  padrao: true,
  tempo: null,
  prioridade: 'normal',
  canais: ['sino', 'resumo'],
  canaisEscolhidos: null,
  destinatario: 'responsavel',
  ativo: true,
  origem: 'dono',
  textoOriginal: null,
};
const extra = { ...atrasada, id: 'a2', tipo: 'crm.antes_da_tarefa', padrao: false, tempo: 60 };

const erro = (status, code, message, fields) => ({
  status,
  json: { statusCode: status, error: { code, message, fields } },
});

/** API em memória. `respostas`: erro por `MÉTODO caminho`; `turnos`: respostas do assistente. */
async function mockApi(
  page,
  { role = 'DONO', respostas = {}, turnos = [], notificacoes = [] } = {},
) {
  const user = {
    id: 'u1',
    nome: 'Maria Silva',
    email: 'maria@example.test',
    role,
    tenantId: 't1',
    modulosAtivos: ['crm', 'atendimento', 'financeiro'],
    featuresAtivas: ['atendimento.inbox', 'atendimento.canal_whatsapp'],
  };
  const chamadas = [];
  const fila = [...turnos];
  let alertas = [atrasada, extra];
  let resumoDiario = true;

  await page.route('**/api/**', async (route) => {
    const requisicao = route.request();
    const url = new URL(requisicao.url());
    const path = url.pathname.replace(/^\/api/, '');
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

    if (path === '/notificacoes') {
      return ok({
        itens: notificacoes,
        total: notificacoes.length,
        pagina: 1,
        tamanho: 10,
        naoLidas: notificacoes.length,
      });
    }

    if (path === '/atendimento/conversas') {
      return ok({ itens: [], proximoCursor: null });
    }

    if (path === '/alertas/preferencia') {
      resumoDiario = corpo?.resumoDiario ?? resumoDiario;

      return ok({ resumoDiario });
    }

    if (path === '/alertas' && metodo === 'POST') {
      alertas = [...alertas, { ...extra, ...corpo, id: 'a3', canais: ['email'] }];

      return ok(alertas.at(-1));
    }

    if (path === '/alertas') {
      return ok({ limite: 20, tipos: TIPOS, alertas });
    }

    if (path.startsWith('/alertas/')) {
      const id = path.split('/').at(-1);

      if (metodo === 'DELETE') {
        alertas = alertas.filter((item) => item.id !== id);

        return ok({ id });
      }

      alertas = alertas.map((item) => (item.id === id ? { ...item, ...corpo } : item));

      return ok(alertas.find((item) => item.id === id));
    }

    if (path === '/assistente/alvos') {
      return ok({
        disponivel: true,
        motivo: null,
        alvos: [{ alvo: 'core.alertas', titulo: 'Alertas para a equipe', modulo: null }],
      });
    }

    if (path === '/assistente/propostas') {
      return ok(fila.shift());
    }

    return ok([]);
  });

  return chamadas;
}

const escrita = (chamadas, metodo) =>
  chamadas.find((item) => item.metodo === metodo && item.path.startsWith('/alertas'));

test('lista, desliga o padrão (sem excluir) e exclui o que não é padrão', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/alertas');
  await expect(page.getByRole('button', { name: 'Editar Tarefa atrasada' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Excluir Tarefa atrasada' })).toHaveCount(0);

  await page.getByRole('switch', { name: /Tarefa atrasada/ }).click();
  await expect(page.getByText('Tarefa atrasada: desligado.')).toBeVisible();
  expect(escrita(chamadas, 'PUT')).toMatchObject({ path: '/alertas/a1', corpo: { ativo: false } });

  await page.getByRole('button', { name: 'Excluir Antes da tarefa (60 minutos)' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click();
  await expect(page.getByText('Alerta excluído.')).toBeVisible();
  await expect(page.getByRole('button', { name: /Editar Antes da tarefa/ })).toHaveCount(0);
});

test('cria pelo formulário: tempo do tipo validado e canais escolhidos', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/alertas');
  await page.getByRole('button', { name: 'Novo alerta' }).click();

  const dialog = page.getByRole('dialog', { name: 'Novo alerta' });

  await expect(dialog.getByRole('textbox', { name: /Tempo/ })).toHaveCount(0);
  await dialog.getByRole('combobox', { name: /Avisar sobre/ }).click();
  await page.getByRole('option', { name: 'Antes da tarefa' }).click();
  await dialog.getByRole('textbox', { name: /Tempo/ }).fill('2');
  await dialog.getByRole('button', { name: 'Criar alerta' }).click();
  await expect(dialog.getByText('Escolha de 5 a 10080 minutos.')).toBeVisible();

  await dialog.getByRole('textbox', { name: /Tempo/ }).fill('45');
  await dialog.getByRole('combobox', { name: 'Por onde avisar' }).click();
  await page.getByRole('option', { name: 'Escolher os meios' }).click();
  await dialog.getByRole('checkbox', { name: 'E-mail na hora' }).click();
  await dialog.getByRole('button', { name: 'Criar alerta' }).click();
  await expect(page.getByText('Alerta criado.')).toBeVisible();

  expect(escrita(chamadas, 'POST').corpo).toEqual({
    tipo: 'crm.antes_da_tarefa',
    tempo: 45,
    prioridade: 'normal',
    canais: ['email'],
    destinatario: 'responsavel',
    ativo: true,
  });
});

test('erros do back: limite no formulário, tempo no campo e padrão ao excluir', async ({
  page,
}) => {
  await mockApi(page, {
    respostas: {
      'POST /alertas': erro(409, 'ALERTA_LIMITE', 'São até 20 alertas por empresa.'),
      'PUT /alertas/a2': erro(400, 'VALIDATION_ERROR', 'Dados inválidos', {
        tempo: ['Tempo recusado pelo back'],
      }),
      'DELETE /alertas/a2': erro(409, 'ALERTA_PADRAO', 'Um alerta padrão não pode ser apagado.'),
    },
  });

  await page.goto('/alertas');
  await page.getByRole('button', { name: 'Novo alerta' }).click();
  await page.getByRole('button', { name: 'Criar alerta' }).click();
  await expect(page.getByText('São até 20 alertas por empresa.')).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar' }).click();

  await page.getByRole('button', { name: /Editar Antes da tarefa/ }).click();
  await page.getByRole('textbox', { name: /Tempo/ }).fill('90');
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByText('Tempo recusado pelo back')).toBeVisible();
  await expect(page.getByRole('textbox', { name: /Tempo/ })).toHaveValue('90');
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Descartar' }).click();

  await page.getByRole('button', { name: /Excluir Antes da tarefa/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click();
  await expect(page.getByText('Um alerta padrão não pode ser apagado.')).toBeVisible();
});

test('assistente: conversa inteira, antes e depois, ajustar e confirmar', async ({ page }) => {
  const pergunta = 'Depois de quanto tempo (em minutos)?';
  const exemplo = { texto: '2 tarefas começando em breve' };
  const chamadas = await mockApi(page, {
    turnos: [
      { situacao: 'pergunta', texto: pergunta, campo: 'tempo' },
      {
        situacao: 'proposta',
        acao: 'alterar',
        dados: { tempo: 45 },
        sugeridos: [],
        previa: {
          texto: 'Antes da tarefa (45 minutos)',
          exemplo,
          antes: { texto: 'Antes da tarefa (60 minutos): hoje', exemplo },
        },
        salvar: { metodo: 'PUT', caminho: '/alertas/a2' },
        textoOriginal: 'mude o de antes da tarefa\n45',
      },
    ],
  });
  const falar = async (texto) => {
    await page.getByRole('textbox', { name: /Seu pedido|Sua resposta/ }).fill(texto);
    await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  };

  await page.goto('/alertas');
  await falar('mude o de antes da tarefa');
  await expect(page.getByText(pergunta)).toBeVisible();
  await falar('45');
  await expect(page.getByText('Antes da tarefa (60 minutos): hoje')).toBeVisible();

  expect(chamadas.filter(({ path }) => path === '/assistente/propostas')[1].corpo).toEqual({
    alvo: 'core.alertas',
    mensagens: [
      { autor: 'cliente', texto: 'mude o de antes da tarefa' },
      { autor: 'assistente', texto: pergunta },
      { autor: 'cliente', texto: '45' },
    ],
  });

  // Ajustar abre o formulário com a proposta; cancelar mantém a conversa.
  await page.getByRole('button', { name: 'Ajustar' }).click();
  await expect(page.getByRole('textbox', { name: /Tempo/ })).toHaveValue('45');
  await page.getByRole('button', { name: 'Cancelar' }).click();

  await page.getByRole('button', { name: 'Confirmar', exact: true }).click();
  await expect(page.getByText('Alerta salvo.')).toBeVisible();

  expect(escrita(chamadas, 'PUT')).toMatchObject({
    path: '/alertas/a2',
    corpo: { tempo: 45, textoOriginal: 'mude o de antes da tarefa\n45' },
  });
});

test('OPERADOR não abre a tela, mas escolhe o resumo diário', async ({ page }) => {
  const chamadas = await mockApi(page, { role: 'OPERADOR' });

  await page.goto('/alertas');
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('link', { name: 'Alertas' })).toHaveCount(0);

  await page.goto('/configuracoes');

  const resumo = page.getByRole('switch', { name: 'Receber o resumo diário' });

  await expect(resumo).toBeChecked();
  await resumo.click();
  await expect(page.getByText('Preferência salva.')).toBeVisible();
  await expect(resumo).not.toBeChecked();

  expect(escrita(chamadas, 'PUT')).toMatchObject({
    path: '/alertas/preferencia',
    corpo: { resumoDiario: false },
  });
});

for (const [rota, destino] of [
  ['/atendimento', /\/atendimento\/inbox$/],
  ['/atendimento/canais', /\/atendimento\/canais$/],
  ['/crm', /\/crm$/],
  ['/financeiro', /\/financeiro\/lancamentos$/],
]) {
  test(`sino: o alerta abre ${rota}`, async ({ page }) => {
    await mockApi(page, {
      notificacoes: [
        {
          id: 'n1',
          modulo: 'alertas',
          tipo: 'alerta.crm.tarefa_atrasada',
          titulo: '2 tarefas atrasadas',
          corpo: null,
          dados: { rota, alertaId: 'a1', prioridade: 'urgente', total: 2 },
          lida_em: null,
          created_at: '2026-12-22T10:00:00.000Z',
        },
      ],
    });

    await page.goto('/alertas');

    await page
      .getByRole('button', { name: /Notificações/ })
      .first()
      .click();

    await page.getByRole('button', { name: /^Não lida: Urgente: 2 tarefas atrasadas/ }).click();
    await expect(page).toHaveURL(destino);
  });
}

test('o botão do resumo abre a raiz, que leva ao Dashboard', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  await expect(page).toHaveURL(/\/dashboard$/);
});

test('alerta: fechar com algo mudado pede confirmação', async ({ page }) => {
  await mockApi(page);
  await page.goto('/alertas');
  await page.getByRole('button', { name: /Editar Antes da tarefa/ }).click();

  const dialogo = page.getByRole('dialog', { name: 'Editar alerta' });

  await esperarProtecaoDoRascunho(page, dialogo, dialogo.locator('#alerta-tempo'), '77');
});
