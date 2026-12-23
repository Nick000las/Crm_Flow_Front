/**
 * @file E2E da seção Catálogo do Atendimento (S2-AJ02), com a API mockada no contrato do back:
 * lista com busca e filtros, criar item com composição, erro de validação que ensina, 409 de versão,
 * prévia de importação (linha com erro bloqueia, linha válida libera), arquivar com confirmação,
 * exportar, operador só lendo e ausência de rolagem horizontal no celular.
 */
import { expect, test } from '@playwright/test';

const usuario = (role) => ({
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['atendimento', 'crm'],
  featuresAtivas: ['crm.catalogo', 'atendimento.ia'],
});

const LIMITES = { itensPorEmpresa: 500, componentesPorItem: 30, linhasDaImportacao: 500 };

const item = (n, extra = {}) => ({
  id: `i${n}`,
  nome: `Item ${n}`,
  tipo: 'servico',
  codigo: `COD-${n}`,
  categoria: 'Cabelo',
  descricaoCurta: null,
  descricao: null,
  preco: { centavos: 5000, aPartirDe: false },
  moeda: 'BRL',
  unidade: null,
  precoEspecial: null,
  precoVigente: { centavos: 5000, aPartirDe: false, especial: false },
  composicao: [],
  prazo: null,
  ativo: true,
  arquivado: false,
  arquivadoEm: null,
  ordem: 0,
  versao: 1,
  atualizadoPor: null,
  criadoEm: '2026-12-01T10:00:00.000Z',
  atualizadoEm: '2026-12-01T10:00:00.000Z',
  ...extra,
});

const ITENS = [
  item(1, {
    nome: 'Corte masculino',
    composicao: [
      { nome: 'Lavagem', inclusao: 'incluso', precoAdicionalCentavos: null, quantidade: null },
      { nome: 'Hidratação', inclusao: 'opcional', precoAdicionalCentavos: 5000, quantidade: null },
    ],
    prazo: { texto: 'até 1 hora', valor: 1, unidade: 'horas' },
  }),
  item(2, { nome: 'Shampoo', tipo: 'produto', categoria: 'Produtos', ativo: false }),
  item(3, { nome: 'Coloração antiga', arquivado: true, ativo: false }),
];

/** API em memória no contrato do back (`/crm/catalogo/...`). */
async function mockApi(page, { role = 'DONO', itens = ITENS, conflitoDeVersao = false } = {}) {
  const user = usuario(role);
  const estado = { itens: structuredClone(itens) };
  const chamadas = {
    criar: [],
    editar: [],
    arquivar: [],
    desarquivar: [],
    previa: [],
    importar: [],
  };

  const lista = () => ({
    itens: estado.itens,
    truncado: false,
    total: estado.itens.length,
    limites: LIMITES,
    categorias: [...new Set(estado.itens.map((i) => i.categoria).filter(Boolean))],
  });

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
    } else if (path === '/crm/catalogo/itens' && metodo === 'GET') {
      data = lista();
    } else if (path === '/crm/catalogo/itens' && metodo === 'POST') {
      const corpo = request.postDataJSON();

      chamadas.criar.push(corpo);

      const novo = item(estado.itens.length + 1, { ...corpo, versao: 1 });

      estado.itens.push(novo);
      data = novo;
      status = 201;
    } else if (path === '/crm/catalogo/exportacao') {
      data = { nomeDoArquivo: 'catalogo-2026-12-12.csv', conteudo: 'nome;tipo\nCorte;servico\n' };
    } else if (path === '/crm/catalogo/importacao/previa') {
      const { texto } = request.postDataJSON();

      chamadas.previa.push(texto);

      const comErro = texto.includes('ERRO');

      data = {
        linhas: [
          { numero: 2, acao: 'criar', nome: 'Corte novo', item: {}, erros: [] },
          comErro
            ? {
                numero: 3,
                acao: 'erro',
                nome: 'Barba',
                item: null,
                erros: [{ coluna: 'preco', mensagem: 'Preço inválido: use 50,00.' }],
              }
            : { numero: 3, acao: 'atualizar', nome: 'Barba', item: {}, erros: [] },
        ],
        resumo: { total: 2, criar: 1, atualizar: comErro ? 0 : 1, comErro: comErro ? 1 : 0 },
        podeImportar: !comErro,
        colunasReconhecidas: ['nome', 'preco'],
        colunasIgnoradas: ['cor'],
      };
    } else if (path === '/crm/catalogo/importacao' && metodo === 'POST') {
      chamadas.importar.push(request.postDataJSON().texto);
      data = { criados: 1, atualizados: 1 };
    } else if (/^\/crm\/catalogo\/itens\/[^/]+\/(arquivar|desarquivar)$/.test(path)) {
      const [, id, acao] = /itens\/([^/]+)\/(arquivar|desarquivar)$/.exec(path);
      const alvo = estado.itens.find((i) => i.id === id);

      chamadas[acao].push(id);
      alvo.arquivado = acao === 'arquivar';
      alvo.ativo = false;
      data = alvo;
    } else if (/^\/crm\/catalogo\/itens\/[^/]+$/.test(path) && metodo === 'PUT') {
      chamadas.editar.push(request.postDataJSON());

      if (conflitoDeVersao) {
        status = 409;

        data = {
          statusCode: 409,
          error: {
            code: 'RESOURCE_CONFLICT',
            message: 'Este item mudou desde que você abriu. Recarregue para ver a versão atual.',
            fields: { versao: ['Este item mudou desde que você abriu.'] },
          },
        };
      } else {
        data = { ...estado.itens[0], ...request.postDataJSON() };
      }
    } else if (/^\/crm\/catalogo\/itens\/[^/]+$/.test(path) && metodo === 'GET') {
      data = { ...estado.itens[0], nome: 'Corte masculino (versão nova)', versao: 2 };
    }

    await route.fulfill({ status, json: data });
  });

  return chamadas;
}

