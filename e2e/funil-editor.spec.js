/**
 * @file E2E do editor de funil único (S2-009, T8): o lápis do quadro só para a gestão, abrir e fechar
 * por `?editar=funil` mantendo quadro, URL e foco, o botão voltar fechando, e o mesmo editor em
 * Configurações → Funis (com `?pipeline=` preservado). Back falso, sem servidor real.
 */
import { expect, test } from '@playwright/test';

import { etapa, itemDaEtapa, semAutomacao, usuario } from './helpers/funil';

const pipelines = [
  {
    id: 'p1',
    nome: 'Vendas',
    tipo: 'sales',
    position: 0,
    padrao: true,
    ativo: true,
    visivelOperador: true,
    oportunidades: 3,
    automacao: semAutomacao,
    status: [
      etapa('s1', 'novo', 'Novo', 'aberto', { staleDays: 7 }),
      etapa('s2', 'ganho', 'Ganho', 'ganho', { probabilidadePadrao: 100 }),
      etapa('s3', 'perdido', 'Perdido', 'perdido', { probabilidadePadrao: 0 }),
    ],
  },
  {
    id: 'p2',
    nome: 'Pós-venda',
    tipo: 'service',
    position: 1,
    padrao: false,
    ativo: true,
    visivelOperador: true,
    oportunidades: 0,
    automacao: {
      ativa: true,
      origemId: 'p1',
      statusInicial: 'entrada',
      regraDoDono: 'person_owner',
      donoId: null,
    },
    status: [
      etapa('t1', 'entrada', 'Entrada', 'aberto'),
      etapa('t2', 'concluido', 'Concluído', 'ganho'),
      etapa('t3', 'cancelado', 'Cancelado', 'perdido'),
    ],
  },
];

async function mockApi(page, role) {
  const user = usuario(role);
  const quadro = '/kanban/quadros/crm_oportunidades';

  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api/, '');
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/crm/configuracoes/pipelines') {
      data = pipelines;
    } else if (path.startsWith(`${quadro}/`) && path.endsWith('/colunas')) {
      data = pipelines
        .find((item) => path.includes(`/${item.id}/`))
        .status.map(({ key, label, category }) => ({
          ref: key,
          nome: label,
          categoria: category,
          ativa: true,
        }));
    } else if (path.endsWith('/cards/busca')) {
      data = { proximoCursor: null, itens: [] };
    } else if (path.endsWith('/resumo')) {
      data = { total: 0, soma: 0 };
    } else if (path.startsWith('/notificacoes')) {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/crm/usuarios') {
      data = [{ id: 'u1', nome: 'Dora Dona' }];
    }

    await route.fulfill({ json: { statusCode: 200, data } });
  });
}

const editor = (page, nome) => page.getByRole('dialog', { name: nome });
const lapis = (page) => page.getByRole('button', { name: 'Editar funil' });

test('o lápis aparece para o DONO, abre por ?editar=funil e fecha mantendo quadro, URL e foco', async ({
  page,
}) => {
  await mockApi(page, 'DONO');
  await page.goto('/kanban/pipeline/p1?busca=ana');

  await expect(page.getByRole('heading', { name: 'Novo' })).toBeVisible();
  await lapis(page).click();

  const painel = editor(page, 'Funil Vendas');

  await expect(painel).toBeVisible();
  await expect(page).toHaveURL(/\/crm\/negocios\?busca=ana&pipeline=p1&editar=funil$/);

  for (const aba of ['Etapas', 'Automações', 'Acesso']) {
    await expect(painel.getByRole('tab', { name: aba })).toBeVisible();
  }

  await expect(painel.getByText('Esfria após 7 dias')).toBeVisible();

  await expect(painel.getByRole('link', { name: 'Layout do lead' })).toHaveAttribute(
    'href',
    '/crm/configuracoes/layout',
  );

  await painel.getByRole('tab', { name: 'Automações' }).click();

  await expect(
    painel.getByRole('switch', { name: 'Ao ganhar, criar negócio no pós-venda' }),
  ).toBeVisible();

  await painel.getByRole('tab', { name: 'Acesso' }).click();
  await expect(painel.getByRole('switch', { name: 'Visível para operadores' })).toBeChecked();

  await page.keyboard.press('Escape');
  await expect(painel).toBeHidden();
  await expect(page).toHaveURL(/\/crm\/negocios\?busca=ana&pipeline=p1$/);
  await expect(page.getByRole('heading', { name: 'Novo' })).toBeVisible();
  await expect(lapis(page)).toBeFocused();
});

