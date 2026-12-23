/**
 * @file E2E do fluxo CRM × quadro (S2-006, fecha o M0): da ficha ao card no quadro do funil certo,
 * do painel ao quadro quando o quadro atrás não é o do negócio, a segunda venda para a mesma pessoa
 * sem duplicá-la e as ações comuns no celular. Mede os cliques de cada jornada contra a meta de
 * `docs/ux/fluxo-crm-quadro.md`. Back falso com estado, sem servidor real.
 */
import { expect, test } from '@playwright/test';

import { etapa, resposta, semAutomacao, usuario } from './helpers/funil';

const VERSAO = '2026-12-10T12:00:00.000Z';

const funil = (id, nome, tipo, padrao, status) => ({
  id,
  nome,
  tipo,
  position: padrao ? 0 : 1,
  padrao,
  ativo: true,
  visivelOperador: true,
  oportunidades: 1,
  automacao: semAutomacao,
  status,
});

const funis = [
  funil('p1', 'Vendas', 'sales', true, [
    etapa('a1', 'novo', 'Novo', 'aberto'),
    etapa('a2', 'proposta', 'Proposta', 'aberto'),
    etapa('a3', 'ganho', 'Ganho', 'ganho'),
    etapa('a4', 'perdido', 'Perdido', 'perdido'),
  ]),
  funil('p2', 'Pós-venda', 'service', false, [
    etapa('b1', 'aguardando', 'Aguardando início', 'aberto'),
    etapa('b2', 'concluido', 'Concluído', 'ganho'),
    etapa('b3', 'cancelado', 'Cancelado', 'perdido'),
  ]),
];

const campo = (chave, label, tipo, ordem) => ({
  chave,
  label,
  tipo,
  camada: 1,
  obrigatorio: false,
  ordem,
  coluna: chave,
  acesso: 'edit',
});

const campos = [
  campo('nome', 'Nome', 'texto', 1),
  campo('telefone', 'Telefone', 'telefone', 2),
  campo('email', 'E-mail', 'email', 3),
  campo('status', 'Status', 'selecao', 4),
  campo('valor', 'Valor', 'monetario', 5),
  campo('probabilidadeFechamento', 'Probabilidade', 'numero', 6),
];

const lead = {
  id: 'lead-o1',
  nome: 'Ana Souza',
  email: 'ana@exemplo.test',
  telefone: '11999990000',
  usuario_responsavel_id: 'u1',
  ultima_interacao_em: '2026-12-09T12:00:00.000Z',
  updated_at: VERSAO,
  created_at: '2026-12-01T12:00:00.000Z',
  ciclo_de_vida: 'oportunidade',
  oportunidades_abertas: 2,
};

const oportunidade = (id, pipelineId, status, categoria, titulo, extra = {}) => ({
  id,
  leadId: 'lead-o1',
  pipelineId,
  origemId: null,
  titulo,
  status,
  categoria,
  valor: 1500,
  probabilidadeFechamento: null,
  probabilidadeEfetiva: 40,
  responsavelId: 'u1',
  arquivadaEm: null,
  origemReabertaEm: null,
  criadaEm: '2026-12-01T12:00:00.000Z',
  atualizadaEm: VERSAO,
  ...extra,
});

/** Ana tem três negócios: um aberto em Vendas, um em Pós-venda e uma venda ganha. */
const oportunidadesIniciais = () => [
  oportunidade('o1', 'p1', 'proposta', 'aberto', 'Contrato anual'),
  oportunidade('o2', 'p2', 'aguardando', 'aberto', 'Implantação'),
  oportunidade('o3', 'p1', 'ganho', 'ganho', 'Venda de 2025', { ganhaEm: '2025-06-01' }),
];

const card = (o) => ({
  entidadeId: o.id,
  leadId: o.leadId,
  titulo: 'Ana Souza',
  tituloOportunidade: o.titulo,
  atualizadoEm: o.atualizadaEm,
  rotaFicha: `/crm/oportunidades/${o.id}`,
  podeMover: true,
  subtitulo: [],
  destaques: [],
  selos: [],
});

/**
 * @param {import('@playwright/test').Page} page
 */
