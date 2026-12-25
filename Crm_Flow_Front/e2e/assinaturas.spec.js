import { expect, test } from '@playwright/test';

import { esperarProtecaoDoRascunho } from './apoio/rascunho.js';

const OPCOES = {
  limites: ['usuarios', 'canais', 'contatos'],
  formasPagamento: ['pix', 'boleto', 'cartao'],
  modulos: [
    { key: 'crm', name: 'CRM', requer: [] },
    { key: 'financeiro', name: 'Financeiro', requer: ['crm'] },
  ],
  tiposDeCupom: ['percentual', 'fixo'],
  duracoesDoCupom: ['uma_vez', 'meses', 'sempre'],
};
const CLIENTE = {
  id: 'c1',
  nome: 'Estúdio Exemplo',
  razaoSocial: null,
  documento: null,
  emailCobranca: null,
  telefone: '47999990000',
  inscricaoMunicipal: null,
  endereco: {
    cep: null,
    logradouro: 'Rua A',
    numero: null,
    complemento: null,
    bairro: null,
    cidade: null,
    uf: 'SC',
  },
  faltando: ['razaoSocial', 'documento', 'endereco.cep', 'endereco.numero'],
  empresa: { id: 'e1', status: 'trial', trialAte: '2027-01-05T02:59:59.999Z' },
};
const VERSAO = {
  id: 'v2',
  numero: 2,
  mensalCentavos: 24900,
  anualCentavos: null,
  limites: { usuarios: 5, canais: 2, contatos: null },
  modulos: [],
  trialDias: 14,
  diaVencimento: 10,
  formasPagamento: ['boleto', 'pix'],
  criadaEm: '2026-12-22T18:00:00.000Z',
  criadaPor: { id: 'u1', nome: 'Fulana' },
};
const PLANO = { id: 'p1', nome: 'Profissional', descricao: null, arquivado: false, versao: VERSAO };
const CUPOM = {
  id: 'k1',
  codigo: 'NATAL-15',
  descricao: null,
  tipo: 'percentual',
  percentual: 12.5,
  valorCentavos: null,
  duracao: 'meses',
  meses: 3,
  validoDe: null,
  validoAte: '2027-01-31',
  limiteUsos: 50,
  usos: 0,
  situacao: 'ativo',
};

const erro = (status, code, message, fields) => ({
  status,
  json: { statusCode: status, error: { code, message, fields } },
});
const pagina = (itens) => ({ itens, total: itens.length, page: 1, perPage: 25 });

