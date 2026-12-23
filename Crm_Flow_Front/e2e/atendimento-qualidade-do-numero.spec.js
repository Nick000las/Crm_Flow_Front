/**
 * @file E2E da qualidade do número na tela de canais (S3-D04) com a API simulada: ver qualidade,
 * limite e último aviso, verificar agora, retomar os envios com confirmação e a falha da leitura.
 */
import { expect, test } from '@playwright/test';

import { resposta } from './helpers/funil.js';

const user = {
  id: 'u1',
  nome: 'Dora Dona',
  email: 'dora@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.canal_whatsapp'],
};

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

const pausada = {
  canalId: 'c1',
  qualidade: 'RED',
  limite: 'TIER_2K',
  ultimoEvento: 'DOWNGRADE',
  errosAltos: false,
  nivel: 'total',
  pausa: 'total',
  liberadoAte: null,
};

async function abrirCanais(page, { falha = false } = {}) {
  const chamadas = [];
  let estado = pausada;

  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api/, '');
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
    } else if (path === '/atendimento/canais/qualidade') {
      if (falha) {
        await route.fulfill({
          status: 500,
          json: { statusCode: 500, message: 'Falha ao consultar a Meta.' },
        });

        return;
      }

      data = [estado];
    } else if (path === '/atendimento/canais/c1/qualidade/verificar') {
      chamadas.push('verificar');
      data = estado;
    } else if (path === '/atendimento/canais/c1/qualidade/retomar') {
      chamadas.push('retomar');
      estado = { ...pausada, pausa: 'nenhuma', liberadoAte: 'total' };
      data = estado;
    }

    await route.fulfill(resposta(data));
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/atendimento/canais');

  return chamadas;
}

test('mostra qualidade, limite e último aviso, verifica e retoma com confirmação', async ({
  page,
}) => {
  const chamadas = await abrirCanais(page);
  const celula = page.locator('[data-qualidade-do-canal="c1"]');

  await expect(celula.getByText('Baixa', { exact: true })).toBeVisible();
  await expect(celula.getByText('Envios automáticos pausados')).toBeVisible();
  await expect(celula.getByText('Limite na Meta: 2.000 conversas por dia')).toBeVisible();
  await expect(celula.getByText('Último aviso da Meta: limite reduzido')).toBeVisible();

  await celula.getByRole('button', { name: 'Verificar qualidade agora: Loja' }).click();
  await expect(page.getByText('Qualidade verificada na Meta.')).toBeVisible();

  await celula.getByRole('button', { name: 'Retomar envios automáticos' }).click();
  expect(chamadas).toEqual(['verificar']);

  await page.getByRole('button', { name: 'Retomar envios', exact: true }).click();
  await expect(celula.getByText('Retomado por você')).toBeVisible();
  expect(chamadas).toEqual(['verificar', 'retomar']);
});

test('quando a leitura da qualidade falha, a tela avisa e mantém os canais', async ({ page }) => {
  await abrirCanais(page, { falha: true });

  await expect(page.getByText('Não foi possível ler a qualidade dos números.')).toBeVisible({
    timeout: 15000,
  });

  await expect(page.getByRole('button', { name: 'Ações do número Loja' })).toBeVisible();
});
