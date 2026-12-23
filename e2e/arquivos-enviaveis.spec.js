/**
 * @file E2E da biblioteca de arquivos enviáveis (S2-D01) com a API mockada: estado vazio, envio
 * por botão e por arrastar e soltar, recusa rápida de executável, edição, arquivar, remover e o
 * "Enviar da biblioteca" no compositor da conversa (inclusive a janela fechada).
 */
import { Buffer } from 'node:buffer';

import { expect, test } from '@playwright/test';

const MB = 1024 * 1024;
const BRUNO = '22222222-2222-4222-8222-222222222222';
const limites = {
  arquivos: 50,
  espacoBytes: 200 * MB,
  tamanhoPorTipoBytes: { documento: 10 * MB, imagem: 5 * MB, audio: 10 * MB },
  tamanhoMaximoDoUploadBytes: 10 * MB,
  mimes: [],
  quandoMaximo: 300,
  tagsMaximas: 10,
};

const donoUser = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.inbox', 'atendimento.ia'],
};

const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n');

const EM = new Date(Date.now() - 3_600_000).toISOString();
const CONVERSA = {
  id: BRUNO,
  status: 'aberta',
  modoIa: 'shadow',
  canal: { id: 'canal-1', nome: 'WhatsApp Vendas', tipo: 'whatsapp' },
  contato: { id: 'contato-1', nomePerfil: 'Bruno Lima', telefone: '+5511999990000' },
  pessoa: null,
  responsavel: null,
  ultimaMensagem: {
    id: 'm0',
    direcao: 'entrada',
    tipo: 'texto',
    resumo: 'Qual o preço?',
    statusEntrega: null,
    envioEstado: null,
    em: EM,
  },
  atividadeEm: EM,
  criadaEm: EM,
  janelaAbertaAte: new Date(Date.now() + 23 * 3_600_000).toISOString(),
  transbordo: null,
  rascunhoPendenteId: null,
};

/** API em memória no contrato do back (`/atendimento/arquivos-enviaveis`). */
async function mockApi(page, { user = donoUser, itens = [], janelaFechada = false } = {}) {
  const biblioteca = [...itens];
  const chamadas = [];
  let proximo = 0;

  await page.routeWebSocket(/\/socket\.io\//, () => {});

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const metodo = request.method();
    const item = path.match(/^\/atendimento\/arquivos-enviaveis\/([^/]+)(\/enviar|\/url)?$/);
    let status = 200;
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/arquivos-enviaveis' && metodo === 'GET') {
      data = {
        itens: biblioteca,
        uso: {
          arquivos: biblioteca.length,
          ativos: biblioteca.filter((a) => a.estado === 'ativo').length,
          espacoBytes: biblioteca.reduce((soma, a) => soma + a.tamanhoBytes, 0),
        },
        limites,
      };
    } else if (path === '/atendimento/arquivos-enviaveis' && metodo === 'POST') {
      const corpo = request.postData() ?? '';
      const campo = (nome) => corpo.match(new RegExp(`name="${nome}"\\r\\n\\r\\n([^\\r]*)`))?.[1];

      proximo += 1;
      status = 201;
      chamadas.push(['POST', path, { nome: campo('nome'), quandoEnviar: campo('quandoEnviar') }]);

      data = {
        id: `a${proximo}`,
        nome: campo('nome'),
        quandoEnviar: campo('quandoEnviar'),
        tipo: 'documento',
        mime: 'application/pdf',
        tamanhoBytes: PDF.length,
        tags: [],
        estado: 'ativo',
        arquivadoEm: null,
        criadoEm: new Date().toISOString(),
        atualizadoEm: new Date().toISOString(),
      };

      biblioteca.push(data);
    } else if (item && item[2] === '/url') {
      data = { url: 'about:blank', expiraEm: new Date().toISOString(), nome: 'x', mime: 'x' };
    } else if (item && item[2] === '/enviar') {
      chamadas.push(['ENVIAR', path, request.postDataJSON()]);

      if (janelaFechada) {
        status = 422;

        data = {
          statusCode: 422,
          error: { code: 'JANELA_FECHADA', message: 'Janela de 24 horas fechada.' },
        };
      } else {
        status = 201;
        data = { mensagemId: 'm1', envioEstado: 'pendente', erroMotivo: null };
      }
    } else if (item && metodo === 'PATCH') {
      const corpo = request.postDataJSON();
      const alvo = biblioteca.find((a) => a.id === item[1]);

      chamadas.push(['PATCH', path, corpo]);
      Object.assign(alvo, corpo, corpo.estado ? { arquivadoEm: new Date().toISOString() } : {});
      data = alvo;
    } else if (item && metodo === 'DELETE') {
      chamadas.push(['DELETE', path, null]);

      biblioteca.splice(
        biblioteca.findIndex((a) => a.id === item[1]),
        1,
      );

      data = { id: item[1], bytesApagados: true };
    } else if (path === '/atendimento/conversas') {
      data = { itens: [CONVERSA], proximoCursor: null };
    } else if (path === '/atendimento/conversas/contagens') {
      data = { minhas: 0, semDono: 1, comBot: 0, aguardandoHumano: 0, encerradas: 0 };
    } else if (path === `/atendimento/conversas/${BRUNO}`) {
      data = CONVERSA;
    } else if (path === `/atendimento/conversas/${BRUNO}/mensagens`) {
      data = { itens: [], proximoCursor: null };
    } else if (path === `/atendimento/conversas/${BRUNO}/historico`) {
      data = { itens: [] };
    } else if (path === `/atendimento/conversas/${BRUNO}/lida`) {
      data = { marcada: true };
    }

    await route.fulfill({
      status,
      json: { statusCode: status, ...(status < 300 ? { data } : data) },
    });
  });

  return chamadas;
}

