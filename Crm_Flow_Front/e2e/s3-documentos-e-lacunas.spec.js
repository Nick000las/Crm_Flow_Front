/**
 * @file S3-F07 e S3-F08 pela tela, com a API em memória: envio de documento, validade por trecho e
 * histórico; documento a partir de uma pergunta sem resposta.
 */
import { Buffer } from 'node:buffer';

import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  userId: 'u1',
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

async function mockApi(page) {
  const documentos = [];
  const trechos = [
    { id: 't1', posicao: 0, pagina: null, texto: 'Promoção de janeiro', validoAte: null },
  ];
  const lacunas = [
    {
      id: 'l1',
      pergunta: 'tem estacionamento?',
      total: 3,
      situacao: 'aberta',
      ultimaVez: new Date().toISOString(),
      nosUltimosSeteDias: 3,
      nosUltimosTrintaDias: 3,
    },
  ];
  const gravacoes = [];

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = request.method();
    const base = '/atendimento/conhecimento/documentos';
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
    } else if (path === '/atendimento/conhecimento') {
      data = { faq: [], dadosFixos: [], limites };
    } else if (path === base && metodo === 'POST') {
      gravacoes.push([metodo, path, request.postDataBuffer().toString()]);

      documentos.push({
        id: 'd1',
        nome: 'promos.txt',
        estado: 'pronto',
        origem: 'arquivo',
        totalTrechos: 1,
        validoAte: '2030-12-31',
        situacao: 'vigente',
      });

      status = 201;
      data = documentos[0];
    } else if (path === base) {
      data = { itens: documentos, limites: { tamanhoMaximoBytes: 10485760 } };
    } else if (path === `${base}/d1/trechos`) {
      data = { itens: trechos };
    } else if (path === `${base}/d1/trechos/t1`) {
      gravacoes.push([metodo, path, request.postDataJSON()]);
      trechos[0] = { ...trechos[0], ...request.postDataJSON(), situacao: 'vencido' };
      data = trechos[0];
    } else if (path === `${base}/auditoria`) {
      const antigo = url.searchParams.has('cursor');

      data = {
        itens: [
          {
            id: antigo ? 'a2' : 'a1',
            nome: antigo ? 'antigo.txt' : 'promos.txt',
            campo: 'validade',
            trechoId: antigo ? null : 't1',
            posicaoDoTrecho: antigo ? null : 0,
            antes: null,
            depois: '2020-01-01',
            usuario: { id: 'u1', nome: 'Maria Silva' },
            criadaEm: new Date().toISOString(),
          },
        ],
        proximoCursor: antigo ? null : 'abc',
      };
    } else if (path === '/atendimento/conhecimento/lacunas') {
      data = {
        itens: url.searchParams.get('situacao') === 'aberta' ? lacunas : [],
        resumo: { abertas: lacunas.length, ignoradas: 0, resolvidas: 0 },
        retencaoDias: 90,
      };
    } else if (path === '/atendimento/conhecimento/lacunas/l1/documento') {
      gravacoes.push([metodo, path, request.postDataJSON()]);
      lacunas.length = 0;
      status = 201;
      data = { documento: { estado: 'enviado' }, lacuna: { id: 'l1', situacao: 'resolvida' } };
    }

    await route.fulfill({ status, json: data });
  });

  return gravacoes;
}

for (const largura of [360, 1280]) {
  test(`documentos, trechos, histórico e pergunta (${largura}px)`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 900 });

    const gravacoes = await mockApi(page);

    await page.goto('/atendimento/configuracoes/base');

    const bloco = page.getByRole('region', { name: 'Documentos e páginas', exact: true });

    await bloco.getByRole('button', { name: 'Enviar documento' }).click();
    await expect(bloco.getByText('Escolha um arquivo.')).toBeVisible();

    await bloco.getByLabel('Arquivo (PDF, DOCX ou TXT)').setInputFiles({
      name: 'promos.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Promoção'),
    });

    await bloco.getByLabel('Válido até (opcional)').fill('2030-12-31');
    await bloco.getByRole('button', { name: 'Enviar documento' }).click();
    await expect(bloco.getByText('promos.txt')).toBeVisible();
    expect(gravacoes[0][2]).toContain('name="validoAte"');

    await bloco.getByRole('button', { name: 'Editar validade e categoria de promos.txt' }).click();

    await bloco.getByRole('button', { name: 'Validade por parte do texto de promos.txt' }).click();
    await expect(bloco.getByText(/o texto é dividido de novo/)).toBeVisible();
    await bloco.getByLabel('Válido até (parte 1)').fill('2020-01-01');
    await expect(bloco.getByText('Vencido: o bot não usa mais esta parte.')).toBeVisible();
    expect(gravacoes[1][2]).toEqual({ validoAte: '2020-01-01' });

    await bloco.getByRole('button', { name: 'Histórico de mudanças' }).click();

    const dialog = page.getByRole('dialog');

    await expect(dialog.getByText('Validade da parte 1: sem data → 01/01/2020')).toBeVisible();
    await dialog.getByRole('button', { name: 'Carregar mais antigas' }).click();
    await expect(dialog.getByText('antigo.txt')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();

    await page.getByRole('button', { name: 'Mais ações da pergunta: tem estacionamento?' }).click();

    await page.getByRole('menuitem', { name: 'Criar documento' }).click();

    await expect(dialog.getByLabel('Título')).toHaveValue('tem estacionamento?');
    await dialog.getByRole('button', { name: 'Criar documento' }).click();
    await expect(dialog.getByText('Escreva a resposta.')).toBeVisible();
    await dialog.getByLabel('Resposta').fill('Sim, gratuito.');
    await dialog.getByRole('button', { name: 'Criar documento' }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page.getByText('Nenhuma pergunta sem resposta')).toBeVisible();

    expect(gravacoes[2][2]).toEqual({
      titulo: 'tem estacionamento?',
      texto: 'Sim, gratuito.',
      validoAte: null,
    });

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
  });
}
