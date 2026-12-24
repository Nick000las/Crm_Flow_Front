/**
 * @file E2E de "Duplicar funil" (S2-018): a ação na lista de funis e no editor pede confirmação e
 * abre a cópia no editor, o limite do plano trava o botão, o 400 do limite no back mostra a mensagem pronta e o
 * OPERADOR consulta os funis e não vê a ação. Back falso com estado, sem servidor real.
 */
import { expect, test } from '@playwright/test';

import { etapa, resposta, respostaDoQuadro, semAutomacao, usuario } from './helpers/funil';

const funil = (id, nome, tipo, padrao, status) => ({
  id,
  nome,
  tipo,
  position: padrao ? 0 : 1,
  padrao,
  ativo: true,
  visivelOperador: true,
  oportunidades: 0,
  automacao: semAutomacao,
  status,
});

const vendas = () =>
  funil('p1', 'Vendas', 'sales', true, [
    etapa('a1', 'novo', 'Novo', 'aberto', { probabilidadePadrao: 10 }),
    etapa('a2', 'ganho', 'Ganho', 'ganho', { probabilidadePadrao: 100 }),
  ]);

/** `limite`/`usados`: o plano; `erro400`: o back recusa a cópia com essa mensagem. */
function mockApi(page, { role = 'DONO', limite = 5, usados = 1, erro400 = null } = {}) {
  const user = usuario(role);
  const lista = [vendas()];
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
      return route.fulfill(resposta({ limite, usados, modelos: [] }));
    }

    if (req.method() === 'POST' && path === '/crm/configuracoes/pipelines/p1/duplicar') {
      chamadas.push(path);

      if (erro400) {
        return route.fulfill({
          status: 400,
          json: {
            statusCode: 400,
            error: { message: erro400, fields: { pipeline: erro400 } },
          },
        });
      }

      lista.push(
        funil('p9', 'Vendas (cópia)', 'sales', false, [
          etapa('c1', 'novo_2', 'Novo', 'aberto', { probabilidadePadrao: 10 }),
          etapa('c2', 'ganho_2', 'Ganho', 'ganho', { probabilidadePadrao: 100 }),
        ]),
      );

      return route.fulfill({
        status: 201,
        json: { statusCode: 201, data: { id: 'p9', nome: 'Vendas (cópia)' } },
      });
    }

    if (path === '/crm/configuracoes/pipelines') {
      return route.fulfill(resposta(lista));
    }

    if (path === '/crm/configuracoes/listas') {
      return route.fulfill(resposta({ status: [], motivo_perda: [] }));
    }

    const alvo = lista.find((item) => path.includes(`/quadros/crm_oportunidades/${item.id}/`));

    return route.fulfill(resposta(respostaDoQuadro(path, alvo?.status)));
  });

  return { chamadas };
}

const editor = (page, nome) => page.getByRole('dialog', { name: nome });

const confirmar = (page) =>
  page.getByRole('alertdialog').getByRole('button', { name: 'Criar cópia' }).click();

