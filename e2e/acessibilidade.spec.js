/**
 * @file Acessibilidade das telas principais com o axe (WCAG 2 A e AA): nenhuma violação grave ou
 * crítica no tema claro, no escuro e no celular.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { simularApiDasTelas } from './helpers/api-das-telas.js';

const IMPACTOS = ['serious', 'critical'];

/** `pronta`: o que só aparece com os dados na tela. */
const TELAS = [
  { nome: 'Início', url: '/dashboard', pronta: 'Projeto Operação' },
  { nome: 'Quadros', url: '/kanban', pronta: 'Projeto Operação' },
  { nome: 'Quadro', url: '/kanban?quadro=b1', pronta: 'Tarefa 1.1' },
  { nome: 'Leads', url: '/crm', pronta: 'Pessoa 1 da Silva' },
  { nome: 'Ficha do lead', url: '/crm/leads/l1', pronta: 'pessoa1@example.test' },
  { nome: 'Negócios', url: '/crm/negocios', pronta: 'Pessoa 1 da Silva' },
  { nome: 'Painel do negócio', url: '/crm/negocios/oportunidades/o1', pronta: 'Contrato anual' },
  { nome: 'Previsão de vendas', url: '/crm/forecast', pronta: 'Se tudo fechar' },
  { nome: 'Configurações do CRM', url: '/crm/configuracoes', pronta: 'Configurações do CRM' },
  { nome: 'Conversas', url: '/atendimento/inbox', pronta: 'Cliente 1' },
  { nome: 'Resultados', url: '/atendimento/metricas', pronta: 'R$ 1.234,50' },
  { nome: 'Configurações do atendimento', url: '/atendimento/configuracoes', pronta: 'Bot' },
  { nome: 'Agenda', url: '/agenda', pronta: 'Dra. Bia' },
  { nome: 'Minha conta', url: '/configuracoes', pronta: 'dora@example.test' },
];

const MODOS = [
  { modo: 'claro', use: { colorScheme: 'light', viewport: { width: 1366, height: 900 } } },
  { modo: 'escuro', use: { colorScheme: 'dark', viewport: { width: 1366, height: 900 } } },
  {
    modo: 'celular',
    use: {
      colorScheme: 'light',
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    },
  },
];

async function semViolacoesGraves(page) {
  // No meio de uma entrada em fade, o contraste medido é falso.
  await expect
    .poll(() =>
      page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length),
    )
    .toBe(0);

  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  expect(
    violations
      .filter(({ impact }) => IMPACTOS.includes(impact))
      .map(({ id, nodes }) => ({
        id,
        nos: nodes.map(({ target, failureSummary }) => `${target.join(' ')} — ${failureSummary}`),
      })),
  ).toEqual([]);
}

for (const { modo, use } of MODOS) {
  test.describe(modo, () => {
    test.use({ ...use, contextOptions: { reducedMotion: 'reduce' } });

    test('Login', async ({ page }) => {
      await page.route('**/api/**', (route) =>
        route.fulfill({ json: { accessToken: null, user: null } }),
      );

      await page.goto('/login');
      await expect(page.getByRole('textbox', { name: 'E-mail', exact: true })).toBeVisible();
      await semViolacoesGraves(page);
    });

    for (const { nome, url, pronta } of TELAS) {
      test(nome, async ({ page }) => {
        const erros = [];

        page.on('pageerror', (erro) => erros.push(erro.message));
        await page.routeWebSocket(/\/socket\.io\//, () => {});
        await simularApiDasTelas(page);
        await page.goto(url);

        await expect(page.getByText(pronta).filter({ visible: true }).first()).toBeVisible();

        await expect(page.locator('[data-esqueleto]')).toHaveCount(0);
        await semViolacoesGraves(page);
        expect(erros).toEqual([]);
      });
    }
  });
}
