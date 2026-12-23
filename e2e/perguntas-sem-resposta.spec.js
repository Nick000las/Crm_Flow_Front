import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.ia'],
};
const limites = {
  FAQ_ITENS: 100,
  FAQ_PERGUNTA: 300,
  FAQ_RESPOSTA: 1500,
  DADOS_FIXOS_ITENS: 30,
  DADOS_FIXOS_ROTULO: 60,
  DADOS_FIXOS_VALOR: 500,
};

const lacuna = (id, pergunta, total, extra = {}) => ({
  id,
  pergunta,
  total,
  situacao: 'aberta',
  primeiraVez: '2026-11-20T12:00:00.000Z',
  ultimaVez: new Date().toISOString(),
  nosUltimosSeteDias: total,
  nosUltimosTrintaDias: total,
  reaberta: false,
  ...extra,
});

/** API em memória com o contrato do back (`/atendimento/conhecimento/lacunas`). */
async function mockApi(page, { lacunas = [], erroNaLista = false } = {}) {
  const todas = lacunas.map((item) => ({ ...item }));
  const chamadas = [];

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = request.method();
    let status = 200;
    let body = { data: [] };

    if (path === '/auth/session') {
      body = { data: { accessToken: 'test-access-token', user } };
    } else if (path === '/me') {
      body = { data: user };
    } else if (path === '/notificacoes') {
      body = { data: { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 } };
    } else if (path === '/notificacoes/nao-lidas') {
      body = { data: { total: 0 } };
    } else if (path === '/atendimento/conhecimento') {
      body = { data: { faq: [], dadosFixos: [], limites } };
    } else if (path === '/atendimento/conhecimento/documentos') {
      body = { data: { itens: [], limites: { paginasImportadas: 50, importacoesPorHora: 10 } } };
    } else if (path === '/atendimento/conhecimento/lacunas' && metodo === 'GET') {
      if (erroNaLista) {
        status = 500;
        body = { statusCode: 500, error: { code: 'INTERNAL', message: 'Falha' } };
      } else {
        const situacao = url.searchParams.get('situacao');
        const conta = (chave) => todas.filter((item) => item.situacao === chave).length;

        body = {
          data: {
            itens: todas
              .filter((item) => item.situacao === situacao)
              .toSorted((a, b) => b.total - a.total),
            resumo: {
              abertas: conta('aberta'),
              ignoradas: conta('ignorada'),
              resolvidas: conta('resolvida'),
            },
            retencaoDias: 90,
          },
        };
      }
    } else if (/^\/atendimento\/conhecimento\/lacunas\/[^/]+\/[a-z]+$/u.test(path)) {
      const [, , , , id, acao] = path.split('/');
      const item = todas.find((candidato) => candidato.id === id);
      const situacoes = { ignorar: 'ignorada', resolver: 'resolvida', reabrir: 'aberta' };

      chamadas.push(['POST', acao, id]);
      item.situacao = situacoes[acao];
      body = { data: { id, situacao: item.situacao } };
    } else if (path === '/atendimento/conhecimento/faq' && metodo === 'POST') {
      chamadas.push(['FAQ', request.postDataJSON()]);
      status = 201;
      body = { data: { id: 'f1', ...request.postDataJSON() } };
    }

    await route.fulfill({ status, json: { statusCode: status, ...body } });
  });

  return chamadas;
}

const PIX = lacuna('l1', 'Vocês aceitam Pix parcelado?', 5);
const VAGA = lacuna('l2', 'Tem estacionamento no local?', 2, { nosUltimosSeteDias: 0 });
const BOLO = lacuna('l3', 'Fazem bolo sem lactose?', 1, { reaberta: true });