test('na lista de funis, "Duplicar funil" cria a cópia e abre o editor dela depois de confirmar', async ({
  page,
}) => {
  const { chamadas } = mockApi(page);

  await page.goto('/crm/configuracoes/pipelines?pipeline=p1');
  await page.getByRole('button', { name: 'Duplicar funil' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  expect(chamadas).toHaveLength(0);

  await page.getByRole('button', { name: 'Duplicar funil' }).click();
  await confirmar(page);

  await expect(page).toHaveURL(/\?pipeline=p9&editar=funil$/);
  await expect(editor(page, 'Funil Vendas (cópia)')).toBeVisible();

  await expect(
    page.getByText('Funil "Vendas (cópia)" criado. Revise e ajuste as etapas.'),
  ).toBeVisible();

  expect(chamadas).toEqual(['/crm/configuracoes/pipelines/p1/duplicar']);

  // Só Funil e Etapa na tela.
  await expect(editor(page, 'Funil Vendas (cópia)').getByText(/pipeline|status/i)).toHaveCount(0);
});

test('no editor do quadro, "Duplicar funil" leva ao quadro da cópia com o editor aberto', async ({
  page,
}) => {
  mockApi(page);

  await page.goto('/kanban/pipeline/p1?editar=funil');
  await editor(page, 'Funil Vendas').getByRole('button', { name: 'Mais ações do funil' }).click();
  await page.getByRole('menuitem', { name: 'Duplicar funil' }).click();
  await confirmar(page);

  await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=p9&editar=funil$/);
  await expect(editor(page, 'Funil Vendas (cópia)')).toBeVisible();
});

test('no editor, "Duplicar funil" pergunta antes de descartar a etapa que não foi salva', async ({
  page,
}) => {
  const { chamadas } = mockApi(page);
  const descarte = page.getByRole('alertdialog', { name: 'Descartar alterações não salvas?' });

  await page.goto('/crm/negocios?pipeline=p1&editar=funil');

  const painel = editor(page, 'Funil Vendas');
  const nome = painel
    .getByRole('region', { name: 'Editar etapa Novo' })
    .getByRole('textbox', { name: 'Nome da etapa' });

  async function duplicar() {
    await painel.getByRole('button', { name: 'Mais ações do funil' }).click();
    await page.getByRole('menuitem', { name: 'Duplicar funil' }).click();
  }

  await painel.getByRole('button', { name: 'Editar etapa Novo' }).click();
  await nome.fill('Primeiro contato');

  await duplicar();
  await descarte.getByRole('button', { name: 'Continuar editando' }).click();
  await expect(descarte).toBeHidden();
  await expect(nome).toHaveValue('Primeiro contato');

  await duplicar();
  await descarte.getByRole('button', { name: 'Descartar alterações' }).click();
  await expect(nome).toHaveCount(0);

  // Desistir da cópia depois disso não deixa rascunho para trás.
  const copia = page.getByRole('alertdialog', { name: 'Duplicar o funil "Vendas"?' });

  await copia.getByRole('button', { name: 'Cancelar' }).click();
  await expect(copia).toBeHidden();
  expect(chamadas).toHaveLength(0);
  await page.keyboard.press('Escape');
  await expect(painel).toBeHidden();
});

test('no limite do plano o botão fica desabilitado e diz por quê', async ({ page }) => {
  const { chamadas } = mockApi(page, { limite: 1, usados: 1 });

  await page.goto('/crm/configuracoes/pipelines?pipeline=p1');
  await expect(page.getByRole('button', { name: 'Duplicar funil' })).toBeDisabled();
  await expect(page.getByText(/plano permite mais funis/).first()).toBeAttached();
  expect(chamadas).toHaveLength(0);
});

test('limite recusado pelo back (400) mostra a mensagem pronta e não abre o editor', async ({
  page,
}) => {
  mockApi(page, { erro400: 'O limite desta empresa é de 5 funis, contando os desativados.' });

  await page.goto('/crm/configuracoes/pipelines?pipeline=p1');
  await page.getByRole('button', { name: 'Duplicar funil' }).click();
  await confirmar(page);

  await expect(
    page.getByText('O limite desta empresa é de 5 funis, contando os desativados.').first(),
  ).toBeVisible();

  await expect(page).not.toHaveURL(/editar=funil/);
});

test('o OPERADOR consulta os funis, sem "Duplicar funil"', async ({ page }) => {
  mockApi(page, { role: 'OPERADOR' });

  await page.goto('/crm/configuracoes/pipelines?pipeline=p1&editar=funil');
  await expect(editor(page, 'Funil Vendas')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Duplicar funil' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Mais ações do funil' }).click();
  await expect(page.getByRole('menuitem', { name: 'Ver tutorial do editor' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Duplicar funil' })).toHaveCount(0);
});
