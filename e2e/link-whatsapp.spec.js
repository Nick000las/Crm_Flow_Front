/**
 * @file E2E do link de WhatsApp com origem (S2-E05, CAN-06 e CAN-07) com a API mockada: gerar o
 * link a partir de um canal (origem usual e livre, validação, copiar) e ver a origem na ficha da
 * pessoa e na oportunidade (link com código e anúncio, com texto da Meta escapado).
 */
import { expect, test } from '@playwright/test';

import { resposta } from './helpers/funil';

const usuario = (role = 'DONO') => ({
  id: 'u1',
  nome: 'Dora Dona',
  email: 'dora@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['atendimento', 'crm'],
  featuresAtivas: ['atendimento.canal_whatsapp'],
});

const canal = {
  id: 'c1',
  tipo: 'whatsapp',
  nome: 'Loja',
  numeroExibicao: '+55 11 99999-0000',
  phoneNumberId: '200000000000001',
  wabaId: null,
  estado: 'ativo',
  tokenConfigurado: true,
  criadoEm: '2026-12-01T10:00:00.000Z',
  atualizadoEm: '2026-12-01T10:00:00.000Z',
};

/** Texto de anúncio com HTML: tem de aparecer como texto, nunca virar elemento. */
const TITULO_HOSTIL = 'Oferta <img src=x onerror=alert(1)> de verão';

const LINK = 'link-1';
const ANUNCIO = 'anuncio-1';

const origens = {
  [LINK]: { codigo: 'site-botao', detalhe: null },
  [ANUNCIO]: { codigo: 'anuncio', detalhe: TITULO_HOSTIL },
};

const pessoa = (id, { codigo, detalhe }) => ({
  id,
  nome: 'Ana Souza',
  email: 'ana@example.test',
  telefone: '11999990000',
  status: 'novo',
  fonte_lead: null,
  valor: null,
  usuario_responsavel_id: 'u1',
  custom_fields: {},
  origem_codigo: codigo,
  origem_detalhe: detalhe,
  created_at: '2026-12-01T10:00:00.000Z',
  updated_at: '2026-12-01T10:00:00.000Z',
});

const oportunidade = (leadId, { codigo, detalhe }) => ({
  id: `d-${leadId}`,
  leadId,
  pipelineId: 'p1',
  origemId: null,
  titulo: null,
  status: 'novo',
  categoria: 'aberto',
  valor: null,
  probabilidadeFechamento: null,
  probabilidadeEfetiva: 10,
  dataPrevistaFechamento: null,
  ganhaEm: null,
  perdidaEm: null,
  motivoPerda: null,
  responsavelId: 'u1',
  origemReabertaEm: null,
  origemCodigo: codigo,
  origemDetalhe: detalhe,
  arquivadaEm: null,
  criadaEm: '2026-12-01T10:00:00.000Z',
  atualizadaEm: '2026-12-01T10:00:00.000Z',
});

const campo = (chave, label) => ({
  chave,
  label,
  tipo: 'texto',
  camada: 1,
  obrigatorio: false,
  ordem: 1,
  coluna: chave,
});

const funil = {
  id: 'p1',
  nome: 'Vendas',
  tipo: 'sales',
  position: 0,
  padrao: true,
  ativo: true,
  visivelOperador: true,
  oportunidades: 1,
  status: [
    { id: 'a1', key: 'novo', label: 'Novo', category: 'aberto', ativo: true, color: null },
    { id: 'a2', key: 'ganho', label: 'Ganho', category: 'ganho', ativo: true, color: null },
  ],
};

