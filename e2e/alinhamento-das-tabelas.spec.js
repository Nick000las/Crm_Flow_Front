/**
 * @file Trava o alinhamento das tabelas: as colunas do esqueleto ficam na mesma posição e largura na
 * tela pronta, na vazia e ao trocar de página, com a barra de rolagem de verdade.
 */
import { expect, test } from '@playwright/test';

import { CAMPOS } from './helpers/api-das-telas.js';
import { medirColunas, simularTabelas, TELAS_COM_TABELA } from './helpers/tabelas.js';

const LIVRES = /^\/(auth|me|notificacoes)/;
const ESPERA_DA_TELA = 10_000;
const COMPUTADOR = { width: 1440, height: 800 };
const CELULAR = { width: 390, height: 844 };

// O Playwright esconde a barra de rolagem; aqui ela é parte do que se mede.
test.use({
  launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] },
  contextOptions: { reducedMotion: 'reduce' },
  serviceWorkers: 'block',
  viewport: COMPUTADOR,
});

const tela = (nome) => TELAS_COM_TABELA.find((item) => item.nome === nome);

/** Espera a tabela no estado pedido e parada (sem a entrada da tela no meio), e mede. */
async function medir(page, { carregando }) {
  let anterior = null;

  await page.evaluate(() => document.fonts.ready);

  await expect
    .poll(
      async () => {
        const agora = await medirColunas(page);
        const parada = JSON.stringify(agora) === JSON.stringify(anterior);

        anterior = agora;

        return parada && agora?.carregando === carregando;
      },
      { intervals: [150], timeout: ESPERA_DA_TELA },
    )
    .toBe(true);

  return anterior;
}

/** Mesmas colunas, no mesmo lugar (1px de arredondamento). */
function esperarAlinhadas(antes, depois) {
  expect(antes.colunas.length).toBeGreaterThan(0);
  expect(depois.colunas).toHaveLength(antes.colunas.length);

  depois.colunas.forEach(({ x, largura }, indice) => {
    expect(Math.abs(x - antes.colunas[indice].x), `posição da coluna ${indice}`).toBeLessThan(1.1);

    expect(
      Math.abs(largura - antes.colunas[indice].largura),
      `largura da coluna ${indice}`,
    ).toBeLessThan(1.1);
  });
}

const semRolagemLateral = (page) =>
  page.evaluate(() => {
    const conteudo = document.querySelector('#conteudo-principal');

    return (
      conteudo.scrollWidth <= conteudo.clientWidth &&
      document.documentElement.scrollWidth <= window.innerWidth
    );
  });

for (const { nome, url, dados, master, semFeature } of TELAS_COM_TABELA) {
  test(`${nome}: o esqueleto já tem as colunas da tabela pronta`, async ({ page }) => {
    // Na previsão, só a lista espera: ela abre dentro da tela já carregada.
    const segurar = nome.includes('previsão')
      ? (path) => path === dados
      : (path) => !LIVRES.test(path);
    const api = await simularTabelas(page, { master, semFeature, segurar });

    await page.goto(url);

    const esqueleto = await medir(page, { carregando: true });

    api.liberar();

    const pronta = await medir(page, { carregando: false });

    esperarAlinhadas(esqueleto, pronta);
    expect(Math.abs(pronta.alturas[0] - esqueleto.alturas[0])).toBeLessThanOrEqual(1);

    // No perfil, a quantidade de regras acima da tabela só se sabe depois.
    if (nome !== 'faixas do perfil') {
      expect(Math.abs(pronta.topo - esqueleto.topo)).toBeLessThanOrEqual(1);
    }
  });
}

const VAZIAS = [
  { nome: 'leads', vazio: { itens: [], total: 0, pagina: 1, tamanho: 25 } },
  { nome: 'negócios em lista', vazio: { itens: [], total: 0, pagina: 1, tamanho: 25 } },
  { nome: 'formulários', vazio: [] },
  { nome: 'catálogo', vazio: { itens: [], truncado: false } },
  { nome: 'canais', vazio: [] },
];