test('o botão voltar do navegador fecha o editor, e a URL direta o abre', async ({ page }) => {
  await mockApi(page, 'DONO');
  await page.goto('/kanban/pipeline/p1');
  await lapis(page).click();
  await expect(editor(page, 'Funil Vendas')).toBeVisible();

  await page.goBack();
  await expect(editor(page, 'Funil Vendas')).toBeHidden();
  await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=p1$/);

  await page.goto('/kanban/pipeline/p1?editar=funil');
  await expect(editor(page, 'Funil Vendas')).toBeVisible();
});

test('o OPERADOR não vê o lápis, nem abre o editor pela URL do quadro', async ({ page }) => {
  await mockApi(page, 'OPERADOR');
  await page.goto('/kanban/pipeline/p1?editar=funil');

  await expect(page.getByRole('heading', { name: 'Novo' })).toBeVisible();
  await expect(lapis(page)).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: /Funil/ })).toHaveCount(0);
});

test('Configurações → Funis abre o mesmo editor e mantém ?pipeline=', async ({ page }) => {
  await mockApi(page, 'DONO');
  await page.goto('/crm/configuracoes/pipelines?pipeline=p2');

  await page.getByRole('button', { name: 'Editar funil Pós-venda' }).click();

  const painel = editor(page, 'Funil Pós-venda');

  await expect(painel).toBeVisible();
  await expect(page).toHaveURL(/\/crm\/configuracoes\/pipelines\?pipeline=p2&editar=funil$/);

  await painel.getByRole('tab', { name: 'Automações' }).click();
  await expect(painel.getByRole('button', { name: 'Salvar automação' })).toBeVisible();

  await painel.getByRole('tab', { name: 'Acesso' }).click();
  await expect(painel.getByRole('switch', { name: 'Visível para operadores' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(painel).toBeHidden();
  await expect(page).toHaveURL(/\/crm\/configuracoes\/pipelines\?pipeline=p2$/);
  await expect(page.getByRole('button', { name: 'Editar funil Pós-venda' })).toBeFocused();
});

test('em Configurações, o OPERADOR abre o editor só para leitura', async ({ page }) => {
  await mockApi(page, 'OPERADOR');
  await page.goto('/crm/configuracoes/pipelines?pipeline=p1&editar=funil');

  const painel = editor(page, 'Funil Vendas');

  await expect(painel).toBeVisible();
  await painel.getByRole('tab', { name: 'Acesso' }).click();
  await expect(painel.getByRole('switch')).toHaveCount(0);
  await expect(page.getByText('Edite um funil')).toHaveCount(0);
});

// ---------------------------------------------------------------------------
// Aba Etapas editável (S2-009, T9 e T10): back falso com estado.

function mockEtapas(page) {
  const chamadas = [];
  const user = usuario('DONO');
  const status = [
    etapa('s1', 'novo', 'Novo', 'aberto', { position: 0, probabilidadePadrao: 10 }),
    etapa('s4', 'proposta', 'Proposta', 'aberto', {
      position: 1,
      probabilidadePadrao: 50,
      usos: 3,
      usosForaDoQuadro: 1,
    }),
    etapa('s2', 'ganho', 'Ganho', 'ganho', { position: 2, probabilidadePadrao: 100 }),
    etapa('s3', 'perdido', 'Perdido', 'perdido', { position: 3, probabilidadePadrao: 0 }),
  ];
  const funil = { ...pipelines[0], status };
  let movidasAteAgora = 0;

  const resposta = (json) => ({ json: { statusCode: 200, data: json } });

  page.route('**/api/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname.replace(/^\/api/, '');
    const corpo = req.postDataJSON?.() ?? null;
    const base = '/crm/configuracoes/pipelines/p1/status';

    if (req.method() !== 'GET' && path.startsWith('/crm/configuracoes/pipelines')) {
      chamadas.push({ metodo: req.method(), path, corpo });
    }

    if (path === '/auth/session') {
      return route.fulfill(resposta({ accessToken: 'test-access-token', user }));
    }

    if (path === '/me') {
      return route.fulfill(resposta(user));
    }

    if (path === '/crm/configuracoes/pipelines') {
      return route.fulfill(resposta([funil, pipelines[1]]));
    }

    if (path === '/crm/configuracoes/listas') {
      return route.fulfill(
        resposta({
          status: [],
          motivo_perda: [{ id: 'm1', key: 'preco', label: 'Preço', ativo: true, usos: 0 }],
        }),
      );
    }

    if (req.method() === 'POST' && path === base) {
      const nova = etapa(`n${status.length}`, 'nova', corpo.label, 'aberto', {
        probabilidadePadrao: corpo.probabilidadePadrao ?? 10,
      });

      status.push(nova);

      return route.fulfill(resposta(nova));
    }

    if (req.method() === 'PUT' && path === `${base}/ordem`) {
      status.sort((a, b) => corpo.ids.indexOf(a.id) - corpo.ids.indexOf(b.id));

      return route.fulfill(resposta(status));
    }

    if (req.method() === 'PUT' && path.startsWith(`${base}/`)) {
      const alvo = status.find((item) => path.endsWith(`/${item.id}`));

      Object.assign(alvo, corpo);

      return route.fulfill(resposta(alvo));
    }

    if (req.method() === 'POST' && path.endsWith('/mover-negocios')) {
      const alvo = status.find((item) => path.includes(`/${item.id}/`));

      movidasAteAgora += 1;

      if (movidasAteAgora === 1) {
        alvo.usos = 1;

        return route.fulfill(
          resposta({
            movidos: 2,
            ignorados: 0,
            falhas: [
              {
                oportunidadeId: 'o9',
                motivo: 'Falta preencher o telefone',
                codigo: 'CAMPOS_OBRIGATORIOS',
              },
            ],
          }),
        );
      }

      alvo.usos = 0;

      return route.fulfill(resposta({ movidos: 1, ignorados: 0, falhas: [] }));
    }

    let data = [];

    if (path.startsWith('/kanban/quadros/crm_oportunidades/') && path.endsWith('/colunas')) {
      data = status.map(({ key, label, category }) => ({
        ref: key,
        nome: label,
        categoria: category,
        ativa: true,
      }));
    } else if (path.endsWith('/cards/busca')) {
      data = { proximoCursor: null, itens: [] };
    } else if (path.endsWith('/resumo')) {
      data = { total: 0, soma: 0 };
    } else if (path.startsWith('/notificacoes')) {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    }

    return route.fulfill(resposta(data));
  });

  return { chamadas };
}

async function abrirEtapas(page) {
  await page.goto('/kanban/pipeline/p1?editar=funil');

  const painel = editor(page, 'Funil Vendas');

  await expect(painel.getByRole('list', { name: 'Etapas de Vendas' })).toBeVisible();

  return painel;
}

const nomesDasEtapas = (painel) =>
  painel.getByRole('list', { name: 'Etapas de Vendas' }).getByRole('button', { name: /^Renomear/ });

test('adiciona uma etapa entre outras pelo menu dela e renomeia em 1 clique + Enter', async ({
  page,
}) => {
  const { chamadas } = mockEtapas(page);
  const painel = await abrirEtapas(page);

  // Adicionar no meio: "⋯" (1), "Inserir etapa abaixo" (2) e "Adicionar etapa" (3).
  await (await itemDaEtapa(page, painel, 'Novo', 'Inserir etapa abaixo')).click();
  await page.getByLabel('Nome da etapa').fill('Qualificação');

  await page
    .getByRole('dialog', { name: 'Nova etapa' })
    .getByRole('button', { name: 'Adicionar etapa' })
    .click();

  await expect(painel.getByText('Qualificação').first()).toBeVisible();
  await expect(nomesDasEtapas(painel)).toHaveText(['Novo', 'Qualificação', 'Proposta']);

  expect(chamadas.map((c) => `${c.metodo} ${c.path.split('/status')[1]}`)).toEqual([
    'POST ',
    'PUT /ordem',
  ]);

  expect(chamadas[1].corpo.ids).toEqual(['s1', 'n4', 's4', 's2', 's3']);

  // Renomear: clique no nome (1), digita e Enter.
  await painel.getByRole('button', { name: 'Renomear etapa Qualificação' }).click();
  await painel.getByLabel('Nome da etapa Qualificação').fill('Diagnóstico');
  await page.keyboard.press('Enter');

  await expect(painel.getByRole('button', { name: 'Renomear etapa Diagnóstico' })).toBeVisible();
  expect(chamadas.at(-1)).toMatchObject({ metodo: 'PUT', corpo: { label: 'Diagnóstico' } });
});

test('reordena arrastando enviando todos os ids, com Ganho e Perdido sempre no fim', async ({
  page,
}) => {
  const { chamadas } = mockEtapas(page);
  const painel = await abrirEtapas(page);

  const origem = await painel.getByRole('button', { name: 'Reordenar Novo' }).boundingBox();
  const destino = await painel.getByRole('button', { name: 'Reordenar Proposta' }).boundingBox();

  await page.mouse.move(origem.x + origem.width / 2, origem.y + origem.height / 2);
  await page.mouse.down();
  await page.mouse.move(origem.x + 40, origem.y + 4, { steps: 4 });
  await page.mouse.move(destino.x + destino.width + 20, destino.y + 4, { steps: 12 });
  await page.mouse.up();

  await expect(nomesDasEtapas(painel)).toHaveText(['Proposta', 'Novo']);

  expect(chamadas.at(-1)).toMatchObject({
    metodo: 'PUT',
    corpo: { ids: ['s4', 's1', 's2', 's3'] },
  });
});

test('Ganho e Perdido ficam numa zona final sem arrastar nem desativar, mas renomeiam', async ({
  page,
}) => {
  const { chamadas } = mockEtapas(page);
  const painel = await abrirEtapas(page);
  const finais = painel.getByRole('region', { name: 'Etapas finais' });

  await expect(finais.getByText('Ganho').first()).toBeVisible();
  await expect(finais.getByText('Perdido').first()).toBeVisible();
  await expect(painel.getByRole('button', { name: 'Reordenar Ganho' })).toHaveCount(0);
  await expect(painel.getByRole('button', { name: 'Reordenar Perdido' })).toHaveCount(0);

  await expect(
    painel.getByRole('button', { name: /^Mais ações da etapa (Ganho|Perdido)/ }),
  ).toHaveCount(0);

  await finais.getByRole('button', { name: 'Renomear etapa Ganho' }).click();
  await finais.getByLabel('Nome da etapa Ganho').fill('Fechado');
  await page.keyboard.press('Enter');

  await expect(finais.getByRole('button', { name: 'Renomear etapa Fechado' })).toBeVisible();
  expect(chamadas.at(-1)).toMatchObject({ corpo: { label: 'Fechado' } });
});

test('painel de edição: ganho trava a probabilidade e aberta valida 0 a 100', async ({ page }) => {
  const { chamadas } = mockEtapas(page);
  const painel = await abrirEtapas(page);

  await painel.getByRole('button', { name: 'Editar etapa Ganho' }).click();
  await expect(painel.getByLabel('Probabilidade (%)')).toBeDisabled();
  await expect(painel.getByLabel('Probabilidade (%)')).toHaveValue('100');
  await painel.getByRole('button', { name: 'Fechar edição' }).click();

  await painel.getByRole('button', { name: 'Editar etapa Novo' }).click();

  // A edição de Ganho ainda está fechando: cada uma é uma região própria.
  const edicao = painel.getByRole('region', { name: 'Editar etapa Novo' });

  await edicao.getByLabel('Probabilidade (%)').fill('150');
  await edicao.getByRole('button', { name: 'Salvar etapa' }).click();
  await expect(edicao.getByText(/0 a 100/).first()).toBeVisible();
  expect(chamadas).toHaveLength(0);

  await edicao.getByLabel('Probabilidade (%)').fill('35');
  await edicao.getByRole('button', { name: 'Salvar etapa' }).click();
  await expect(painel.getByText('Etapa "Novo" atualizada.')).toBeVisible();
  expect(chamadas.at(-1)).toMatchObject({ corpo: { probabilidadePadrao: 35 } });
});

test('desativa e reativa uma etapa sem negócios, direto, sem diálogo', async ({ page }) => {
  const { chamadas } = mockEtapas(page);
  const painel = await abrirEtapas(page);

  await (await itemDaEtapa(page, painel, 'Novo', 'Desativar')).click();
  await expect(page.getByRole('dialog', { name: 'Desativar etapa em uso' })).toHaveCount(0);
  await expect(await itemDaEtapa(page, painel, 'Novo', 'Reativar')).toBeVisible();
  await page.keyboard.press('Escape');
  expect(chamadas.at(-1)).toMatchObject({ corpo: { ativo: false } });

  await (await itemDaEtapa(page, painel, 'Novo', 'Reativar')).click();
  await expect(await itemDaEtapa(page, painel, 'Novo', 'Desativar')).toBeVisible();
  await page.keyboard.press('Escape');
  expect(chamadas.at(-1)).toMatchObject({ corpo: { ativo: true } });
});

test('etapa em uso: mostra os usos, move os negócios com falha parcial e só então desativa', async ({
  page,
}) => {
  const { chamadas } = mockEtapas(page);
  const painel = await abrirEtapas(page);

  await (await itemDaEtapa(page, painel, 'Proposta', 'Desativar')).click();

  const dialogo = page.getByRole('dialog', { name: 'Desativar etapa em uso' });

  await expect(dialogo.getByText(/3 negócios no quadro/)).toBeVisible();
  await expect(dialogo.getByText(/1 negócio arquivado ou na lixeira ainda depende/)).toBeVisible();
  await expect(dialogo.getByRole('button', { name: 'Desativar etapa' })).toHaveCount(0);
  expect(chamadas).toHaveLength(0);

  await dialogo.getByRole('button', { name: 'Mover negócios para…' }).click();
  await expect(dialogo.getByText('Escolha a etapa de destino')).toBeVisible();

  await dialogo.getByRole('combobox', { name: 'Etapa de destino' }).click();
  await page.getByRole('option', { name: 'Novo' }).click();
  await dialogo.getByRole('button', { name: 'Mover negócios para…' }).click();

  await expect(dialogo.getByText('2 negócios movidos.')).toBeVisible();
  await expect(dialogo.getByText(/Falta preencher o telefone/)).toBeVisible();
  await expect(dialogo.getByText(/1 negócio no quadro/)).toBeVisible();

  expect(chamadas[0]).toMatchObject({
    metodo: 'POST',
    corpo: { destinoOpcaoId: 's1' },
  });

  expect(chamadas[0].corpo.campos).toBeUndefined();

  await dialogo.getByRole('button', { name: 'Mover negócios para…' }).click();
  await expect(dialogo.getByText('1 negócio movido.')).toBeVisible();
  await dialogo.getByRole('button', { name: 'Desativar etapa' }).click();

  await expect(dialogo).toBeHidden();
  await expect(await itemDaEtapa(page, painel, 'Proposta', 'Reativar')).toBeVisible();
  await page.keyboard.press('Escape');
  expect(chamadas.at(-1)).toMatchObject({ metodo: 'PUT', corpo: { ativo: false } });
});

test('mover para Perdido pede o motivo e o envia em campos', async ({ page }) => {
  const { chamadas } = mockEtapas(page);
  const painel = await abrirEtapas(page);

  await (await itemDaEtapa(page, painel, 'Proposta', 'Desativar')).click();

  const dialogo = page.getByRole('dialog', { name: 'Desativar etapa em uso' });

  await dialogo.getByRole('combobox', { name: 'Etapa de destino' }).click();
  await page.getByRole('option', { name: 'Perdido' }).click();
  await dialogo.getByRole('button', { name: 'Mover negócios para…' }).click();
  await expect(dialogo.getByText('Escolha o motivo da perda')).toBeVisible();
  expect(chamadas).toHaveLength(0);

  await dialogo.getByRole('combobox', { name: /Motivo da perda/ }).click();
  await page.getByRole('option', { name: 'Preço' }).click();
  await dialogo.getByRole('button', { name: 'Mover negócios para…' }).click();

  await expect(dialogo.getByText('2 negócios movidos.')).toBeVisible();
  expect(chamadas[0].corpo).toEqual({ destinoOpcaoId: 's3', campos: { motivoPerda: 'preco' } });
});

// ---------------------------------------------------------------------------
// Rascunho da edição de uma etapa: nada digitado some sem perguntar.

const descarte = (page) => page.getByRole('alertdialog', { name: /Descartar alterações/ });

async function editarNovo(page, painel, texto) {
  await painel.getByRole('button', { name: 'Editar etapa Novo' }).click();

  const nome = painel
    .getByRole('region', { name: 'Editar etapa Novo' })
    .getByRole('textbox', { name: 'Nome da etapa' });

  await nome.fill(texto);

  return nome;
}

test('edição de etapa não salva: trocar de aba, abrir outra etapa, sair por link e fechar pedem confirmação', async ({
  page,
}) => {
  const { chamadas } = mockEtapas(page);
  const painel = await abrirEtapas(page);
  const nome = await editarNovo(page, painel, 'Primeiro contato');

  const saidas = [
    () => painel.getByRole('tab', { name: 'Automações' }).click(),
    () => painel.getByRole('button', { name: 'Editar etapa Proposta' }).click(),
    () => painel.getByRole('button', { name: 'Fechar edição' }).click(),
    () => painel.getByRole('link', { name: 'Configurações → Regras de campo' }).click(),
    () => page.keyboard.press('Escape'),
  ];

  for (const sair of saidas) {
    await sair();
    await expect(descarte(page)).toBeVisible();
    await descarte(page).getByRole('button', { name: 'Continuar editando' }).click();
    await expect(descarte(page)).toBeHidden();
    await expect(nome).toHaveValue('Primeiro contato');
  }

  await painel.getByRole('tab', { name: 'Automações' }).click();
  await descarte(page).getByRole('button', { name: 'Descartar alterações' }).click();

  await expect(painel.getByRole('tab', { name: 'Automações' })).toHaveAttribute(
    'aria-selected',
    'true',
  );

  expect(chamadas).toHaveLength(0);
});

test('edição de etapa sem mudança, ou já salva, fecha sem perguntar', async ({ page }) => {
  mockEtapas(page);

  const painel = await abrirEtapas(page);

  await editarNovo(page, painel, 'Primeiro contato');
  await painel.getByRole('button', { name: 'Salvar etapa' }).click();
  await expect(painel.getByText('Etapa "Novo" atualizada.')).toBeVisible();

  await painel.getByRole('button', { name: 'Editar etapa Proposta' }).click();
  await expect(painel.getByRole('region', { name: 'Editar etapa Proposta' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(painel).toBeHidden();
  await expect(descarte(page)).toHaveCount(0);
});

for (const { tela, abrir, volta } of [
  {
    tela: 'no quadro',
    abrir: async (page) => {
      await page.goto('/crm/negocios?pipeline=p1');
      await lapis(page).click();
    },
    volta: /\/crm\/negocios\?pipeline=p1$/,
  },
  {
    tela: 'em Configurações',
    abrir: async (page) => {
      await page.goto('/crm/configuracoes/pipelines?pipeline=p1');
      await page.getByRole('button', { name: 'Editar funil Vendas' }).click();
    },
    volta: /\/crm\/configuracoes\/pipelines\?pipeline=p1$/,
  },
]) {
  test(`o botão voltar do navegador, ${tela}, pergunta antes de descartar o rascunho`, async ({
    page,
  }) => {
    mockEtapas(page);
    await abrir(page);

    const painel = editor(page, 'Funil Vendas');
    const nome = await editarNovo(page, painel, 'Primeiro contato');

    // Duas vezes: a primeira recusa não pode gastar a proteção.
    for (let vez = 0; vez < 2; vez += 1) {
      await page.evaluate(() => window.history.back());
      await expect(descarte(page)).toBeVisible();
      await expect(page).toHaveURL(/editar=funil$/);
      await descarte(page).getByRole('button', { name: 'Continuar editando' }).click();
      await expect(descarte(page)).toBeHidden();
      await expect(nome).toHaveValue('Primeiro contato');
    }

    await page.evaluate(() => window.history.back());
    await descarte(page).getByRole('button', { name: 'Descartar alterações' }).click();
    await expect(painel).toBeHidden();
    await expect(page).toHaveURL(volta);

    // O histórico continua certo: avançar reabre o editor, já sem o rascunho.
    await page.goForward();
    await expect(painel).toBeVisible();
    await expect(painel.getByRole('button', { name: 'Renomear etapa Novo' })).toBeVisible();
    await page.goBack();
    await expect(painel).toBeHidden();
    await expect(descarte(page)).toHaveCount(0);
  });
}
