/**
 * @file E2E do Kanban com a API simulada: oferecer a conclusão do prazo ao mover para a coluna final e
 * criar um quadro só com nome, modelo e equipe.
 */
import { expect, test } from '@playwright/test';

import { dadosDaTela } from './helpers/api-das-telas';
import { resposta } from './helpers/funil';

const VERSAO = (n) => `2026-12-10T12:00:0${n}.000Z`;

async function abrir(page, url = '/kanban?quadro=b1') {
  const cards = [
    { id: 'com-prazo', titulo: 'Enviar proposta', dadosExtras: { prazo: '2026-12-01' } },
    { id: 'sem-prazo', titulo: 'Ligar para o cliente', dadosExtras: {} },
  ].map((card) => ({ ...card, colunaId: 'c0', responsavelId: null, updatedAt: VERSAO(0) }));
  const estado = { cards, edicoes: [], quadros: [], recusar: false, versao: 0 };
  const quadro = () => ({
    id: 'b1',
    nome: 'Projeto Operação',
    boardType: 'projetos',
    canEdit: true,
    participantes: [],
    colunas: ['A fazer', 'Em andamento', 'Concluído'].map((nome, ordem) => ({
      id: `c${ordem}`,
      nome,
      ordem,
      cards: estado.cards.filter((card) => card.colunaId === `c${ordem}`),
    })),
  });

  await page.route(
    ({ pathname }) => pathname.startsWith('/api/'),
    async (route) => {
      const req = route.request();
      const { pathname, searchParams } = new URL(req.url());
      const path = pathname.replace(/^\/api/, '');
      const metodo = req.method();
      const corpo = metodo === 'GET' ? null : req.postDataJSON();
      const [, id, mover] = /^\/kanban\/cards\/([^/]+)(\/mover)?$/.exec(path) ?? [];
      const card = estado.cards.find((item) => item.id === id);

      if (card && metodo === 'PATCH') {
        if (mover) {
          card.colunaId = corpo.novaColunaId;
        } else {
          estado.edicoes.push({ id, ...corpo });

          if (estado.recusar) {
            return route.fulfill({
              status: 409,
              json: {
                statusCode: 409,
                error: { code: 'RESOURCE_CONFLICT', message: 'Há itens da lista em aberto.' },
              },
            });
          }

          card.dadosExtras = { ...card.dadosExtras, ...corpo.dadosExtras };
        }

        estado.versao += 1;
        card.updatedAt = VERSAO(estado.versao);

        return route.fulfill(resposta({ ...card, boardId: 'b1' }));
      }

      if (card) {
        return route.fulfill(resposta({ ...card, boardId: 'b1' }));
      }

      if (path === '/kanban/boards' && metodo === 'POST') {
        estado.quadros.push(corpo);

        return route.fulfill({ status: 201, json: { statusCode: 201, data: { id: 'b1' } } });
      }

      return route.fulfill(
        resposta(path === '/kanban/boards/b1' ? quadro() : dadosDaTela(path, searchParams, corpo)),
      );
    },
  );

  await page.goto(url);

  return estado;
}

const coluna = (page, nome) => page.getByRole('region', { name: nome, exact: true });
const pergunta = (page) => page.getByRole('alertdialog', { name: 'Concluir também o prazo?' });

const arrastar = (page, titulo, destino) =>
  page.getByRole('button', { name: titulo }).first().dragTo(coluna(page, destino));