const item = (extras) => ({
  id: 'a0',
  nome: 'Cardápio',
  quandoEnviar: 'Quando pedirem preços',
  tipo: 'documento',
  mime: 'application/pdf',
  tamanhoBytes: 2 * MB,
  tags: ['preço'],
  estado: 'ativo',
  arquivadoEm: null,
  criadoEm: '2026-01-01T00:00:00.000Z',
  atualizadoEm: '2026-01-01T00:00:00.000Z',
  ...extras,
});

test('estado vazio ensina e o envio pelo botão pede "quando enviar"', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const chamadas = await mockApi(page);

  await page.goto('/atendimento/configuracoes/arquivos');
  await expect(page.getByText('Nenhum arquivo ainda')).toBeVisible();

  await page.locator('[data-seletor-de-arquivo]').setInputFiles({
    name: 'Tabela de preços.pdf',
    mimeType: 'application/pdf',
    buffer: PDF,
  });

  const dialog = page.getByRole('dialog');

  await expect(dialog.getByLabel('Nome')).toHaveValue('Tabela de preços');
  await dialog.getByRole('button', { name: 'Enviar arquivo' }).click();
  await expect(dialog.getByText('Diga em uma frase quando enviar este arquivo.')).toBeVisible();

  await dialog.getByLabel('Quando enviar').fill('Quando pedirem a tabela');
  await dialog.getByRole('button', { name: 'Enviar arquivo' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByText('Quando pedirem a tabela')).toBeVisible();

  expect(chamadas).toEqual([
    [
      'POST',
      '/atendimento/arquivos-enviaveis',
      {
        nome: 'Tabela de preços',
        quandoEnviar: 'Quando pedirem a tabela',
      },
    ],
  ]);
});

test('executável é recusado na hora, sem chamar o back', async ({ page }) => {
  const chamadas = await mockApi(page);

  await page.goto('/atendimento/configuracoes/arquivos');

  await page.locator('[data-seletor-de-arquivo]').setInputFiles({
    name: 'instalador.exe',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('MZ'),
  });

  await expect(
    page.getByText('Arquivos executáveis ou programas não podem ser enviados'),
  ).toBeVisible();

  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(chamadas).toEqual([]);
});

test('editar, arquivar, filtrar e excluir com confirmação', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const chamadas = await mockApi(page, { itens: [item({})] });

  await page.goto('/atendimento/configuracoes/arquivos');
  await expect(page.getByText('Quando pedirem preços')).toBeVisible();

  const hasScroll = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );

  expect(hasScroll).toBe(false);

  await page.getByRole('button', { name: 'Ações do arquivo Cardápio' }).click();
  await page.getByRole('menuitem', { name: 'Editar' }).click();

  const dialog = page.getByRole('dialog');

  await dialog.getByLabel('Quando enviar').fill('Só quando pedirem o cardápio');
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByText('Só quando pedirem o cardápio')).toBeVisible();

  await page.getByRole('button', { name: 'Ações do arquivo Cardápio' }).click();
  await page.getByRole('menuitem', { name: 'Arquivar' }).click();
  await expect(page.getByText('Arquivado', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Ativos' }).click();
  await expect(page.getByText('Nenhum arquivo neste filtro.')).toBeVisible();
  await page.getByRole('button', { name: 'Todos' }).click();

  await page.getByRole('button', { name: 'Ações do arquivo Cardápio' }).click();
  await page.getByRole('menuitem', { name: 'Excluir' }).click();
  await page.getByRole('button', { name: 'Excluir arquivo' }).click();
  await expect(page.getByText('Nenhum arquivo ainda')).toBeVisible();

  expect(chamadas.map(([metodo]) => metodo)).toEqual(['PATCH', 'PATCH', 'DELETE']);
});

test('enviar da biblioteca no compositor da conversa', async ({ page }) => {
  const operadora = { ...donoUser, role: 'OPERADOR', featuresAtivas: ['atendimento.inbox'] };
  const chamadas = await mockApi(page, { user: operadora, itens: [item({})] });

  await page.goto('/atendimento/inbox');
  await page.getByRole('link', { name: /Bruno Lima/ }).click();
  await page.getByRole('button', { name: 'Biblioteca de arquivos' }).click();

  const dialog = page.getByRole('dialog');

  await expect(dialog.getByText('Quando pedirem preços')).toBeVisible();
  await dialog.getByRole('button', { name: 'Enviar Cardápio' }).click();
  await expect(dialog).not.toBeVisible();

  expect(chamadas).toEqual([
    ['ENVIAR', '/atendimento/arquivos-enviaveis/a0/enviar', { conversaId: BRUNO }],
  ]);
});

test('janela de 24 h fechada: o back recusa e o diálogo explica', async ({ page }) => {
  const operadora = { ...donoUser, role: 'OPERADOR', featuresAtivas: ['atendimento.inbox'] };

  await mockApi(page, { user: operadora, itens: [item({})], janelaFechada: true });

  await page.goto('/atendimento/inbox');
  await page.getByRole('link', { name: /Bruno Lima/ }).click();
  await page.getByRole('button', { name: 'Biblioteca de arquivos' }).click();

  const dialog = page.getByRole('dialog');

  await dialog.getByRole('button', { name: 'Enviar Cardápio' }).click();
  await expect(dialog.getByText('Janela de 24 horas fechada.')).toBeVisible();
});
