/**
 * @file E2E da receita influenciada e do funil da conversa (S3-F01, S3-F02) na página Números, com
 * a API mockada. Celular sem rolagem horizontal.
 */
import { expect, test } from '@playwright/test';

const USUARIO = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.inbox'],
};

const tempo = { amostra: 0, medianaSegundos: null, mediaSegundos: null };

const METRICAS = {
  periodo: { de: '2026-12-01', ate: '2026-12-22', fuso: 'America/Sao_Paulo', canalId: null },
  resumo: {
    conversas: 8,
    mensagensRecebidas: 20,
    resolvidas: 0,
    resolvidasPeloBot: 0,
    taxaDeResolucaoPeloBot: 0,
    comTransbordo: 0,
    taxaDeTransbordo: 0,
    leadsGerados: 0,
    oportunidadesGeradas: 0,
    oportunidadesGanhas: 0,
  },
  receitaInfluenciada: { valor: 1234.5, negocios: 3, semValor: 1, janelaDias: 30 },
  funil: [
    { etapa: 'iniciada', conversas: 8, taxa: 1 },
    { etapa: 'qualificada', conversas: 5, taxa: 0.625 },
    { etapa: 'agendada_ou_orcada', conversas: 3, taxa: 0.375 },
    { etapa: 'ganha', conversas: 1, taxa: 0.125 },
  ],
  tempos: { primeiraResposta: tempo, primeiraRespostaHumana: tempo, resolucao: tempo },
  motivosDoTransbordo: [],
  porDia: [],
  porHora: [],
  porCanal: [],
};

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api/, '');
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user: USUARIO };
    } else if (path === '/me') {
      data = USUARIO;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/conversas') {
      data = { itens: [], proximoCursor: null };
    } else if (path === '/atendimento/metricas') {
      data = METRICAS;
    }

    await route.fulfill({ status: 200, json: { statusCode: 200, data } });
  });
});

test('mostra a receita influenciada com a regra e o funil com as quatro etapas', async ({
  page,
}) => {
  await page.goto('/atendimento/metricas');

  const receita = page.getByRole('region', { name: 'Receita influenciada pelo bot' });

  await expect(receita).toContainText('R$ 1.234,50');
  await expect(receita).toContainText('3 negócios ganhos · 1 deles sem valor informado');
  await expect(receita).toContainText('30 dias anteriores');

  const funil = page.getByRole('region', { name: 'Funil da conversa' });

  await expect(funil.getByRole('listitem')).toHaveCount(4);
  await expect(funil.getByRole('listitem').nth(1)).toContainText('5 62,5% das iniciadas');
  await expect(funil).toContainText('cobre só o que o bot fez');
});

test('no celular a página não rola na horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto('/atendimento/metricas');
  await expect(page.getByRole('region', { name: 'Funil da conversa' })).toBeVisible();

  const sobra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );

  expect(sobra).toBeLessThanOrEqual(0);
});