test.describe('Kanban: prazo ao mover para a coluna final', () => {
  test('oferece concluir o prazo e grava só isso', async ({ page }) => {
    const estado = await abrir(page);

    await arrastar(page, 'Enviar proposta', 'Concluído');
    await expect(pergunta(page)).toContainText('01/12/2026');
    expect(estado.edicoes).toHaveLength(0);

    await pergunta(page).getByRole('button', { name: 'Concluir prazo' }).click();
    await expect(pergunta(page)).toBeHidden();
    await expect(page.getByText('Prazo concluído.')).toBeVisible();

    expect(estado.edicoes).toEqual([
      { id: 'com-prazo', dadosExtras: { prazoConcluido: true }, expectedUpdatedAt: VERSAO(1) },
    ]);
  });

  test('deixar em aberto não grava, e sem prazo nem pergunta', async ({ page }) => {
    const estado = await abrir(page);

    await arrastar(page, 'Enviar proposta', 'Concluído');
    await pergunta(page).getByRole('button', { name: 'Deixar em aberto' }).click();
    await expect(pergunta(page)).toBeHidden();

    await arrastar(page, 'Ligar para o cliente', 'Concluído');
    await expect(coluna(page, 'Concluído').getByText('Ligar para o cliente')).toBeVisible();
    await expect(pergunta(page)).toHaveCount(0);
    expect(estado.edicoes).toHaveLength(0);
  });

  test('a recusa do servidor aparece na janela, que continua aberta', async ({ page }) => {
    const estado = await abrir(page);

    estado.recusar = true;
    await arrastar(page, 'Enviar proposta', 'Concluído');
    await pergunta(page).getByRole('button', { name: 'Concluir prazo' }).click();
    await expect(pergunta(page).getByRole('alert')).toHaveText('Há itens da lista em aberto.');
  });

  test('mover pelo editor também oferece, e o prazo concluído aparece nele', async ({ page }) => {
    await abrir(page, '/kanban?quadro=b1&card=com-prazo');
    await page.getByLabel('Coluna do card').selectOption('Concluído');
    await pergunta(page).getByRole('button', { name: 'Concluir prazo' }).click();
    await expect(pergunta(page)).toBeHidden();
    await expect(page.getByRole('checkbox', { name: 'Entrega concluída' })).toBeChecked();

    // Nada ficou pendente no editor: fechar não pede para descartar.
    await expect(page.getByText('Nenhuma alteração pendente')).toBeVisible();
    await page.getByRole('button', { name: 'Fechar card' }).click();
    await expect(page.getByRole('heading', { name: 'Detalhes do card' })).toBeHidden();

    // O card fechado não reabre sozinho pelo link, mas abre de novo com um clique.
    await expect(page).not.toHaveURL(/card=/);
    await page.getByRole('button', { name: 'Enviar proposta' }).first().click();
    await expect(page.getByRole('heading', { name: 'Detalhes do card' })).toBeVisible();
    await page.getByRole('button', { name: 'Fechar card' }).click();
    await expect(page.getByRole('heading', { name: 'Detalhes do card' })).toBeHidden();
  });
});

test('o quadro novo não pede categoria: ela vem do modelo', async ({ page }) => {
  const estado = await abrir(page, '/kanban');

  await page.getByRole('button', { name: 'Novo quadro' }).click();

  const janela = page.getByRole('dialog', { name: 'Novo quadro' });

  await expect(janela.getByText('Categoria')).toHaveCount(0);
  await janela.getByLabel('Nome do quadro').fill('Redes sociais');
  await janela.getByRole('radio', { name: /Conteúdo/ }).click();
  await janela.getByRole('button', { name: 'Salvar quadro' }).click();

  await expect.poll(() => estado.quadros).toHaveLength(1);

  expect(estado.quadros[0]).toMatchObject({
    nome: 'Redes sociais',
    boardType: 'postagens_agencia',
  });
});

test('quadro que não abre explica o motivo e abre em "Tentar de novo"', async ({ page }) => {
  let falhar = true;

  await abrir(page, '/kanban');

  await page.route(
    ({ pathname }) => pathname === '/api/kanban/boards/b1',
    (route) =>
      falhar
        ? route.fulfill({
            status: 404,
            json: {
              statusCode: 404,
              error: { code: 'NOT_FOUND', message: 'Quadro não encontrado.' },
            },
          })
        : route.fallback(),
  );

  await page.goto('/kanban?quadro=b1');

  const aviso = page.getByRole('alert').filter({ hasText: 'Não foi possível abrir o quadro' });

  await expect(aviso).toContainText('Quadro não encontrado.');
  await expect(aviso.getByRole('link', { name: 'Ver todos os quadros' })).toBeVisible();

  falhar = false;
  await aviso.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(coluna(page, 'A fazer')).toBeVisible();
});