for (const { nome, vazio } of VAZIAS) {
  test(`${nome}: sem itens, os títulos continuam onde estavam`, async ({ page }) => {
    const { url, dados, semFeature } = tela(nome);
    const api = await simularTabelas(page, {
      semFeature,
      respostas: { [dados]: vazio },
      segurar: (path) => !LIVRES.test(path),
    });

    await page.goto(url);

    const esqueleto = await medir(page, { carregando: true });

    api.liberar();
    esperarAlinhadas(esqueleto, await medir(page, { carregando: false }));
  });
}

test('leads: os campos chegam antes dos leads sem mover as colunas', async ({ page }) => {
  const api = await simularTabelas(page, { segurar: (path) => path === '/crm/leads/search' });

  await page.goto('/crm');

  const comCampos = await medir(page, { carregando: true });

  api.liberar();
  esperarAlinhadas(comCampos, await medir(page, { carregando: false }));
});

test('leads: com campos da empresa, a segunda visita já nasce com as colunas certas', async ({
  page,
}) => {
  const api = await simularTabelas(page, {
    respostas: {
      '/crm/leads/fields': [
        ...CAMPOS,
        { ...CAMPOS[0], id: 'x1', chave: 'plano_atual', label: 'Plano contratado hoje' },
        { ...CAMPOS[0], id: 'x2', chave: 'renovacao', label: 'Renovação', tipo: 'data' },
      ],
    },
    segurar: (path) => !LIVRES.test(path),
  });

  await page.goto('/crm');
  api.liberar();

  const primeira = await medir(page, { carregando: false });

  api.segurarDeNovo();
  await page.reload();

  const esqueleto = await medir(page, { carregando: true });

  esperarAlinhadas(primeira, esqueleto);
  api.liberar();
  esperarAlinhadas(esqueleto, await medir(page, { carregando: false }));
});

for (const nome of ['leads', 'negócios em lista']) {
  test(`${nome}: trocar de página e buscar não movem as colunas`, async ({ page }) => {
    await simularTabelas(page);
    await page.goto(tela(nome).url);

    const primeira = await medir(page, { carregando: false });

    await page.getByRole('button', { name: /próxima/i }).click();
    await expect(page).toHaveURL(/pagina=2/);
    esperarAlinhadas(primeira, await medir(page, { carregando: false }));

    await page.getByPlaceholder(/^Buscar por/).fill('Ana');
    await expect(page).toHaveURL(/q=Ana/);
    esperarAlinhadas(primeira, await medir(page, { carregando: false }));
  });
}

test('canais: qualidade, fila e bot chegam depois sem mover as colunas', async ({ page }) => {
  const api = await simularTabelas(page, {
    segurar: (path) =>
      ['/atendimento/canais/qualidade', '/atendimento/filas', '/atendimento/configuracao/bot'].some(
        (atrasada) => path.startsWith(atrasada),
      ),
  });

  await page.goto('/atendimento/canais');

  const semElas = await medir(page, { carregando: false });

  await expect(page.getByRole('combobox', { name: /fila/i })).toHaveCount(0);
  api.liberar();
  await expect(page.getByRole('combobox', { name: /fila/i }).first()).toBeVisible();
  esperarAlinhadas(semElas, await medir(page, { carregando: false }));
});

test.describe('no celular', () => {
  test.use({ viewport: CELULAR });

  for (const { nome, url, dados, master, semFeature } of TELAS_COM_TABELA) {
    test(`${nome}: cabe na tela, carregando e pronta`, async ({ page }) => {
      const segurar = nome.includes('previsão')
        ? (path) => path === dados
        : (path) => !LIVRES.test(path);
      const api = await simularTabelas(page, { master, semFeature, segurar });

      await page.goto(url);

      const esqueleto = await medir(page, { carregando: true });

      expect(await semRolagemLateral(page)).toBe(true);
      api.liberar();
      await expect(page.locator('#conteudo-principal [aria-busy="true"]')).toHaveCount(0);
      expect(await semRolagemLateral(page)).toBe(true);

      // Leads e negócios viram cartões fora de `<table>`.
      if (!['leads', 'negócios em lista', 'faixas do perfil'].includes(nome)) {
        const pronta = await medir(page, { carregando: false });

        expect(Math.abs(pronta.topo - esqueleto.topo)).toBeLessThanOrEqual(1);
        expect(Math.abs(Math.min(...pronta.alturas) - esqueleto.alturas[0])).toBeLessThanOrEqual(1);
      }
    });
  }
});