/** API em memória. `respostas`: erro por `MÉTODO caminho`. */
async function mockApi(
  page,
  { role = 'DONO', modulos = ['crm', 'assinaturas'], impersonacao, respostas = {} } = {},
) {
  const user = {
    id: 'u1',
    nome: 'Maria Silva',
    email: 'maria@example.test',
    role,
    tenantId: 't1',
    modulosAtivos: modulos,
    featuresAtivas: [],
    ...(impersonacao && { impersonacao }),
  };
  const chamadas = [];
  let cliente = CLIENTE;
  let plano = PLANO;
  let cupom = CUPOM;

  await page.route('**/api/**', async (route) => {
    const requisicao = route.request();
    const url = new URL(requisicao.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = requisicao.method();
    const corpo = requisicao.postDataJSON?.() ?? null;
    const ok = (json) => route.fulfill({ status: 200, json });

    chamadas.push({ metodo, path, corpo, busca: url.search });

    if (respostas[`${metodo} ${path}`]) {
      return route.fulfill(respostas[`${metodo} ${path}`]);
    }

    switch (`${metodo} ${path}`) {
      case 'GET /auth/session':
        return ok(
          url.searchParams.get('scope') === 'admin'
            ? { accessToken: null, user: null }
            : { accessToken: 'token', user },
        );
      case 'GET /me':
      case 'GET /auth/me':
        return ok(user);
      case 'GET /notificacoes':
        return ok({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 });
      case 'GET /assinaturas/opcoes':
        return ok({
          ...OPCOES,
          permissoes: {
            editarCliente: !impersonacao,
            editarCatalogo: role === 'DONO' && !impersonacao,
          },
        });
      case 'GET /assinaturas/clientes':
        return ok(pagina([cliente]));
      case 'GET /assinaturas/clientes/c1':
        return ok(cliente);

      case 'PATCH /assinaturas/clientes/c1':
        cliente = {
          ...cliente,
          ...corpo,
          endereco: { ...cliente.endereco, ...corpo.endereco },
          faltando: ['endereco.numero'],
        };

        return ok(cliente);
      case 'GET /assinaturas/planos':
        return ok([plano]);
      case 'GET /assinaturas/addons':
        return ok([]);

      case 'PATCH /assinaturas/planos/p1':
        plano = { ...plano, ...('arquivado' in corpo && { arquivado: corpo.arquivado }) };

        return ok(plano);
      case 'GET /assinaturas/planos/p1/versoes':
        return ok(pagina([VERSAO, { ...VERSAO, id: 'v1', numero: 1, criadaPor: null }]));
      case 'GET /assinaturas/assinaturas':
        return ok(pagina([]));
      case 'GET /assinaturas/cupons':
        return ok(pagina([cupom]));

      case 'PATCH /assinaturas/cupons/k1':
        cupom = { ...cupom, ...corpo };

        return ok(cupom);
      default:
        return ok(path.startsWith('/assinaturas') ? { id: 'novo' } : []);
    }
  });

  return chamadas;
}

const corpos = (chamadas, metodo, path) =>
  chamadas.filter((item) => item.metodo === metodo && item.path === path).map((c) => c.corpo);

test('clientes: busca e filtro vão à API e ficam na URL', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/assinaturas/clientes');
  await expect(page.getByRole('table').getByText('Dados incompletos')).toBeVisible();
  await expect(page.getByRole('button', { name: /novo cliente/i })).toHaveCount(0);

  await page.getByRole('searchbox', { name: 'Buscar cliente' }).fill('estúdio');
  await expect(page).toHaveURL(/busca=/);
  await page.getByRole('combobox', { name: 'Dados para faturar' }).click();
  await page.getByRole('option', { name: 'Pendentes' }).click();
  await expect(page).toHaveURL(/situacao=pendente/);

  await expect
    .poll(() => decodeURIComponent(chamadas.at(-1).busca))
    .toBe('?page=1&perPage=25&busca=estúdio&situacao=pendente');

  await page.getByRole('link', { name: 'Estúdio Exemplo' }).click();
  await expect(page.getByRole('heading', { name: 'Estúdio Exemplo' })).toBeVisible();
});

test('ficha: CNPJ com letras, só o que mudou e o que ainda falta', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/assinaturas/clientes/c1');
  await expect(page.getByText('Falta para faturar')).toHaveCount(4);
  await expect(page.getByRole('button', { name: 'Salvar' })).toBeDisabled();

  await page.getByLabel('CPF ou CNPJ').pressSequentially('12abc34501de35');
  await expect(page.getByLabel('CPF ou CNPJ')).toHaveValue('12.ABC.345/01DE-35');
  await page.getByLabel('Telefone').fill('');
  await page.getByLabel('CEP').fill('89010000');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Dados salvos.')).toBeVisible();
  await expect(page.getByText('Falta para faturar')).toHaveCount(1);

  expect(corpos(chamadas, 'PATCH', '/assinaturas/clientes/c1')).toEqual([
    { documento: '12ABC34501DE35', telefone: null, endereco: { cep: '89010000' } },
  ]);
});

test('ficha: o erro da API com caminho de ponto aparece no campo', async ({ page }) => {
  await mockApi(page, {
    respostas: {
      'PATCH /assinaturas/clientes/c1': erro(400, 'VALIDATION_ERROR', 'Dados inválidos', {
        'endereco.cep': ['CEP inválido'],
        _form: ['Campo desconhecido'],
      }),
    },
  });

  await page.goto('/assinaturas/clientes/c1');
  await page.getByLabel('CEP').fill('89010000');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.locator('#cliente-endereco-cep-erro')).toHaveText('CEP inválido');
  await expect(page.getByLabel('CEP')).toBeFocused();
  await expect(page.getByText('Campo desconhecido', { exact: true })).toBeVisible();
});

test('cliente que não existe: volta para a lista', async ({ page }) => {
  await mockApi(page, {
    respostas: {
      'GET /assinaturas/clientes/x': erro(404, 'RESOURCE_NOT_FOUND', 'Cliente não encontrado'),
    },
  });

  await page.goto('/assinaturas/clientes/x');
  await page.getByRole('link', { name: 'Voltar para a lista' }).click();
  await expect(page.getByRole('link', { name: 'Estúdio Exemplo' })).toBeVisible();
});