async function mockApi(page) {
  const user = usuario('DONO');
  const estado = {
    oportunidades: oportunidadesIniciais(),
    criadas: [],
    leadsCriados: 0,
    movidos: [],
  };
  const etapaDe = (pipelineId, key) =>
    funis.find((item) => item.id === pipelineId)?.status.find((item) => item.key === key);

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname.replace(/^\/api/, '');
    const corpo = req.postDataJSON?.() ?? null;

    if (path === '/auth/session') {
      return route.fulfill(resposta({ accessToken: 'test-access-token', user }));
    }

    if (path === '/auth/preferencias') {
      return route.fulfill(resposta({ menu: { recolhido: false, gruposAbertos: [] } }));
    }

    if (path === '/me') {
      return route.fulfill(resposta(user));
    }

    if (path === '/crm/usuarios') {
      return route.fulfill(resposta([{ id: 'u1', nome: 'Dora Dona' }]));
    }

    if (path === '/crm/leads/fields') {
      return route.fulfill(resposta(campos));
    }

    if (path === '/crm/configuracoes/pipelines') {
      return route.fulfill(resposta(funis));
    }

    if (path === '/crm/leads' && req.method() === 'POST') {
      estado.leadsCriados += 1;

      return route.fulfill(resposta(lead));
    }

    if (path === '/crm/leads/lead-o1/oportunidades' && req.method() === 'POST') {
      const nova = oportunidade(
        `o${estado.oportunidades.length + 1}`,
        corpo.pipelineId,
        corpo.status || 'novo',
        'aberto',
        corpo.titulo ?? null,
      );

      estado.criadas.push(corpo);
      estado.oportunidades.push(nova);

      return route.fulfill(resposta(nova));
    }

    if (path === '/crm/leads/lead-o1/oportunidades') {
      return route.fulfill(resposta(estado.oportunidades));
    }

    if (path === '/crm/leads/lead-o1') {
      return route.fulfill(resposta(lead));
    }

    if (path === '/crm/oportunidades') {
      const itens = estado.oportunidades
        .filter((o) => o.pipelineId === 'p1' && o.categoria === 'aberto')
        .map((o) => ({
          ...o,
          pessoaNome: 'Ana Souza',
          funilNome: 'Vendas',
          etapaNome: etapaDe(o.pipelineId, o.status)?.label ?? null,
          excluidaEm: null,
        }));

      return route.fulfill(resposta({ itens, total: itens.length, pagina: 1, tamanho: 25 }));
    }

    const painel = path.match(/^\/crm\/oportunidades\/([^/]+)$/);

    if (painel) {
      const o = estado.oportunidades.find((item) => item.id === painel[1]);
      const pipeline = funis.find((item) => item.id === o.pipelineId);

      return route.fulfill(
        resposta({
          oportunidade: {
            ...o,
            pessoaNome: 'Ana Souza',
            funilNome: pipeline.nome,
            etapaNome: etapaDe(o.pipelineId, o.status)?.label ?? null,
          },
          pessoa: lead,
          proximaTarefa: null,
          historico: { vinculado: true, itens: [] },
        }),
      );
    }

    const quadro = path.match(/^\/kanban\/quadros\/crm_oportunidades\/([^/]+)\/(.+)$/);

    if (quadro) {
      const [, pipelineId, resto] = quadro;
      const pipeline = funis.find((item) => item.id === pipelineId);
      const categorias = corpo?.filtros?.categoriaDaEtapa;
      const naColuna = (ref) =>
        estado.oportunidades.filter(
          (o) =>
            o.pipelineId === pipelineId &&
            o.status === ref &&
            (!categorias || categorias.includes(o.categoria)),
        );

      if (resto === 'colunas') {
        return route.fulfill(
          resposta(
            pipeline.status.map(({ key, label, category }) => ({
              ref: key,
              nome: label,
              categoria: category,
              ativa: true,
            })),
          ),
        );
      }

      if (resto === 'cards/busca') {
        return route.fulfill(
          resposta({ proximoCursor: null, itens: naColuna(corpo.colunaRef).map(card) }),
        );
      }

      if (resto === 'resumo') {
        return route.fulfill(resposta({ total: naColuna(corpo.colunaRef).length, soma: null }));
      }

      const mover = resto.match(/^cards\/([^/]+)\/mover$/);

      if (mover) {
        const o = estado.oportunidades.find((item) => item.id === mover[1]);

        estado.movidos.push({ id: mover[1], para: corpo.colunaDestino });
        o.status = corpo.colunaDestino;
        o.categoria = etapaDe(pipelineId, corpo.colunaDestino)?.category ?? 'aberto';

        return route.fulfill(
          resposta({
            entidadeId: o.id,
            colunaRef: o.status,
            conflito: false,
            avisos: [],
            atualizadoEm: '2026-12-10T12:05:00.000Z',
            saiuDoFiltro: false,
          }),
        );
      }
    }

    if (path.startsWith('/notificacoes')) {
      return route.fulfill(resposta({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 }));
    }

    return route.fulfill(resposta([]));
  });

  return estado;
}

