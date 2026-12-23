/**
 * @file E2E das mensagens automáticas na seção Bot (S1-C09), com a API mockada: validação do par
 * texto e horas, gravação e confirmação ao sair com texto não salvo.
 */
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
const CAMINHO = '/atendimento/configuracao/mensagens-automaticas';
const LIMITES = { texto: 1000, horasMinimo: 1, horasMaximo: 23 };

/** API em memória: o mesmo contrato do back. */
async function mockApi(page) {
  let estado = {
    boasVindas: '',
    foraDoHorario: '',
    inatividade: '',
    inatividadeHoras: null,
  };
  const gravacoes = [];

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/configuracao/bot') {
      data = { ligado: false, canais: [] };
    } else if (path === CAMINHO) {
      if (request.method() === 'PUT') {
        estado = request.postDataJSON();
        gravacoes.push(estado);
      }

      data = { ...estado, atualizadoEm: null, limites: LIMITES };
    }

    await route.fulfill({ json: data });
  });

  return gravacoes;
}

test('configura os três textos, exigindo as horas do encerramento', async ({ page }) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/persona');

  await page.getByRole('textbox', { name: 'Boas-vindas' }).fill('Olá!');
  await page.getByRole('textbox', { name: 'Encerramento por inatividade' }).fill('Até logo!');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  const horas = page.getByRole('textbox', { name: /quantas horas/ });

  await expect(page.getByText('Informe depois de quantas horas encerrar.')).toBeVisible();
  await expect(horas).toBeFocused();
  expect(gravacoes).toEqual([]);

  await horas.fill('3');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect(page.getByText('Mensagens salvas.')).toBeVisible();
  await expect(page.getByText('Alterações não salvas')).toHaveCount(0);

  // A mensagem de fora do horário fica na tela Horário e não apaga as outras.
  await page.goto('/atendimento/configuracoes/horario');
  await page.getByRole('textbox', { name: 'Fora do horário' }).fill('Estamos fechados.');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByText('Mensagens salvas.')).toBeVisible();

  const conversa = { boasVindas: 'Olá!', inatividade: 'Até logo!', inatividadeHoras: 3 };

  expect(gravacoes).toEqual([
    { ...conversa, foraDoHorario: '' },
    { ...conversa, foraDoHorario: 'Estamos fechados.' },
  ]);
});

test('pede confirmação ao sair da seção com mensagem não salva', async ({ page }) => {
  await mockApi(page);
  await page.goto('/atendimento/configuracoes/persona');

  await page.getByRole('textbox', { name: 'Boas-vindas' }).fill('Texto não salvo');
  await page.getByRole('link', { name: 'O que o bot sabe' }).click();

  await expect(
    page.getByRole('alertdialog').getByText('Descartar alterações não salvas?'),
  ).toBeVisible();
});
