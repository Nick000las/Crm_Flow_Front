/**
 * @file E2E do Pós-venda configurado no funil de origem (S2-011): na aba Automações de um funil de
 * Vendas, "Ao ganhar, criar negócio em [Pós-venda]" grava no destino; avisa quando o destino já recebe
 * de outra origem; bloqueia o segundo destino para a mesma origem (criaria dois cards); mostra a
 * mensagem do back. Back falso com estado, sem servidor real.
 */
import { expect, test } from '@playwright/test';

import { etapa, resposta, respostaDoQuadro, semAutomacao, usuario } from './helpers/funil';

const funil = (id, nome, tipo, padrao, status, automacao = semAutomacao) => ({
  id,
  nome,
  tipo,
  position: padrao ? 0 : 1,
  padrao,
  ativo: true,
  visivelOperador: true,
  oportunidades: 0,
  automacao: { ...automacao },
  status,
});

const abertoGanho = (prefixo, aberto) => [
  etapa(`${prefixo}1`, aberto.key, aberto.label, 'aberto'),
  etapa(`${prefixo}2`, `ganho_${prefixo}`, 'Concluído', 'ganho'),
];

/** `funis`: a lista inicial; `erroDoPut`: o back recusa com essa mensagem em `automacao.origemId`. */
function mockApi(page, { funis, role = 'DONO', erroDoPut = null }) {
  const user = usuario(role);
  const chamadas = [];

  page.route('**/api/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname.replace(/^\/api/, '');

    if (path === '/auth/session') {
      return route.fulfill(resposta({ accessToken: 'test-access-token', user }));
    }

    if (path === '/me') {
      return route.fulfill(resposta(user));
    }

    if (path === '/crm/usuarios') {
      return route.fulfill(resposta([{ id: 'u1', nome: 'Dora Dona' }]));
    }

    if (path === '/crm/configuracoes/pipelines/modelos') {
      return route.fulfill(resposta({ limite: 5, usados: funis.length, modelos: [] }));
    }

    if (req.method() === 'PUT' && path.startsWith('/crm/configuracoes/pipelines/')) {
      const corpo = req.postDataJSON();

      chamadas.push({ path, corpo });

      if (erroDoPut) {
        return route.fulfill({
          status: 400,
          json: {
            statusCode: 400,
            error: { message: erroDoPut, fields: { 'automacao.origemId': erroDoPut } },
          },
        });
      }

      const alvo = funis.find((item) => path.endsWith(`/${item.id}`));

      alvo.automacao = { ...alvo.automacao, ...corpo.automacao };

      return route.fulfill(resposta(alvo));
    }

    if (path === '/crm/configuracoes/pipelines') {
      return route.fulfill(resposta(funis));
    }

    if (path === '/crm/configuracoes/listas') {
      return route.fulfill(resposta({ status: [], motivo_perda: [] }));
    }

    const alvo = funis.find((item) => path.includes(`/quadros/crm_oportunidades/${item.id}/`));

    return route.fulfill(resposta(respostaDoQuadro(path, alvo?.status)));
  });

  return { chamadas };
}

const editor = (page) => page.getByRole('dialog', { name: 'Funil Vendas' });

const base = () => [
  funil('p1', 'Vendas', 'sales', true, [
    etapa('a1', 'novo', 'Novo', 'aberto'),
    etapa('a2', 'ganho', 'Ganho', 'ganho'),
  ]),
  funil(
    'p2',
    'Pós-venda',
    'service',
    false,
    abertoGanho('b', { key: 'aguardando', label: 'Aguardando início' }),
  ),
];

async function abrirAutomacoes(page) {
  await page.goto('/kanban/pipeline/p1?editar=funil');
  await editor(page).getByRole('tab', { name: 'Automações' }).click();
}

test('o DONO liga "Ao ganhar, criar negócio em Pós-venda" no funil de Vendas e grava no destino', async ({
  page,
}) => {
  const { chamadas } = mockApi(page, { funis: base() });

  await abrirAutomacoes(page);

  const painel = editor(page);

  await painel.getByRole('combobox', { name: 'Ao ganhar, criar negócio em' }).click();
  await page.getByRole('option', { name: 'Pós-venda' }).click();

  await expect(
    painel.getByRole('switch', { name: 'Ao ganhar, criar negócio em Pós-venda' }),
  ).toBeChecked();

  await painel.getByRole('combobox', { name: 'Etapa inicial' }).click();
  await page.getByRole('option', { name: 'Aguardando início' }).click();
  await painel.getByRole('button', { name: 'Salvar automação' }).click();

  await expect(page.getByText('Automação salva.')).toBeVisible();
  expect(chamadas).toHaveLength(1);

  expect(chamadas[0]).toMatchObject({
    path: '/crm/configuracoes/pipelines/p2',
    corpo: { automacao: { ativa: true, origemId: 'p1', statusInicial: 'aguardando' } },
  });
});