const URL_DA_SECAO = '/atendimento/configuracoes/catalogo';

const lista = (page) => page.getByRole('list', { name: 'Itens do catálogo' });

test('lista atuais, filtra por situação, tipo e busca e mostra o contador', async ({ page }) => {
  await mockApi(page);
  await page.goto(URL_DA_SECAO);

  await expect(page.getByText('3 de 500 itens')).toBeVisible();
  await expect(lista(page).getByText('Corte masculino')).toBeVisible();
  await expect(lista(page).getByText('Shampoo')).toBeVisible();
  // Arquivado fica de fora do padrão "Atuais".
  await expect(lista(page).getByText('Coloração antiga')).toHaveCount(0);

  // Preço, composição em uma linha e prazo.
  await expect(lista(page)).toContainText('R$ 50,00');
  await expect(lista(page)).toContainText('inclui: Lavagem; opcional: Hidratação (+R$ 50,00)');
  await expect(lista(page)).toContainText('até 1 hora (1 hora)');

  await page.getByLabel('Situação').selectOption('arquivados');
  await expect(lista(page).getByText('Coloração antiga')).toBeVisible();
  await expect(lista(page).getByText('Shampoo')).toHaveCount(0);

  await page.getByLabel('Situação').selectOption('todos');
  await page.getByLabel('Tipo').selectOption('produto');
  await expect(lista(page).getByText('Shampoo')).toBeVisible();
  await expect(lista(page).getByText('Corte masculino')).toHaveCount(0);

  await page.getByLabel('Tipo').selectOption('');
  await page.getByLabel('Buscar item').fill('cod-1');
  await expect(lista(page).getByText('Corte masculino')).toBeVisible();
  await expect(lista(page).getByText('Shampoo')).toHaveCount(0);

  await page.getByLabel('Buscar item').fill('nada disso existe');
  await expect(page.getByRole('heading', { name: 'Nenhum item encontrado' })).toBeVisible();
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  await expect(lista(page).getByText('Corte masculino')).toBeVisible();
});

test('catálogo vazio ensina o que o bot faz com ele', async ({ page }) => {
  await mockApi(page, { itens: [] });
  await page.goto(URL_DA_SECAO);

  await expect(page.getByRole('heading', { name: 'Seu catálogo ainda está vazio' })).toBeVisible();
  await expect(page.getByText('O bot passa a responder “quanto custa”')).toBeVisible();
  await expect(page.getByText('0 de 500 itens')).toBeVisible();
});