test('plano: nome não avisa; condição avisa, leva o módulo exigido e vai só o que mudou', async ({
  page,
}) => {
  const chamadas = await mockApi(page);
  const aviso = page.getByText('Quem já assina continua nas condições atuais.');

  await page.goto('/assinaturas/planos');
  await page.getByRole('button', { name: 'Editar: Profissional' }).click();

  const dialog = page.getByRole('dialog', { name: 'Editar plano' });

  await expect(dialog.getByText('não bloqueiam ninguém')).toBeVisible();
  await expect(dialog.getByText('não liga os módulos')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  await dialog.getByLabel('Nome').fill('Pro');
  await expect(dialog.getByRole('button', { name: 'Salvar', exact: true })).toBeEnabled();
  await expect(aviso).toHaveCount(0);

  await dialog.getByLabel('Preço mensal (R$)').fill('199,90');
  await expect(aviso).toBeVisible();
  await dialog.getByRole('checkbox', { name: 'Financeiro' }).click();
  await expect(dialog.getByRole('checkbox', { name: 'CRM' })).toBeChecked();
  await dialog.getByRole('button', { name: 'Salvar nova versão' }).click();
  await expect(page.getByText('Alterações salvas.')).toBeVisible();

  expect(corpos(chamadas, 'PATCH', '/assinaturas/planos/p1')).toEqual([
    { nome: 'Pro', mensalCentavos: 19990, modulos: ['crm', 'financeiro'] },
  ]);
});

test('plano: versões, arquivar e reativar', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/assinaturas/planos');
  await page.getByRole('button', { name: 'Condições e versões: Profissional' }).click();
  await expect(page.getByText('Versão 1')).toBeVisible();
  await expect(page.getByText('Todo dia 10').first()).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Arquivar: Profissional' }).click();
  await page.getByRole('button', { name: 'Reativar: Profissional' }).click();
  await expect(page.getByRole('button', { name: 'Arquivar: Profissional' })).toBeVisible();

  expect(corpos(chamadas, 'PATCH', '/assinaturas/planos/p1')).toEqual([
    { arquivado: true },
    { arquivado: false },
  ]);
});

test('add-on: sem preço não envia; nome repetido aparece no campo', async ({ page }) => {
  const chamadas = await mockApi(page, {
    respostas: {
      'POST /assinaturas/addons': erro(
        409,
        'RESOURCE_CONFLICT',
        'Já existe um add-on com este nome',
      ),
    },
  });

  await page.goto('/assinaturas/addons');
  await page.getByRole('button', { name: 'Novo add-on' }).click();
  await page.getByLabel('Nome').fill('Canal extra');
  await page.getByRole('button', { name: 'Criar add-on' }).click();
  await expect(page.locator('#item-mensal-erro')).toBeVisible();
  expect(corpos(chamadas, 'POST', '/assinaturas/addons')).toEqual([]);

  await page.getByLabel('Preço anual (R$)').fill('100');
  await page.getByRole('button', { name: 'Criar add-on' }).click();
  await expect(page.locator('#item-nome-erro')).toHaveText('Já existe um add-on com este nome');

  expect(corpos(chamadas, 'POST', '/assinaturas/addons')).toEqual([
    {
      nome: 'Canal extra',
      descricao: null,
      mensalCentavos: null,
      anualCentavos: 10000,
      quantidadeMaxima: null,
    },
  ]);
});

test('cupom: cria só com o campo do tipo; na edição o desconto é leitura', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/assinaturas/cupons');
  await expect(page.getByText('Por 3 meses')).toBeVisible();
  await expect(page.getByText(/restantes/i)).toHaveCount(0);

  await page.getByRole('button', { name: 'Novo cupom' }).click();
  await page.getByLabel('Código').fill('volta_10');
  await page.getByLabel('Percentual (%)').fill('10');
  await page.getByRole('combobox', { name: 'Tipo do desconto' }).click();
  await page.getByRole('option', { name: 'Valor fixo' }).click();
  await page.getByLabel('Valor (R$)').fill('50');
  await page.getByRole('button', { name: 'Criar cupom' }).click();
  await expect(page.getByText('Cupom criado.')).toBeVisible();

  expect(corpos(chamadas, 'POST', '/assinaturas/cupons')).toEqual([
    {
      codigo: 'VOLTA_10',
      tipo: 'fixo',
      duracao: 'uma_vez',
      valorCentavos: 5000,
      descricao: null,
      validoDe: null,
      validoAte: null,
      limiteUsos: null,
    },
  ]);

  await page.getByRole('button', { name: 'Editar: NATAL-15' }).click();

  const dialog = page.getByRole('dialog', { name: 'Editar cupom' });

  await expect(dialog.getByText('12,5%')).toBeVisible();
  await expect(dialog.getByLabel('Código')).toHaveCount(0);
  await dialog.getByLabel('Limite de usos').fill('');
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Alterações salvas.')).toBeVisible();
  expect(corpos(chamadas, 'PATCH', '/assinaturas/cupons/k1')).toEqual([{ limiteUsos: null }]);
});

