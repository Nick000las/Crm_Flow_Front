/**
 * @file E2E da limpeza de conversas antigas (S3-F03) com a API mockada: desligada por padrão, só liga
 * depois de simular os mesmos prazos e confirmar; alongar e desligar não pedem; MASTER só lê.
 */
import { expect, test } from '@playwright/test';

const CONTAGENS = {
  conversas: 12,
  mensagens: 340,
  midias: 5,
  contatos: 9,
  maisAntigaEm: '2024-03-10T12:00:00.000Z',
};

async function mockApi(
  page,
  { role = 'DONO', ligado = false, features = ['atendimento.ia', 'atendimento.inbox'] } = {},
) {
  const usuario = {
    id: 'u1',
    nome: 'Maria Silva',
    email: 'maria@example.test',
    role,
    tenantId: 't1',
    modulosAtivos: ['atendimento'],
    featuresAtivas: features,
  };
  const estado = {
    ligado,
    mesesConversa: 18,
    mesesMidia: 18,
    simulacao: null,
    limites: { minimo: 1, maximo: 600 },
  };
  const chamadas = [];

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = request.method();
    let data = [];

    if (path === '/auth/session') {
      data =
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'test-access-token', user: usuario };
    } else if (path === '/me') {
      data = usuario;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/conversas') {
      data = { itens: [], proximoCursor: null };
    } else if (path === '/atendimento/expurgo/simular') {
      chamadas.push(['simular', request.postDataJSON()]);
      data = CONTAGENS;
    } else if (path === '/atendimento/expurgo/execucoes') {
      data = {
        itens: ligado
          ? [
              {
                id: 'e1',
                ...CONTAGENS,
                mesesConversa: 18,
                mesesMidia: 18,
                erroCodigo: null,
                iniciadaEm: '2026-12-20T03:00:00.000Z',
                concluidaEm: '2026-12-20T03:00:09.000Z',
              },
            ]
          : [],
      };
    } else if (path === '/atendimento/expurgo') {
      if (metodo === 'PUT') {
        chamadas.push(['salvar', request.postDataJSON()]);
        Object.assign(estado, request.postDataJSON());
      }

      data = estado;
    }

    await route.fulfill({ status: 200, json: { statusCode: 200, data } });
  });

  return chamadas;
}

const abrir = (page) => page.goto('/atendimento/configuracoes/privacidade');

test('nasce desligada; ligar exige simular os mesmos prazos e confirmar', async ({ page }) => {
  const chamadas = await mockApi(page);

  await abrir(page);

  const ligar = page.getByRole('button', { name: 'Ligar limpeza' });
  const conversas = page.getByLabel(/^Conversas: remover/);

  await expect(page.locator('[data-estado-expurgo]')).toHaveText('Desligada');
  await expect(page.getByText('Nenhuma limpeza foi feita ainda.')).toBeVisible();
  await expect(ligar).toBeDisabled();

  await page.getByRole('button', { name: 'Simular' }).click();
  await expect(page.locator('[data-simulacao]')).toContainText('12 conversas, 340 mensagens');
  await expect(ligar).toBeEnabled();

  // Mudou o prazo: a simulação anterior não vale mais.
  await conversas.fill('12');
  await expect(page.getByText('Não pode ser maior que o prazo das conversas.')).toBeVisible();
  await page.getByLabel(/^Fotos, áudios/).fill('6');
  await expect(ligar).toBeDisabled();
  await page.getByRole('button', { name: 'Simular' }).click();
  await ligar.click();

  const dialogo = page.getByRole('alertdialog');

  await expect(dialogo).toContainText('não pode ser desfeito');
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialogo).toBeHidden();
  expect(chamadas.map(([nome]) => nome)).toEqual(['simular', 'simular']);

  await ligar.click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Ligar e remover' }).click();

  await expect
    .poll(() => chamadas.at(-1))
    .toEqual(['salvar', { ligado: true, mesesConversa: 12, mesesMidia: 6 }]);

  await expect(page.locator('[data-estado-expurgo]')).toHaveText('Ligada');
});

test('ligada: alongar salva direto, e desligar não pede simulação', async ({ page }) => {
  const chamadas = await mockApi(page, { ligado: true });

  await abrir(page);
  await expect(page.getByText('12 conversas, 340 mensagens, 5 arquivos, 9 contatos')).toBeVisible();
  await page.getByLabel(/^Conversas: remover/).fill('24');
  await page.getByRole('button', { name: 'Salvar prazos' }).click();

  await expect
    .poll(() => chamadas)
    .toEqual([['salvar', { ligado: true, mesesConversa: 24, mesesMidia: 18 }]]);

  await page.getByRole('button', { name: 'Desligar limpeza' }).click();
  await expect(page.locator('[data-estado-expurgo]')).toHaveText('Desligada');
});

test('MASTER vê, mas não muda', async ({ page }) => {
  await mockApi(page, { role: 'MASTER', ligado: true });
  await abrir(page);

  await expect(page.locator('[data-estado-expurgo]')).toHaveText('Ligada');
  await expect(page.getByLabel(/^Conversas: remover/)).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Simular' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Desligar limpeza' })).toHaveCount(0);
});

test('sem a flag da IA: o menu e a Limpeza de conversas continuam acessíveis', async ({ page }) => {
  await mockApi(page, { ligado: true, features: [] });
  // Endereço de uma seção do bot (ou nenhum) cai na única liberada.
  await page.goto('/atendimento/configuracoes/bot');

  await expect(page).toHaveURL(/configuracoes\/privacidade$/);
  await expect(page.locator('[data-estado-expurgo]')).toHaveText('Ligada');
  // Só uma página liberada: o módulo no menu leva direto a ela.
  await page.goto('/atendimento');
  await expect(page).toHaveURL(/configuracoes\/privacidade$/);
  await expect(page.getByRole('link', { name: 'Atendimento', exact: true })).toBeVisible();

  const secoes = page.getByRole('navigation', { name: 'Seções de configuração do atendimento' });

  await expect(secoes.getByRole('link')).toHaveCount(1);
  await expect(secoes.getByRole('link')).toContainText('WhatsApp e avisos');
  await page.getByRole('button', { name: 'Desligar limpeza' }).click();
  await expect(page.locator('[data-estado-expurgo]')).toHaveText('Desligada');
});