test('cria um item com composição: incluso e opcional com preço adicional', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto(URL_DA_SECAO);
  await page.getByRole('button', { name: 'Novo item' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Novo item do catálogo' });

  await dialogo.getByLabel('Nome', { exact: true }).fill('Pacote noiva');
  await dialogo.getByLabel('Tipo', { exact: true }).selectOption('servico');
  await dialogo.getByText('Mais detalhes').click();
  await dialogo.getByLabel('Código (SKU)').fill('NOIVA-1');

  // A máscara cresce da direita: 150000 vira 1.500,00.
  await dialogo.getByLabel('Preço (R$)', { exact: true }).pressSequentially('150000');
  await expect(dialogo.getByLabel('Preço (R$)', { exact: true })).toHaveValue('1.500,00');
  await dialogo.getByRole('checkbox', { name: 'Mostrar como “a partir de”' }).click();

  await dialogo.getByRole('button', { name: 'Adicionar componente' }).click();
  await dialogo.getByLabel('Componente 1: nome').fill('Penteado');
  await dialogo.getByRole('button', { name: 'Adicionar componente' }).click();
  await dialogo.getByLabel('Componente 2: nome').fill('Prova de maquiagem');
  await dialogo.getByLabel('Componente 2: situação').selectOption('opcional');
  await dialogo.getByLabel('Componente 2: preço adicional (R$)').pressSequentially('20000');
  await expect(dialogo.getByText('2 de 30 componentes')).toBeVisible();

  await dialogo.getByLabel('Prazo em texto').fill('agende com 30 dias');
  await dialogo.getByLabel('Quantidade', { exact: true }).fill('30');
  await dialogo.getByLabel('Dias ou horas').selectOption('dias');

  await dialogo.getByRole('button', { name: 'Criar item' }).click();

  await expect(page.getByText('Item criado.')).toBeVisible();
  await expect(dialogo).toHaveCount(0);

  expect(chamadas.criar[0]).toMatchObject({
    nome: 'Pacote noiva',
    tipo: 'servico',
    codigo: 'NOIVA-1',
    preco: { centavos: 150000, aPartirDe: true },
    precoEspecial: null,
    composicao: [
      { nome: 'Penteado', inclusao: 'incluso', precoAdicionalCentavos: null, quantidade: null },
      {
        nome: 'Prova de maquiagem',
        inclusao: 'opcional',
        precoAdicionalCentavos: 20000,
        quantidade: null,
      },
    ],
    prazo: { texto: 'agende com 30 dias', valor: 30, unidade: 'dias' },
    ativo: true,
    ordem: 0,
  });
});

test('erro de validação ensina e não envia nada', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto(URL_DA_SECAO);
  await page.getByRole('button', { name: 'Novo item' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Novo item do catálogo' });

  await dialogo.getByRole('button', { name: 'Criar item' }).click();
  await expect(dialogo.getByText('Dê um nome ao item.')).toBeVisible();

  await dialogo.getByLabel('Nome', { exact: true }).fill('Kit');
  await dialogo.getByLabel('Preço (R$)', { exact: true }).pressSequentially('1000');
  await dialogo.getByText('Mais detalhes').click();
  await dialogo.getByLabel('Preço especial (R$)').pressSequentially('1000');
  await dialogo.getByRole('button', { name: 'Adicionar componente' }).click();
  await dialogo.getByLabel('Componente 1: nome').fill('Brinde');
  await dialogo.getByLabel('Componente 1: situação').selectOption('opcional');
  await dialogo.getByRole('button', { name: 'Criar item' }).click();

  await expect(
    dialogo.getByText('O preço especial precisa ser menor que o preço normal (R$ 10,00).'),
  ).toBeVisible();

  await expect(dialogo.getByText('Componente opcional precisa do preço adicional')).toBeVisible();
  expect(chamadas.criar).toHaveLength(0);
});

test('409 de versão pede recarregar e o formulário recomeça na versão atual', async ({ page }) => {
  const chamadas = await mockApi(page, { conflitoDeVersao: true });

  await page.goto(URL_DA_SECAO);
  await page.getByRole('button', { name: 'Ações do item Corte masculino' }).click();
  await page.getByRole('menuitem', { name: 'Editar' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Editar item do catálogo' });

  await dialogo.getByLabel('Nome', { exact: true }).fill('Corte outro');
  await dialogo.getByRole('button', { name: 'Salvar item' }).click();

  expect(chamadas.editar[0]).toMatchObject({ nome: 'Corte outro', versao: 1 });
  await expect(dialogo.getByText('Este item mudou desde que você abriu')).toBeVisible();

  await dialogo.getByRole('button', { name: 'Recarregar o item' }).click();

  await expect(dialogo.getByLabel('Nome', { exact: true })).toHaveValue(
    'Corte masculino (versão nova)',
  );

  await expect(dialogo.getByText('Este item mudou desde que você abriu')).toHaveCount(0);
});

test('prévia da importação: a linha com erro bloqueia; corrigida, libera e importa', async ({
  page,
}) => {
  const chamadas = await mockApi(page);

  await page.goto(URL_DA_SECAO);
  await page.getByRole('button', { name: 'Importar', exact: true }).click();

  const dialogo = page.getByRole('dialog', { name: 'Importar catálogo' });

  await dialogo.getByText('Modelo de cabeçalho', { exact: true }).click();
  await expect(dialogo.getByText('nome;tipo;codigo;categoria').first()).toBeVisible();

  await dialogo.getByLabel('Cole a tabela aqui').fill('nome;preco\nCorte novo;50,00\nBarba;ERRO');
  await dialogo.getByRole('button', { name: 'Conferir prévia' }).click();

  await expect(
    dialogo.getByText('2 linhas: 1 para criar, 0 para atualizar, 1 com erro.'),
  ).toBeVisible();

  await expect(dialogo.getByText('Coluna preco: Preço inválido: use 50,00.')).toBeVisible();
  await expect(dialogo.getByText('Colunas não reconhecidas (ignoradas): cor.')).toBeVisible();
  await expect(dialogo.getByRole('button', { name: 'Importar', exact: true })).toBeDisabled();

  await dialogo.getByLabel('Cole a tabela aqui').fill('nome;preco\nCorte novo;50,00\nBarba;40,00');
  // Mexer no texto descarta a prévia: não dá para importar o que não foi conferido.
  await expect(dialogo.getByRole('button', { name: 'Importar', exact: true })).toBeDisabled();
  await dialogo.getByRole('button', { name: 'Conferir prévia' }).click();

  await expect(dialogo.getByText('Tudo certo. Confirme para gravar.')).toBeVisible();
  await expect(dialogo.getByRole('button', { name: 'Importar', exact: true })).toBeEnabled();
  await dialogo.getByRole('button', { name: 'Importar', exact: true }).click();

  await expect(page.getByText('Importação concluída: 1 criados e 1 atualizados.')).toBeVisible();
  expect(chamadas.importar).toEqual(['nome;preco\nCorte novo;50,00\nBarba;40,00']);
});

test('arquivar pede confirmação, e o arquivado pode ser desarquivado', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto(URL_DA_SECAO);
  await page.getByRole('button', { name: 'Ações do item Shampoo' }).click();
  await page.getByRole('menuitem', { name: 'Arquivar' }).click();

  const aviso = page.getByRole('alertdialog', { name: 'Arquivar este item?' });

  await expect(aviso).toContainText('“Shampoo” sai das respostas do bot');
  expect(chamadas.arquivar).toHaveLength(0);

  await aviso.getByRole('button', { name: 'Arquivar item' }).click();

  await expect(page.getByText('“Shampoo” foi arquivado.')).toBeVisible();
  expect(chamadas.arquivar).toEqual(['i2']);
  await expect(lista(page).getByText('Shampoo')).toHaveCount(0);

  await page.getByLabel('Situação').selectOption('arquivados');
  await page.getByRole('button', { name: 'Ações do item Shampoo' }).click();
  await page.getByRole('menuitem', { name: 'Desarquivar' }).click();

  await expect(page.getByText('“Shampoo” voltou ao catálogo, inativo.')).toBeVisible();
  expect(chamadas.desarquivar).toEqual(['i2']);
});

test('exportar baixa o CSV com o nome do back', async ({ page }) => {
  await mockApi(page);
  await page.goto(URL_DA_SECAO);

  const download = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Exportar CSV' }).click();

  expect((await download).suggestedFilename()).toBe('catalogo-2026-12-12.csv');
  await expect(page.getByText('Arquivo catalogo-2026-12-12.csv baixado.')).toBeVisible();
});

test('o operador não chega às configurações do atendimento (rota só de dono e master)', async ({
  page,
}) => {
  await mockApi(page, { role: 'OPERADOR' });
  await page.goto(URL_DA_SECAO);

  await expect(page.getByRole('heading', { name: 'Olá, Maria' })).toBeVisible();
  await expect(page).not.toHaveURL(/configuracoes\/catalogo/);
  await expect(page.getByRole('button', { name: 'Novo item' })).toHaveCount(0);
});

test('o MASTER também escreve no catálogo', async ({ page }) => {
  await mockApi(page, { role: 'MASTER' });
  await page.goto(URL_DA_SECAO);

  await expect(page.getByRole('button', { name: 'Novo item' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Importar', exact: true })).toBeVisible();
  await expect(page.getByText('Você pode consultar o catálogo.')).toHaveCount(0);
});

test('no celular não há rolagem horizontal, na lista, no formulário e na importação', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });

  await mockApi(page, {
    itens: [
      item(1, {
        nome: 'Um nome de item bem comprido para conferir a quebra de linha no celular sem estourar',
        composicao: [
          {
            nome: 'Componente com um nome também bastante comprido',
            inclusao: 'opcional',
            precoAdicionalCentavos: 123456,
            quantidade: 3,
          },
        ],
      }),
    ],
  });

  const estouro = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );

  await page.goto(URL_DA_SECAO);
  await expect(lista(page).getByText('Um nome de item bem comprido')).toBeVisible();
  expect(await estouro()).toBeLessThanOrEqual(0);

  await page.getByRole('button', { name: 'Novo item' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Novo item do catálogo' });

  await dialogo.getByText('Mais detalhes').click();
  await dialogo.getByRole('button', { name: 'Adicionar componente' }).click();
  await dialogo.getByLabel('Componente 1: situação').selectOption('opcional');
  await expect(dialogo.getByLabel('Componente 1: preço adicional (R$)')).toBeVisible();
  expect(await estouro()).toBeLessThanOrEqual(0);
  expect(await dialogo.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);

  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await page.getByRole('button', { name: 'Importar', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Importar catálogo' })).toBeVisible();
  expect(await estouro()).toBeLessThanOrEqual(0);
});