test('OPERADOR edita cliente, mas só consulta o catálogo', async ({ page }) => {
  await mockApi(page, { role: 'OPERADOR' });

  await page.goto('/assinaturas/planos');
  await expect(page.getByRole('button', { name: /^Condições e versões/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^(Editar|Arquivar|Novo)/ })).toHaveCount(0);

  await page.goto('/assinaturas/clientes/c1');
  await expect(page.getByLabel('CEP')).toBeEnabled();
});

test('suporte: só entra com a concessão, e só lê', async ({ page }) => {
  const impersonacao = { id: 'i1', modo: 'acao', expiraEm: '2099-01-01T00:00:00.000Z' };

  await mockApi(page, { impersonacao: { ...impersonacao, modulosSensiveis: ['assinaturas'] } });
  await page.goto('/assinaturas/clientes/c1');
  await expect(page.getByLabel('CEP')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Salvar' })).toHaveCount(0);
  await page.goto('/assinaturas/cupons');
  await expect(page.getByText('NATAL-15')).toBeVisible();
  await expect(page.getByRole('button', { name: /^(Editar|Arquivar|Novo)/ })).toHaveCount(0);

  await page.unrouteAll();
  await mockApi(page, { impersonacao: { ...impersonacao, modulosSensiveis: ['financeiro'] } });
  await page.goto('/assinaturas/clientes');
  await expect(page).toHaveURL(/\/dashboard$/);
});

for (const [caso, opcoes] of [
  ['sem o módulo', { modulos: ['crm'] }],
  ['MASTER', { role: 'MASTER' }],
]) {
  test(`${caso}: sem menu e sem a tela`, async ({ page }) => {
    await mockApi(page, opcoes);
    await page.goto('/assinaturas/clientes');
    await expect(page).not.toHaveURL(/assinaturas/);
    await expect(page.getByRole('link', { name: 'Cupons' })).toHaveCount(0);
  });
}

for (const [subdomain, quantos] of [
  ['plataforma-interna', 1],
  ['acme', 0],
]) {
  test(`painel MASTER: ${subdomain} ${quantos ? 'pode' : 'não pode'} contratar Assinaturas`, async ({
    page,
  }) => {
    const user = { id: 'm1', nome: 'Master', email: 'm@example.test', role: 'MASTER' };
    const tenant = {
      id: 't9',
      nome: 'Empresa',
      subdomain,
      status: 'active',
      modulosContratados: ['crm'],
      features: [],
    };

    await page.route('**/api/**', (route) => {
      const url = new URL(route.request().url());
      const path = url.pathname.replace(/^\/api/, '');
      const respostas = {
        '/auth/session':
          url.searchParams.get('scope') === 'admin'
            ? { accessToken: 'token', user }
            : { accessToken: null, user: null },
        '/me': user,
        '/auth/me': user,
        '/health': {
          status: 'ok',
          service: 'api',
          uptimeSeconds: 1,
          modules: ['crm', 'assinaturas'],
        },
        '/admin/tenants/t9': tenant,
      };

      return route.fulfill({ status: 200, json: respostas[path] ?? [] });
    });

    await page.goto('/admin/tenants/t9');
    await expect(page.getByRole('checkbox', { name: 'CRM' })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Assinaturas' })).toHaveCount(quantos);
  });
}

test('plano e cupom: fechar com algo preenchido pede confirmação', async ({ page }) => {
  await mockApi(page);
  await page.goto('/assinaturas/planos');
  await page.getByRole('button', { name: 'Editar: Profissional' }).click();

  const plano = page.getByRole('dialog', { name: 'Editar plano' });

  await esperarProtecaoDoRascunho(page, plano, plano.locator('#item-nome'), 'Outro nome');

  await page.goto('/assinaturas/cupons');
  await page.getByRole('button', { name: 'Novo cupom' }).click();

  const cupom = page.getByRole('dialog', { name: 'Novo cupom' });

  await esperarProtecaoDoRascunho(page, cupom, cupom.locator('#cupom-codigo'), 'VERAO-10');
});