test('destino que já recebe de outra origem avisa que passa a receber só desta', async ({
  page,
}) => {
  const funis = [
    ...base(),
    funil('p3', 'Renovação', 'sales', false, [etapa('c1', 'novo_2', 'Contato', 'aberto')]),
  ];

  funis[1].automacao = {
    ativa: true,
    origemId: 'p3',
    statusInicial: 'aguardando',
    regraDoDono: 'person_owner',
    donoId: null,
  };

  mockApi(page, { funis });

  await abrirAutomacoes(page);
  await editor(page).getByRole('combobox', { name: 'Ao ganhar, criar negócio em' }).click();
  await page.getByRole('option', { name: 'Pós-venda' }).click();

  await expect(
    editor(page).getByText(
      '"Pós-venda" hoje recebe as vendas ganhas de "Renovação". Ao salvar, passa a receber só de "Vendas".',
    ),
  ).toBeVisible();
});

test('dois destinos para a mesma origem: o segundo é bloqueado e a mensagem diz o que fazer', async ({
  page,
}) => {
  const funis = [
    ...base(),
    funil('p3', 'Suporte', 'service', false, abertoGanho('c', { key: 'fila', label: 'Fila' })),
  ];

  funis[1].automacao = {
    ativa: true,
    origemId: 'p1',
    statusInicial: 'aguardando',
    regraDoDono: 'person_owner',
    donoId: null,
  };

  const { chamadas } = mockApi(page, { funis });

  await abrirAutomacoes(page);

  // O Pós-venda que já recebe de Vendas vem escolhido.
  await expect(
    editor(page).getByRole('combobox', { name: 'Ao ganhar, criar negócio em' }),
  ).toContainText('Pós-venda');

  await editor(page).getByRole('combobox', { name: 'Ao ganhar, criar negócio em' }).click();
  await page.getByRole('option', { name: 'Suporte' }).click();

  await expect(
    editor(page).getByText(/"Pós-venda" já cria um negócio quando "Vendas" ganha/),
  ).toBeVisible();

  await expect(editor(page).getByText(/cada venda ganha criaria dois negócios/)).toBeVisible();
  await expect(editor(page).getByRole('button', { name: 'Salvar automação' })).toBeDisabled();
  expect(chamadas).toHaveLength(0);
});

test('o back recusa a automação: a mensagem aparece no formulário', async ({ page }) => {
  mockApi(page, {
    funis: base(),
    erroDoPut: 'O funil "Suporte" já cria um negócio ao ganhar "Vendas".',
  });

  await abrirAutomacoes(page);
  await editor(page).getByRole('combobox', { name: 'Ao ganhar, criar negócio em' }).click();
  await page.getByRole('option', { name: 'Pós-venda' }).click();

  await expect(
    editor(page).getByRole('switch', { name: 'Ao ganhar, criar negócio em Pós-venda' }),
  ).toBeChecked();

  await editor(page).getByRole('combobox', { name: 'Etapa inicial' }).click();
  await page.getByRole('option', { name: 'Aguardando início' }).click();
  await editor(page).getByRole('button', { name: 'Salvar automação' }).click();

  await expect(
    editor(page).getByText('O funil "Suporte" já cria um negócio ao ganhar "Vendas".'),
  ).toBeVisible();
});

test('o OPERADOR só lê: sem seletor nem formulário de automação', async ({ page }) => {
  mockApi(page, { funis: base(), role: 'OPERADOR' });

  await page.goto('/crm/configuracoes/pipelines?pipeline=p1&editar=funil');
  await editor(page).getByRole('tab', { name: 'Automações' }).click();

  await expect(editor(page).getByRole('combobox')).toHaveCount(0);

  await expect(
    editor(page).getByText('Nenhuma automação de pós-venda liga este funil a outro.'),
  ).toBeVisible();
});