const coluna = (page, nome) => page.getByRole('region', { name: nome, exact: true });
const cardNaColuna = (page, nome) =>
  coluna(page, nome).getByRole('button', { name: 'Ana Souza', exact: true });

/** Conta cada clique (ou toque) da jornada. */
function contador() {
  const medida = { cliques: 0 };

  medida.clicar = async (alvo) => {
    medida.cliques += 1;
    await alvo.click();
  };

  return medida;
}

test.describe('da ficha ao card e do card à ficha', () => {
  test('na aba Negócios, "Ver no quadro" leva ao card no funil dele, com foco e destaque', async ({
    page,
  }) => {
    await mockApi(page);
    // A ficha aberta por cima do quadro de Vendas; o negócio a achar está no Pós-venda.
    await page.goto('/crm/negocios/leads/lead-o1?pipeline=p1');

    const ficha = page.getByRole('dialog');
    const medida = contador();

    await medida.clicar(ficha.getByRole('tab', { name: 'Negócios' }));
    await medida.clicar(ficha.getByRole('link', { name: 'Ver Implantação no quadro' }));

    await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=p2$/);
    await expect(ficha).toBeHidden();

    const alvo = cardNaColuna(page, 'Aguardando início');

    await expect(alvo).toBeFocused();
    await expect(page.locator('li[aria-current="true"]')).toHaveCount(1);
    await expect(page.locator('li[aria-current="true"]')).toContainText('Implantação');

    // Do card de volta à ficha: 1 clique abre o painel, mais 1 a ficha completa.
    await medida.clicar(alvo);
    await expect(page.getByRole('dialog', { name: 'Implantação' })).toBeVisible();

    // Meta: o link da ficha ao card é 1 clique (+1 para trocar de aba quando a ficha abre em Dados).
    expect(medida.cliques).toBeLessThanOrEqual(3);
  });

  test('venda ganha leva à visão "Ganhos / Perdidos", onde ela é coluna', async ({ page }) => {
    await mockApi(page);
    await page.goto('/crm/negocios/leads/lead-o1?pipeline=p1');

    const ficha = page.getByRole('dialog');

    await ficha.getByRole('tab', { name: 'Negócios' }).click();
    await ficha.getByRole('link', { name: 'Ver Venda de 2025 no quadro' }).click();

    await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=p1&fechados=1$/);
    await expect(cardNaColuna(page, 'Ganho')).toBeFocused();
  });
});

test.describe('do painel ao quadro', () => {
  test('aberto por link num quadro que não é o dele, "Ver no quadro" leva ao card em 1 clique', async ({
    page,
  }) => {
    await mockApi(page);
    await page.goto('/crm/negocios/oportunidades/o2?pipeline=p1');

    const painel = page.getByRole('dialog', { name: 'Implantação' });
    const medida = contador();

    await expect(painel).toBeVisible();
    await medida.clicar(painel.getByRole('button', { name: 'Ver no quadro' }));

    await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=p2$/);
    await expect(painel).toBeHidden();
    await expect(cardNaColuna(page, 'Aguardando início')).toBeFocused();
    expect(medida.cliques).toBe(1);
  });

  test('aberto pela lista, "Ver no quadro" troca para o Quadro do funil', async ({ page }) => {
    await mockApi(page);
    await page.goto('/crm/negocios/oportunidades/o1?visao=lista&pipeline=p1');

    await page
      .getByRole('dialog', { name: 'Contrato anual' })
      .getByRole('button', { name: 'Ver no quadro' })
      .click();

    await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=p1$/);
    await expect(cardNaColuna(page, 'Proposta')).toBeFocused();
  });

  test('aberto pelo próprio card, o painel não repete "Ver no quadro": fechar já volta a ele', async ({
    page,
  }) => {
    await mockApi(page);
    await page.goto('/crm/negocios?pipeline=p1');

    await cardNaColuna(page, 'Proposta').click();

    const painel = page.getByRole('dialog', { name: 'Contrato anual' });

    await expect(painel).toBeVisible();
    await expect(painel.getByRole('button', { name: 'Ver no quadro' })).toHaveCount(0);
  });
});