test('lista ordenada, números, privacidade e as ações do dono', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const chamadas = await mockApi(page, { lacunas: [VAGA, PIX, BOLO] });

  await page.goto('/atendimento/configuracoes/base');

  const bloco = page.getByRole('region', { name: 'Perguntas sem resposta' });

  await expect(bloco.getByText(/O que os clientes perguntaram e o bot não soube/)).toBeVisible();

  await expect(
    bloco.getByText(/guardamos só o texto da pergunta, sem nome, telefone/),
  ).toBeVisible();

  await expect(bloco.getByText(/90 dias depois da última vez/)).toBeVisible();

  // Ordem: a mais repetida primeiro; os números da linha.
  const linhas = bloco.getByRole('listitem');

  await expect(linhas).toHaveCount(3);
  await expect(linhas.nth(0)).toContainText('Vocês aceitam Pix parcelado?');
  await expect(linhas.nth(0)).toContainText('5 vezes');
  await expect(linhas.nth(0)).toContainText('5 nos últimos 7 dias');
  await expect(linhas.nth(0)).toContainText('Última vez: hoje');
  await expect(linhas.nth(1)).toContainText('Tem estacionamento no local?');
  await expect(linhas.nth(1)).not.toContainText('nos últimos 7 dias');
  await expect(linhas.nth(2)).toContainText('1 vez');
  await expect(linhas.nth(2)).toContainText('Voltou a aparecer depois de respondida');

  // Filtros com contagem.
  await expect(bloco.getByRole('button', { name: /Para responder\s*3/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  // Ignorar pelo teclado: abre o menu e escolhe.
  await bloco
    .getByRole('button', { name: 'Mais ações da pergunta: Tem estacionamento no local?' })
    .focus();

  await page.keyboard.press('Enter');
  await page.getByRole('menuitem', { name: 'Ignorar' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Pergunta ignorada\. Não voltaremos a mostrar/)).toBeVisible();
  await expect(linhas).toHaveCount(2);

  // Já respondida.
  await bloco
    .getByRole('button', { name: 'Mais ações da pergunta: Fazem bolo sem lactose?' })
    .click();

  await page.getByRole('menuitem', { name: 'Já respondida' }).click();

  await expect(linhas).toHaveCount(1);

  expect(chamadas).toEqual([
    ['POST', 'ignorar', 'l2'],
    ['POST', 'resolver', 'l3'],
  ]);

  // As ignoradas ficam guardadas e podem voltar.
  await bloco.getByRole('button', { name: /Ignoradas\s*1/ }).click();
  await expect(linhas).toHaveCount(1);
  await expect(linhas.first()).toContainText('Tem estacionamento no local?');

  await bloco
    .getByRole('button', { name: 'Voltar para a lista a pergunta: Tem estacionamento no local?' })
    .click();

  await expect(bloco.getByText('Nenhuma pergunta ignorada')).toBeVisible();
  await bloco.getByRole('button', { name: /Para responder/ }).click();
  await expect(linhas).toHaveCount(2);
});

test('"Responder" abre o formulário com a pergunta pronta e só salva quando o dono salva', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const chamadas = await mockApi(page, { lacunas: [PIX, VAGA] });

  await page.goto('/atendimento/configuracoes/base');

  const bloco = page.getByRole('region', { name: 'Perguntas sem resposta' });

  await bloco
    .getByRole('button', {
      name: 'Responder a pergunta: Vocês aceitam Pix parcelado?',
    })
    .click();

  const dialog = page.getByRole('dialog');

  await expect(dialog.getByLabel('Pergunta', { exact: true })).toHaveValue(
    'Vocês aceitam Pix parcelado?',
  );

  await expect(dialog.getByLabel('Resposta', { exact: true })).toHaveValue('');

  // Abrir não salva nada.
  expect(chamadas).toEqual([]);

  // Cancelar também não: a pergunta continua na lista.
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(bloco.getByRole('listitem')).toHaveCount(2);
  expect(chamadas).toEqual([]);

  // Escrever a resposta e salvar: grava a FAQ e marca a pergunta como respondida.
  await bloco
    .getByRole('button', {
      name: 'Responder a pergunta: Vocês aceitam Pix parcelado?',
    })
    .click();

  await page.getByRole('dialog').getByLabel('Resposta', { exact: true }).fill('Sim, em até 3x.');
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click();

  await expect(
    page.getByText(/Resposta salva na base e pergunta marcada como respondida/),
  ).toBeVisible();

  await expect(bloco.getByRole('listitem')).toHaveCount(1);

  expect(chamadas).toEqual([
    ['FAQ', { pergunta: 'Vocês aceitam Pix parcelado?', resposta: 'Sim, em até 3x.', ativo: true }],
    ['POST', 'resolver', 'l1'],
  ]);
});

test('estado vazio ensina como a lista se forma; erro de carga avisa', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mockApi(page, { lacunas: [] });
  await page.goto('/atendimento/configuracoes/base');

  const bloco = page.getByRole('region', { name: 'Perguntas sem resposta' });

  await expect(bloco.getByText('Nenhuma pergunta sem resposta')).toBeVisible();
  await expect(bloco.getByText(/É só escrever a resposta e salvar/)).toBeVisible();

  await bloco.getByRole('button', { name: /Já respondidas/ }).click();
  await expect(bloco.getByText('Nenhuma pergunta marcada como respondida')).toBeVisible();
});

test('erro ao carregar a lista mostra o aviso no bloco', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mockApi(page, { erroNaLista: true });
  await page.goto('/atendimento/configuracoes/base');

  const bloco = page.getByRole('region', { name: 'Perguntas sem resposta' });

  await expect(
    bloco.getByText('Não foi possível carregar as perguntas sem resposta'),
  ).toBeVisible();
});

test('no celular: sem rolagem horizontal e ações ao alcance', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });

  await mockApi(page, {
    lacunas: [
      lacuna('l1', 'Vocês fazem entrega de bolo decorado em cidades vizinhas no sábado?', 12),
    ],
  });

  await page.goto('/atendimento/configuracoes/base');

  const bloco = page.getByRole('region', { name: 'Perguntas sem resposta' });

  await expect(bloco.getByRole('button', { name: /^Responder a pergunta/ })).toBeVisible();

  const larguras = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);

  expect(larguras[0]).toBeLessThanOrEqual(larguras[1]);
});
