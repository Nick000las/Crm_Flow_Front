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

/** API em memória: o mesmo contrato do back (`/atendimento/conhecimento`). */
async function mockApi(page) {
  const base = { faq: [], dadosFixos: [], limites };
  const gravacoes = [];
  let proximo = 0;

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const metodo = request.method();
    const casa = path.match(/^\/atendimento\/conhecimento\/(faq|dados-fixos)(?:\/(.+))?$/);
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/conhecimento') {
      data = base;
    } else if (casa) {
      const lista = casa[1] === 'faq' ? base.faq : base.dadosFixos;
      const corpo = request.postDataJSON();

      gravacoes.push([metodo, path, corpo]);

      if (metodo === 'POST') {
        proximo += 1;
        data = { id: `i${proximo}`, ...corpo };
        lista.push(data);
      } else if (metodo === 'PUT') {
        data = Object.assign(
          lista.find((item) => item.id === casa[2]),
          corpo,
        );
      } else {
        lista.splice(
          lista.findIndex((item) => item.id === casa[2]),
          1,
        );

        data = { id: casa[2] };
      }
    }

    await route.fulfill({ json: data });
  });

  return gravacoes;
}

test('CRUD da base de conhecimento pela tela de Configurações do Atendimento', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/base');
  await expect(page.getByText('Nenhuma pergunta cadastrada')).toBeVisible();
  await expect(page.getByText('Nenhuma informação cadastrada')).toBeVisible();

  // Criar
  await page.getByRole('button', { name: 'Nova pergunta' }).first().click();

  const dialog = page.getByRole('dialog');

  await dialog.getByLabel('Pergunta', { exact: true }).fill('Aceita pix?');
  await dialog.getByLabel('Resposta', { exact: true }).fill('Sim, sem taxa.');
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByText('Sim, sem taxa.')).toBeVisible();

  // Editar pelo menu "⋯"
  await page.getByRole('button', { name: 'Ações da pergunta Aceita pix?' }).click();
  await page.getByRole('menuitem', { name: 'Editar' }).click();
  await dialog.getByLabel('Resposta', { exact: true }).fill('Sim, e cartão.');
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByText('Sim, e cartão.')).toBeVisible();

  // Informação da empresa
  await page.getByRole('button', { name: 'Nova informação' }).first().click();
  await dialog.getByLabel('Nome', { exact: true }).fill('Endereço');
  await dialog.getByLabel('Informação', { exact: true }).fill('Rua A, 10');
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByText('Rua A, 10')).toBeVisible();

  // Excluir, com confirmação
  await page.getByRole('button', { name: 'Ações da pergunta Aceita pix?' }).click();
  await page.getByRole('menuitem', { name: 'Excluir' }).click();
  await page.getByRole('button', { name: 'Excluir pergunta' }).click();
  await expect(page.getByText('Nenhuma pergunta cadastrada')).toBeVisible();

  expect(gravacoes).toEqual([
    [
      'POST',
      '/atendimento/conhecimento/faq',
      { pergunta: 'Aceita pix?', resposta: 'Sim, sem taxa.', ativo: true },
    ],
    [
      'PUT',
      '/atendimento/conhecimento/faq/i1',
      { pergunta: 'Aceita pix?', resposta: 'Sim, e cartão.', ativo: true },
    ],
    ['POST', '/atendimento/conhecimento/dados-fixos', { rotulo: 'Endereço', valor: 'Rua A, 10' }],
    ['DELETE', '/atendimento/conhecimento/faq/i1', null],
  ]);
});