test('segunda venda para a mesma pessoa em 4 cliques a partir do card, sem duplicar a pessoa', async ({
  page,
}) => {
  const estado = await mockApi(page);

  await page.goto('/crm/negocios?pipeline=p1');

  const medida = contador();

  await medida.clicar(cardNaColuna(page, 'Proposta'));

  const painel = page.getByRole('dialog', { name: 'Contrato anual' });

  await medida.clicar(painel.getByRole('button', { name: 'Mais ações do negócio' }));
  await medida.clicar(page.getByRole('menuitem', { name: 'Novo negócio' }));

  const dialogo = page.getByRole('dialog', { name: 'Novo negócio' });

  // O funil sugerido é o do negócio aberto (o quadro em que a pessoa está).
  await expect(dialogo.getByText('Vendas')).toBeVisible();
  await expect(dialogo.getByText(/pipeline|status/i)).toHaveCount(0);
  await medida.clicar(dialogo.getByRole('button', { name: 'Criar negócio' }));

  await expect(dialogo).toBeHidden();
  await expect(painel.getByText('Negócio criado.')).toBeVisible();
  expect(medida.cliques).toBeLessThanOrEqual(4);
  expect(estado.criadas).toHaveLength(1);
  expect(estado.criadas[0]).toMatchObject({ pipelineId: 'p1' });
  expect(estado.leadsCriados).toBe(0);

  // O card novo aparece na primeira etapa do quadro, da mesma pessoa.
  await painel.getByRole('button', { name: 'Fechar', exact: true }).click();
  await expect(cardNaColuna(page, 'Novo')).toBeVisible();
});

test.describe('no celular', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('mover, ganhar e editar a pessoa ficam ao alcance do toque, sem rolar de lado', async ({
    page,
  }) => {
    const estado = await mockApi(page);

    await page.goto('/crm/negocios?pipeline=p1');

    const alvo = cardNaColuna(page, 'Proposta');

    await expect(alvo).toBeVisible();
    // O menu "Mover para…" do card fica sempre visível no toque (não depende de hover).
    await expect(page.getByRole('button', { name: 'Mover Ana Souza' })).toBeVisible();

    // Mover de etapa: 2 toques (menu e etapa).
    const mover = contador();

    await mover.clicar(page.getByRole('button', { name: 'Mover Ana Souza' }));
    await mover.clicar(page.getByRole('menuitem', { name: 'Novo' }));
    await expect(cardNaColuna(page, 'Novo')).toBeVisible();
    expect(mover.cliques).toBe(2);

    // Ganhar: 2 toques (card e Ganhou).
    const ganhar = contador();

    await ganhar.clicar(cardNaColuna(page, 'Novo'));

    const painel = page.getByRole('dialog', { name: 'Contrato anual' });

    await expect(painel).toBeVisible();

    // Depois de entrar (a animação desliza da direita), o painel ocupa a tela sem passar dela.
    await expect
      .poll(async () => {
        const caixa = await painel.boundingBox();

        return caixa.x >= 0 && caixa.x + caixa.width <= 390;
      })
      .toBe(true);

    for (const nome of ['Mover para…', 'Ganhou', 'Perdeu', 'Editar lead', 'Editar negócio']) {
      const botao = painel.getByRole('button', { name: nome });

      await botao.scrollIntoViewIfNeeded();
      await expect(botao).toBeInViewport();
    }

    await ganhar.clicar(painel.getByRole('button', { name: 'Ganhou' }));
    await expect.poll(() => estado.movidos.at(-1)).toEqual({ id: 'o1', para: 'ganho' });
    expect(ganhar.cliques).toBe(2);

    // A página não rola de lado: só o quadro rola dentro da própria área.
    const larguras = await page.evaluate(() => ({
      pagina: document.documentElement.scrollWidth,
      janela: window.innerWidth,
    }));

    expect(larguras.pagina).toBeLessThanOrEqual(larguras.janela);
  });
});