async function mockApi(page) {
  const user = usuario();

  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api/, '');
    const daPessoa = path.match(/^\/crm\/leads\/([^/]+)(\/oportunidades)?$/);
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/canais') {
      data = [canal];
    } else if (path === '/crm/leads/fields') {
      data = [campo('nome', 'Nome'), campo('email', 'E-mail')];
    } else if (path === '/crm/configuracoes/pipelines') {
      data = [funil];
    } else if (path === '/crm/leads/search') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 20, totalPaginas: 0 };
    } else if (path === '/crm/filter-views') {
      data = [];
    } else if (path === '/crm/usuarios') {
      data = [{ id: 'u1', nome: 'Dora Dona' }];
    } else if (daPessoa && origens[daPessoa[1]]) {
      const origem = origens[daPessoa[1]];

      data = daPessoa[2] ? [oportunidade(daPessoa[1], origem)] : pessoa(daPessoa[1], origem);
    }

    await route.fulfill(resposta(data));
  });
}

test('gera o link do canal com a origem escolhida e copia', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 1280, height: 900 });
  await mockApi(page);
  await page.goto('/atendimento/canais');

  await page.getByRole('button', { name: 'Ações do número Loja' }).click();
  await page.getByRole('menuitem', { name: 'Gerar link de WhatsApp' }).click();

  const dialog = page.getByRole('dialog');

  await expect(dialog.getByLabel('Número do WhatsApp')).toHaveValue('5511999990000');
  await expect(dialog.getByLabel('Link gerado')).toHaveValue('');

  // Sem origem, copiar mostra o erro e não gera link.
  await dialog.getByRole('button', { name: 'Copiar link' }).click();
  await expect(dialog.getByText('Escolha ou informe a origem.')).toBeVisible();

  await dialog.getByLabel('Origem', { exact: true }).selectOption('site-botao');

  const link = await dialog.getByLabel('Link gerado').inputValue();
  const url = new URL(link);

  expect(url.origin + url.pathname).toBe('https://wa.me/5511999990000');
  expect(url.searchParams.get('text')).toBe('Olá! Quero saber mais. [origem:site-botao]');

  await dialog.getByRole('button', { name: 'Copiar link' }).click();
  await expect(dialog.getByText('Link copiado.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
});

test('origem livre: normaliza o nome, valida e muda a mensagem', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mockApi(page);
  await page.goto('/atendimento/canais');

  await page.getByRole('button', { name: 'Ações do número Loja' }).click();
  await page.getByRole('menuitem', { name: 'Gerar link de WhatsApp' }).click();

  const dialog = page.getByRole('dialog');

  await dialog.getByLabel('Origem', { exact: true }).selectOption({ label: 'Outra origem…' });
  await dialog.getByLabel('Nome da origem').fill('!!!');
  await dialog.getByRole('button', { name: 'Copiar link' }).click();
  await expect(dialog.getByText('Use letras, números, - e _ (até 40 caracteres).')).toBeVisible();

  await dialog.getByLabel('Nome da origem').fill('Feira 2026');
  await dialog.getByLabel('Mensagem inicial').fill('Oi, vim da feira');

  const url = new URL(await dialog.getByLabel('Link gerado').inputValue());

  expect(url.searchParams.get('text')).toBe('Oi, vim da feira [origem:feira-2026]');

  // Número inválido some com o link e mostra o erro.
  await dialog.getByLabel('Número do WhatsApp').fill('123');
  await expect(dialog.getByLabel('Link gerado')).toHaveValue('');
  await expect(dialog.getByText('Informe o número com DDD (10 a 15 dígitos).')).toBeVisible();
});

test('ficha da pessoa e oportunidade mostram a origem do link', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mockApi(page);
  await page.goto(`/crm/leads/${LINK}`);

  await expect(page.getByTestId('origem-do-atendimento')).toHaveText('Botão do site');

  await page.getByRole('tab', { name: /Negócios/ }).click();
  await expect(page.getByTestId('origem-da-oportunidade')).toHaveText('Botão do site');
});

test('origem de anúncio: o título da Meta aparece como texto, sem virar HTML', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mockApi(page);
  await page.goto(`/crm/leads/${ANUNCIO}`);

  await expect(page.getByTestId('origem-do-atendimento')).toHaveText(`Anúncio: ${TITULO_HOSTIL}`);
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
});
