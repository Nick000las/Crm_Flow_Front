import { expect, test } from '@playwright/test';

const USER = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['crm', 'atendimento', 'financeiro'],
  featuresAtivas: [],
  onboarding: { score: 25, oculto: false, obrigatoriosFeitos: false },
};
const LANCAMENTO = {
  id: 'l1',
  natureza: 'receber',
  descricao: 'Consulta',
  valorCentavos: 10000,
  abatidoCentavos: 0,
  saldoCentavos: 10000,
  vencimento: '2026-12-30',
  categoria: { id: 'k1', nome: 'Venda' },
  pessoa: null,
  contraparte: 'João',
  observacao: null,
  serie: null,
  status: 'aberto',
  atrasado: false,
  excluidoEm: null,
  criadoEm: '2026-12-01T12:00:00.000Z',
  baixas: [],
  comissoes: [],
};
const CATEGORIAS = [
  { id: 'k1', tipo: 'receita', nome: 'Venda', padrao: true, arquivada: false },
  {
    id: 'k2',
    tipo: 'receita',
    nome: 'Assinaturas e mensalidades recorrentes de clientes',
    padrao: true,
    arquivada: true,
  },
  { id: 'k3', tipo: 'despesa', nome: 'Aluguel', padrao: false, arquivada: false },
];
const ITEM = { obrigatorio: true, peso: 25, pesoEfetivo: 25, estado: 'pendente' };
const GUIA = {
  itens: [
    { ...ITEM, chave: 'whatsapp_conectado', modulo: 'atendimento' },
    { ...ITEM, chave: 'lead_respondido', modulo: 'crm', estado: 'feito' },
    { ...ITEM, chave: 'funil_configurado', modulo: 'crm', obrigatorio: false },
  ],
  score: 25,
  obrigatoriosPendentes: ['whatsapp_conectado'],
  podeDispensar: false,
  oculto: false,
  conclusao: null,
};

async function mockApi(page) {
  const consultas = [];
  const fixas = {
    '/auth/session': { accessToken: 'token', user: USER },
    '/me': { user: USER },
    '/auth/me': USER,
    '/notificacoes': { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 },
    '/onboarding': GUIA,
    '/financeiro/categorias': CATEGORIAS,
    '/financeiro/lancamentos': { itens: [LANCAMENTO], total: 1, page: 1, perPage: 25 },
  };

  await page.route('**/api/**', (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api/, '');

    if (url.searchParams.get('scope') === 'admin') {
      return route.fulfill({ json: { accessToken: null, user: null } });
    }

    if (path === '/financeiro/lancamentos') {
      consultas.push(url.searchParams);
    }

    return route.fulfill({ json: fixas[path] ?? [] });
  });

  return consultas;
}

/** Quanto a página rola para o lado. */
const sobra = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const width of [320, 360, 390, 768, 1024, 1280]) {
  test(`categorias: nome e ações cabem em ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await mockApi(page);
    await page.goto('/financeiro/categorias');

    const linhas = page.getByRole('listitem').filter({ hasText: 'Renomear' });

    await expect(linhas).toHaveCount(CATEGORIAS.length);

    for (const linha of await linhas.all()) {
      const caixa = await linha.boundingBox();
      // Nome inteiro, e nada dele nem dos selos por baixo dos botões.
      const { cortado, coberto } = await linha.evaluate((el) => {
        const acoes = el.lastElementChild.getBoundingClientRect();
        const partes = [...el.firstElementChild.children];

        return {
          cortado: partes[0].scrollWidth > partes[0].clientWidth + 1 && partes[0].clientWidth > 0,
          coberto: partes
            .map((parte) => parte.getBoundingClientRect())
            .some((p) => p.right > acoes.left + 1 && p.bottom > acoes.top + 1),
        };
      });

      expect({ cortado, coberto }).toEqual({ cortado: false, coberto: false });

      for (const alvo of [
        linha.getByRole('button', { name: 'Renomear' }),
        linha.getByRole('button', { name: /arquivar/i }),
      ]) {
        const { x, width: largura } = await alvo.boundingBox();

        expect(x).toBeGreaterThanOrEqual(caixa.x);
        expect(x + largura).toBeLessThanOrEqual(caixa.x + caixa.width);
        // A lista inteira já cresceu além da tela, com a página cortando em vez de rolar.
        expect(x + largura).toBeLessThanOrEqual(width);
      }

      expect(await linha.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    }

    expect(await sobra(page)).toBeLessThanOrEqual(0);
  });

  test(`guia: pontos e ação não cobrem o texto em ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await mockApi(page);
    await page.goto('/guia');

    const itens = page.getByRole('listitem').filter({ hasText: /vale 25 pontos/ });

    await expect(itens).toHaveCount(GUIA.itens.length);

    for (const item of await itens.all()) {
      const { texto, lateral, sobreposto } = await item.evaluate((el) => {
        const [bloco, direita] = [...el.children].slice(1).map((no) => no.getBoundingClientRect());
        const conteudo = [...el.children[1].querySelectorAll('*')].map((no) =>
          no.getBoundingClientRect(),
        );
        // O texto pode vazar do próprio bloco: compara cada pedaço, não só a caixa.
        const cobre = conteudo.some(
          (c) =>
            c.width > 1 &&
            c.right > direita.left + 1 &&
            c.left < direita.right - 1 &&
            c.bottom > direita.top + 1 &&
            c.top < direita.bottom - 1,
        );

        return { texto: bloco.width, lateral: el.clientWidth, sobreposto: cobre };
      });

      expect(sobreposto).toBe(false);
      expect(texto).toBeGreaterThan(lateral * 0.5);
    }

    expect(await sobra(page)).toBeLessThanOrEqual(0);
  });
}

for (const [width, height] of [
  [320, 640],
  [390, 844],
  [844, 390],
]) {
  test(`lançamentos: em ${width}x${height} os filtros abrem e a primeira conta aparece`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });

    const consultas = await mockApi(page);

    await page.goto('/financeiro/lancamentos');

    const conta = page.getByText('Consulta', { exact: true }).first();
    const abrir = page.getByRole('button', { name: /^Filtros/ });
    const situacao = page.getByRole('combobox', { name: 'Situação' });

    await expect(conta).toBeVisible();
    expect((await conta.boundingBox()).y).toBeLessThan(height);
    await expect(page.getByLabel('Buscar', { exact: true })).toBeVisible();
    await expect(situacao).toBeHidden();
    await expect(abrir).toHaveAttribute('aria-expanded', 'false');

    await abrir.click();
    await expect(abrir).toHaveAttribute('aria-expanded', 'true');
    await situacao.click();
    await page.getByRole('option', { name: 'Em aberto' }).click();
    await expect.poll(() => consultas.at(-1).get('status')).toBe('aberto');

    // Recolhido, o filtro continua valendo e o botão diz quantos são.
    await abrir.click();
    await expect(situacao).toBeHidden();
    await expect(abrir).toHaveAccessibleName('Filtros 1 em uso');

    await page.getByRole('button', { name: 'Limpar filtros' }).click();
    await expect(abrir).toHaveAccessibleName('Filtros');
    await expect(page.getByRole('button', { name: 'Limpar filtros' })).toHaveCount(0);
    expect(await sobra(page)).toBeLessThanOrEqual(0);
  });
}

test('lançamentos: na tela larga os cinco filtros ficam à vista, sem o botão', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await mockApi(page);
  await page.goto('/financeiro/lancamentos');
  await expect(page.getByRole('combobox', { name: 'Situação' })).toBeVisible();
  await expect(page.getByLabel('Vencimento até')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Filtros/ })).toBeHidden();
});
