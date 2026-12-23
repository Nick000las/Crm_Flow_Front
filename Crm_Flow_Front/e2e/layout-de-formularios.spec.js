/**
 * @file E2E do layout dos formulários com erro, na "Nova regra" da Pontuação: campos lado a lado
 * ficam na mesma linha com e sem mensagem, e um erro longo do servidor aparece sem alargar o modal.
 */
import { expect, test } from '@playwright/test';

import { dadosDaTela, usuarioDasTelas } from './helpers/api-das-telas';

const ERRO_LONGO = `Não foi possível salvar agora. ${'codigo_sem_espaco_'.repeat(8)}`;

const SCORE = {
  ativo: true,
  regras: [],
  faixas: [
    { chave: 'frio', rotulo: 'Frio', minimo: null, maximo: 20, cor: '#3b82f6' },
    { chave: 'quente', rotulo: 'Quente', minimo: 21, maximo: null, cor: '#3b82f6' },
  ],
};

const usuario = {
  ...usuarioDasTelas,
  featuresAtivas: [...usuarioDasTelas.featuresAtivas, 'crm.score'],
};

async function abrirNovaRegra(page) {
  await page.route(
    (url) => url.pathname.startsWith('/api/') || url.pathname.startsWith('/socket.io'),
    (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname.replace(/^\/api/, '');

      if (path.startsWith('/socket.io')) {
        return route.abort();
      }

      if (path === '/crm/configuracoes/score' && request.method() === 'PUT') {
        return route.fulfill({
          status: 400,
          json: {
            statusCode: 400,
            data: null,
            error: { code: 'VALIDATION_ERROR', message: ERRO_LONGO },
          },
        });
      }

      const fixos = {
        '/auth/session': { accessToken: 'token', user: usuario },
        '/me': usuario,
        '/crm/configuracoes/score': SCORE,
        '/crm/configuracoes/campos': [],
        '/crm/leads/fields': [],
      };

      return route.fulfill({
        json: { statusCode: 200, data: fixos[path] ?? dadosDaTela(path, url.searchParams, null) },
      });
    },
  );

  await page.goto('/crm/configuracoes/pontuacao');
  await page.getByRole('button', { name: 'Nova regra' }).first().click();

  const dialogo = page.getByRole('dialog');

  await expect(dialogo).toBeVisible();

  return dialogo;
}

const topo = async (campo) => (await campo.boundingBox()).y;

for (const width of [1440, 390]) {
  test(`Nova regra não quebra com mensagens de erro em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    const dialogo = await abrirNovaRegra(page);
    const nome = dialogo.getByLabel(/Nome da regra/);
    const pontos = dialogo.getByLabel(/Pontos/);
    const salvar = dialogo.getByRole('button', { name: 'Salvar regra' });

    async function conferirLinha() {
      if (width >= 640) {
        expect(Math.abs((await topo(nome)) - (await topo(pontos)))).toBeLessThanOrEqual(1);
      }
    }

    await conferirLinha();

    // Só o nome com erro: a mensagem não pode empurrar o campo vizinho.
    await pontos.fill('10');
    await salvar.click();
    await expect(nome).toHaveAttribute('aria-invalid', 'true');
    await conferirLinha();

    await nome.fill('Veio do site');
    await salvar.click();
    await expect(dialogo.getByText(ERRO_LONGO.trim())).toBeVisible();

    const medidas = await dialogo.evaluate((el) => ({
      sobra: el.scrollWidth - el.clientWidth,
      direita: el.getBoundingClientRect().right,
    }));

    expect(medidas.sobra).toBeLessThanOrEqual(1);
    expect(medidas.direita).toBeLessThanOrEqual(width);

    const botao = await salvar.boundingBox();

    expect(botao.x + botao.width).toBeLessThanOrEqual(medidas.direita);
  });
}
