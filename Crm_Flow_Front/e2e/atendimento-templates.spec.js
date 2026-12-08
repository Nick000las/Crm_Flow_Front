import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.canal_whatsapp'],
};
const canal = { id: 'c1', tipo: 'whatsapp', nome: 'Loja', estado: 'ativo', tokenConfigurado: true };

/** API em memória: o mesmo contrato do back (`/atendimento/templates`). */
async function mockApi(page, inicial = []) {
  const estado = { templates: [...inicial] };
  const gravacoes = [];

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const method = request.method();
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
    } else if (path === '/atendimento/canais') {
      data = [canal];
    } else if (path === '/atendimento/templates/campos') {
      data = [{ chave: 'primeiroNome', rotulo: 'Primeiro nome', tipo: 'texto' }];
    } else if (path === '/atendimento/templates' && method === 'POST') {
      const corpo = request.postDataJSON();
      const criado = {
        ...corpo,
        id: 'tpl1',
        estado: 'rascunho',
        motivoRejeicao: null,
        metaTemplateId: null,
      };

      gravacoes.push(corpo);
      estado.templates.push(criado);
      data = criado;
      status = 201;
    } else if (path === '/atendimento/templates/tpl1/enviar') {
      gravacoes.push('enviar');
      estado.templates[0] = { ...estado.templates[0], estado: 'em_aprovacao' };
      data = estado.templates[0];
    } else if (path === '/atendimento/templates') {
      data = estado.templates;
    }

    await route.fulfill({ status, json: data });
  });

  return gravacoes;
}

test('cria um template com variável do CRM, vê a prévia e envia para aprovação', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/templates');
  await page.getByRole('button', { name: 'Novo template' }).first().click();

  const dialog = page.getByRole('dialog');

  await dialog.getByLabel('Nome', { exact: true }).fill('Boas Vindas');
  await expect(dialog.getByLabel('Nome', { exact: true })).toHaveValue('boas_vindas');

  const mensagem = dialog.getByLabel('Mensagem', { exact: true });

  await mensagem.fill('Olá ');
  await dialog.getByRole('button', { name: 'Inserir campo: Primeiro nome' }).click();
  await expect(mensagem).toHaveValue('Olá {{primeiroNome}}');
  await mensagem.pressSequentially(', tudo bem?');

  await dialog.getByLabel('Exemplo de Primeiro nome').fill('Ana');
  await expect(dialog.getByRole('region', { name: 'Prévia' })).toContainText('Olá Ana, tudo bem?');

  await dialog.getByRole('button', { name: 'Adicionar botão' }).click();
  await dialog.getByLabel('Texto do botão 1').fill('Quero saber');

  await dialog.getByRole('button', { name: 'Salvar e enviar para aprovação' }).click();

  await expect(page.getByText('Template enviado para a aprovação da Meta.')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Pendente' })).toBeVisible();

  expect(gravacoes).toEqual([
    {
      canalId: 'c1',
      nome: 'boas_vindas',
      idioma: 'pt_BR',
      categoria: 'utility',
      cabecalho: null,
      corpo: 'Olá {{primeiroNome}}, tudo bem?',
      rodape: null,
      variaveis: [{ campo: 'primeiroNome', exemplo: 'Ana' }],
      botoes: [{ tipo: 'resposta_rapida', texto: 'Quero saber' }],
    },
    'enviar',
  ]);
});

test('mostra o status rejeitado com o motivo da Meta', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  await mockApi(page, [
    {
      id: 'tpl2',
      canalId: 'c1',
      nome: 'promocao',
      idioma: 'pt_BR',
      categoria: 'marketing',
      cabecalho: null,
      corpo: 'Aproveite.',
      rodape: null,
      variaveis: [],
      botoes: [],
      estado: 'rejeitado',
      motivoRejeicao: 'A categoria não combina com o texto.',
      metaTemplateId: '1',
    },
  ]);

  await page.goto('/atendimento/templates');

  await expect(page.getByRole('cell', { name: /Rejeitado/ })).toContainText(
    'A categoria não combina com o texto.',
  );
});

test('o cadastro avisa o custo da categoria antes do envio', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mockApi(page);
  await page.goto('/atendimento/templates');
  await page.getByRole('button', { name: 'Novo template' }).first().click();

  const dialog = page.getByRole('dialog');
  const aviso = dialog.locator('[data-aviso-de-custo]');

  await expect(aviso).toContainText('Categoria: Utilidade');
  await expect(aviso).toContainText('9 vezes a utilidade');

  await dialog.getByLabel('Categoria', { exact: true }).selectOption('marketing');

  await expect(aviso).toContainText('Categoria: Marketing');
  await expect(aviso).toContainText('9 vezes uma de utilidade');
});
