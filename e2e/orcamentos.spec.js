/**
 * @file E2E dos orçamentos do negócio (S2-D02): lista vazia, criar com item do catálogo e item
 * avulso (total da prévia e o salvo vindo do back), desconto acima do teto (aviso e mensagem do
 * back), exceção do DONO, OPERADOR sem o botão de exceção, enviar, aceitar, nova versão, excluir,
 * conflito de versão (409) e o celular sem rolagem horizontal. Back falso com estado.
 */
import { Buffer } from 'node:buffer';

import { expect, test } from '@playwright/test';

import { etapa, resposta, semAutomacao, usuario } from './helpers/funil';

const VERSAO = '2026-12-10T12:00:00.000Z';
const HOJE = '2026-12-12';

const funil = {
  id: 'p1',
  nome: 'Vendas',
  tipo: 'sales',
  position: 0,
  padrao: true,
  ativo: true,
  visivelOperador: true,
  oportunidades: 1,
  automacao: semAutomacao,
  status: [etapa('a1', 'novo', 'Novo', 'aberto'), etapa('a3', 'ganho', 'Ganho', 'ganho')],
};

const catalogo = [
  {
    id: 'c1',
    nome: 'Consultoria',
    descricao: null,
    preco: { centavos: 15000, aPartirDe: false },
    ativo: true,
    criadoEm: VERSAO,
    atualizadoEm: VERSAO,
  },
  {
    id: 'c2',
    nome: 'Projeto sob medida',
    descricao: null,
    preco: null,
    ativo: true,
    criadoEm: VERSAO,
    atualizadoEm: VERSAO,
  },
];

const campos = ['nome', 'telefone', 'email'].map((chave, i) => ({
  chave,
  label: chave,
  tipo: 'texto',
  camada: 1,
  obrigatorio: false,
  ordem: i + 1,
  coluna: chave,
  acesso: 'edit',
}));

/** Mesma regra do back: tudo em centavos, desconto sempre para baixo. */
function montar(corpo, base) {
  const itens = corpo.itens.map((item, i) => {
    const bruto = item.quantidade * item.precoUnitarioCentavos;
    const desconto = Math.floor((bruto * Math.round((item.descontoPercentual ?? 0) * 100)) / 10000);

    return {
      id: `i${base.numero}-${i}`,
      posicao: i,
      catalogoItemId: item.catalogoItemId ?? null,
      nome: item.nome,
      quantidade: item.quantidade,
      precoUnitarioCentavos: item.precoUnitarioCentavos,
      descontoPercentual: item.descontoPercentual ?? 0,
      brutoCentavos: bruto,
      descontoCentavos: desconto,
      totalCentavos: bruto - desconto,
    };
  });
  const subtotal = itens.reduce((s, i) => s + i.brutoCentavos, 0);
  const descontoItens = itens.reduce((s, i) => s + i.descontoCentavos, 0);
  const pctGeral = corpo.descontoGeralPercentual ?? 0;
  const descontoGeral = Math.floor(
    ((subtotal - descontoItens) * Math.round(pctGeral * 100)) / 10000,
  );

  return {
    ...base,
    itens,
    descontoGeralPercentual: pctGeral,
    validade: corpo.validade,
    observacoes: corpo.observacoes ?? null,
    subtotalCentavos: subtotal,
    descontoItensCentavos: descontoItens,
    descontoGeralCentavos: descontoGeral,
    descontoCentavos: descontoItens + descontoGeral,
    totalCentavos: subtotal - descontoItens - descontoGeral,
  };
}

const orcamentoBase = (numero, extra = {}) => ({
  id: `orc-${numero}`,
  oportunidadeId: 'o1',
  numero,
  situacao: 'rascunho',
  situacaoGravada: 'rascunho',
  expirado: false,
  moeda: 'BRL',
  excecaoDeTeto: null,
  versao: 1,
  criadoPor: { id: 'u1', nome: 'Dora Dona' },
  criadoEm: VERSAO,
  atualizadoEm: VERSAO,
  enviadoEm: null,
  decididoEm: null,
  ...extra,
});

const erro = (status, code, message, extra = {}) => ({
  status,
  json: { statusCode: status, data: null, error: { code, message, ...extra } },
});

/**
 * @param {import('@playwright/test').Page} page
 * @param {{ role?: string, comFlag?: boolean, orcamentos?: object[], teto?: object }} [opcoes]
 */
async function mockApi(page, { role = 'DONO', comFlag = true, orcamentos = [], teto } = {}) {
  const user = {
    ...usuario(role),
    featuresAtivas: comFlag ? ['crm.orcamentos', 'crm.catalogo'] : ['crm.catalogo'],
  };
  const estado = {
    orcamentos: [...orcamentos],
    posts: [],
    puts: [],
    situacoes: [],
    novasVersoes: [],
    exclusoes: [],
    conflitoNaProxima: false,
    buscas: [],
    // S2-D03: o PDF. `pdfModo` troca a resposta; `pdfs` guarda o que o cliente pediu.
    pdfs: [],
    pdfModo: 'ok',
  };
  const tetoDoDono = teto ?? { definido: true, percentualMaximo: 10, porProduto: [] };

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = req.method();
    const corpo = req.postDataJSON?.() ?? null;
    const partes = path.match(/^\/crm\/oportunidades\/o1\/orcamentos(?:\/([^/]+)(?:\/(.+))?)?$/);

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
      return route.fulfill(resposta([funil]));
    }

    if (path === '/crm/catalogo') {
      const busca = url.searchParams.get('busca') ?? '';

      estado.buscas.push({ ativo: url.searchParams.get('ativo'), busca });

      return route.fulfill(
        resposta({
          itens: catalogo.filter((item) => item.nome.toLowerCase().includes(busca.toLowerCase())),
          truncado: false,
        }),
      );
    }

    if (partes && !partes[1] && metodo === 'GET') {
      return route.fulfill(
        resposta({
          itens: [...estado.orcamentos].sort((a, b) => b.numero - a.numero),
          teto: tetoDoDono,
          podeExcederTeto: role === 'DONO',
          hoje: HOJE,
          limites: { itens: 50, quantidadeMaxima: 9999, observacoes: 500, validadeMaximaDias: 365 },
          validadePadrao: '2026-12-27',
        }),
      );
    }

    if (partes && !partes[1] && metodo === 'POST') {
      estado.posts.push(corpo);

      const acima = corpo.itens.some(
        (item) => (item.descontoPercentual ?? 0) > 10 || (corpo.descontoGeralPercentual ?? 0) > 10,
      );

      if (acima && corpo.excederTeto && role !== 'DONO') {
        return route.fulfill(erro(403, 'FORBIDDEN', 'Só o dono pode passar do teto de desconto.'));
      }

      if (acima && !corpo.excederTeto) {
        return route.fulfill(
          erro(400, 'VALIDATION_ERROR', 'O desconto passa do teto de 10% definido pelo dono.', {
            fields: { 'itens.0.descontoPercentual': ['Acima do teto de 10%'] },
            details: {
              motivo: 'desconto_acima_do_teto',
              semTeto: false,
              tetoPercentual: 10,
              itens: [{ indice: 0, tetoPercentual: 10, descontoEfetivoPercentual: 15 }],
              podeExceder: role === 'DONO',
            },
          }),
        );
      }

      const numero = Math.max(0, ...estado.orcamentos.map((o) => o.numero)) + 1;
      const novo = montar(
        corpo,
        orcamentoBase(numero, {
          excecaoDeTeto:
            acima && corpo.excederTeto
              ? { por: { id: 'u1', nome: 'Dora Dona' }, em: VERSAO }
              : null,
        }),
      );

      estado.orcamentos.push(novo);

      return route.fulfill({ status: 201, json: { statusCode: 201, data: novo } });
    }

    if (partes?.[1] && !partes[2] && metodo === 'PUT') {
      estado.puts.push(corpo);

      const atual = estado.orcamentos.find((o) => o.id === partes[1]);
      const editado = montar(corpo, { ...atual, versao: atual.versao + 1 });

      estado.orcamentos = estado.orcamentos.map((o) => (o.id === atual.id ? editado : o));

      return route.fulfill(resposta(editado));
    }

    if (partes?.[2] === 'situacao' && metodo === 'POST') {
      estado.situacoes.push(corpo);

      const atual = estado.orcamentos.find((o) => o.id === partes[1]);

      if (estado.conflitoNaProxima) {
        estado.conflitoNaProxima = false;

        estado.orcamentos = estado.orcamentos.map((o) =>
          o.id === atual.id ? { ...o, versao: o.versao + 1 } : o,
        );

        return route.fulfill(
          erro(409, 'RESOURCE_CONFLICT', 'Versão desatualizada.', {
            details: { motivo: 'versao_desatualizada', atual },
          }),
        );
      }

      const mudado = {
        ...atual,
        situacao: corpo.situacao,
        situacaoGravada: corpo.situacao,
        versao: atual.versao + 1,
      };

      estado.orcamentos = estado.orcamentos.map((o) => (o.id === atual.id ? mudado : o));

      return route.fulfill(resposta(mudado));
    }

    if (partes?.[2] === 'nova-versao' && metodo === 'POST') {
      estado.novasVersoes.push(partes[1]);

      const origem = estado.orcamentos.find((o) => o.id === partes[1]);
      const numero = Math.max(...estado.orcamentos.map((o) => o.numero)) + 1;
      const nova = {
        ...origem,
        ...orcamentoBase(numero),
        validade: '2026-12-27',
        itens: origem.itens,
        totalCentavos: origem.totalCentavos,
        subtotalCentavos: origem.subtotalCentavos,
        descontoCentavos: origem.descontoCentavos,
        descontoItensCentavos: origem.descontoItensCentavos,
        descontoGeralCentavos: origem.descontoGeralCentavos,
        descontoGeralPercentual: origem.descontoGeralPercentual,
        observacoes: origem.observacoes,
      };

      estado.orcamentos.push(nova);

      return route.fulfill({ status: 201, json: { statusCode: 201, data: nova } });
    }

    if (partes?.[1] && !partes[2] && metodo === 'DELETE') {
      estado.exclusoes.push(partes[1]);
      estado.orcamentos = estado.orcamentos.filter((o) => o.id !== partes[1]);

      return route.fulfill(resposta({ removido: true }));
    }

    if (partes?.[2] === 'pdf' && metodo === 'GET') {
      estado.pdfs.push({
        id: partes[1],
        authorization: req.headers().authorization ?? null,
        url: req.url(),
      });

      if (estado.pdfModo === '503') {
        return route.fulfill({
          ...erro(503, 'RATE_LIMITED', 'Muitos PDFs sendo gerados agora.'),
          headers: { 'Retry-After': '5' },
        });
      }

      if (estado.pdfModo === '404') {
        return route.fulfill(erro(404, 'RESOURCE_NOT_FOUND', 'Orçamento não encontrado'));
      }

      if (estado.pdfModo === 'lento') {
        await new Promise((resolver) => setTimeout(resolver, 600));
      }

      return route.fulfill({
        status: 200,
        headers: {
          'content-type': 'application/pdf',
          'content-disposition': 'attachment; filename="orcamento-1.pdf"',
          'cache-control': 'no-store',
          'access-control-expose-headers': 'Content-Disposition',
        },
        body: Buffer.from('%PDF-1.3\n%%EOF\n'),
      });
    }

    if (partes?.[2] === 'historico') {
      return route.fulfill(
        resposta({
          itens: [
            {
              id: 'h1',
              acao: 'criado',
              por: { id: 'u1', nome: 'Dora Dona' },
              em: VERSAO,
              antes: null,
              depois: {},
            },
          ],
        }),
      );
    }

    if (path === '/crm/oportunidades/o1') {
      return route.fulfill(
        resposta({
          oportunidade: {
            id: 'o1',
            leadId: 'lead-o1',
            pipelineId: 'p1',
            origemId: null,
            titulo: 'Contrato anual',
            responsavelId: 'u1',
            arquivadaEm: null,
            origemReabertaEm: null,
            criadaEm: VERSAO,
            atualizadaEm: VERSAO,
            pessoaNome: 'Ana Souza',
            funilNome: 'Vendas',
            ultimaInteracaoEm: VERSAO,
            status: 'novo',
            categoria: 'aberto',
            etapaNome: 'Novo',
            valor: 1500,
            probabilidadeEfetiva: 40,
            probabilidadeFechamento: null,
          },
          pessoa: {
            id: 'lead-o1',
            nome: 'Ana Souza',
            email: 'ana@exemplo.test',
            telefone: '11999990000',
            usuario_responsavel_id: 'u1',
            updated_at: VERSAO,
            created_at: VERSAO,
            ciclo_de_vida: 'oportunidade',
            oportunidades_abertas: 1,
          },
          proximaTarefa: null,
          historico: { vinculado: true, itens: [] },
        }),
      );
    }

    if (path.endsWith('/colunas')) {
      return route.fulfill(
        resposta(
          funil.status.map(({ key, label, category }) => ({
            ref: key,
            nome: label,
            categoria: category,
            ativa: true,
          })),
        ),
      );
    }

    if (path.endsWith('/cards/busca')) {
      return route.fulfill(resposta({ proximoCursor: null, itens: [] }));
    }

    if (path.endsWith('/resumo')) {
      return route.fulfill(resposta({ total: 0, soma: null }));
    }

    if (path.startsWith('/notificacoes')) {
      return route.fulfill(resposta({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 }));
    }

    return route.fulfill(resposta([]));
  });

  return estado;
}

const ABRIR = '/crm/negocios/oportunidades/o1?pipeline=p1';
const painel = (page) => page.getByRole('dialog', { name: 'Contrato anual' });
const editor = (page, nome = 'Novo orçamento') => page.getByRole('dialog', { name: nome });
const item = (dialogo, n) => dialogo.getByRole('group', { name: `Item ${n}` });
const moeda = (texto) => texto.replace(/\s/g, ' ');

/** Abre o editor e põe um item avulso de R$ 100,00 (com desconto, se pedido). */
async function montarItemAvulso(page, desconto = '') {
  const dialogo = editor(page);

  await dialogo.getByRole('button', { name: 'Adicionar item avulso' }).click();
  await item(dialogo, 1).getByLabel('Nome do item').fill('Instalação');
  await item(dialogo, 1).getByLabel('Preço unitário (R$)').fill('100');

  if (desconto) {
    await item(dialogo, 1).getByLabel('Desconto (%)', { exact: true }).fill(desconto);
  }

  return dialogo;
}

test('sem a flag crm.orcamentos a seção não aparece', async ({ page }) => {
  await mockApi(page, { comFlag: false });
  await page.goto(ABRIR);

  await expect(painel(page).getByText('Vendas', { exact: true })).toBeVisible();
  await expect(painel(page).getByRole('heading', { name: 'Orçamentos' })).toHaveCount(0);
});

test('lista vazia ensina; cria com item do catálogo e item avulso e mostra o total do back', async ({
  page,
}) => {
  const estado = await mockApi(page);

  await page.goto(ABRIR);

  const secao = painel(page).getByTestId('orcamentos');

  await expect(secao.getByText(/^Monte o primeiro com itens/)).toBeVisible();
  await secao.getByRole('button', { name: 'Novo orçamento' }).click();

  const dialogo = editor(page);

  await expect(dialogo).toBeVisible();

  // Catálogo (só ativos) e busca.
  await dialogo.getByRole('button', { name: /Adicionar Consultoria/ }).click();
  await expect(item(dialogo, 1).getByLabel('Nome do item')).toHaveValue('Consultoria');
  await expect(item(dialogo, 1).getByLabel('Preço unitário (R$)')).toHaveValue('150,00');
  expect(estado.buscas[0]).toEqual({ ativo: 'true', busca: '' });

  await dialogo.getByRole('searchbox', { name: 'Buscar no catálogo' }).fill('Proj');
  await expect(dialogo.getByRole('button', { name: /Adicionar Projeto sob medida/ })).toBeVisible();
  await expect(dialogo.getByRole('button', { name: /Adicionar Consultoria/ })).toHaveCount(0);

  // Item avulso.
  await dialogo.getByRole('button', { name: 'Adicionar item avulso' }).click();
  await item(dialogo, 2).getByLabel('Nome do item').fill('Frete');
  await item(dialogo, 2).getByLabel('Preço unitário (R$)').fill('25,5');
  await item(dialogo, 1).getByLabel('Quantidade').fill('2');

  // Prévia: 2 × 150,00 + 25,50 = 325,50, sempre visível.
  const total = dialogo.getByTestId('orcamento-total');

  await expect(total).toContainText('R$ 325,50');
  await expect(item(dialogo, 1)).toContainText('R$ 300,00');

  await dialogo.getByRole('button', { name: 'Criar orçamento' }).click();

  await expect(dialogo).toHaveCount(0);

  const cartao = secao.getByRole('group', { name: 'Orçamento 1' });

  await expect(cartao).toBeVisible();
  await expect(cartao.getByText('Rascunho')).toBeVisible();
  await expect(cartao.getByText('R$ 325,50', { exact: true }).first()).toBeVisible();
  await expect(cartao.getByText('Válido até 27/12/2026')).toBeVisible();

  expect(estado.posts[0]).toEqual({
    itens: [
      {
        catalogoItemId: 'c1',
        nome: 'Consultoria',
        quantidade: 2,
        precoUnitarioCentavos: 15000,
        descontoPercentual: 0,
      },
      { nome: 'Frete', quantidade: 1, precoUnitarioCentavos: 2550, descontoPercentual: 0 },
    ],
    descontoGeralPercentual: 0,
    validade: '2026-12-27',
    observacoes: null,
  });
});

test('valida no cliente antes de enviar: itens, validade passada, quantidade e nome', async ({
  page,
}) => {
  const estado = await mockApi(page);

  await page.goto(ABRIR);
  await painel(page).getByRole('button', { name: 'Novo orçamento' }).click();

  const dialogo = editor(page);

  await dialogo.getByRole('button', { name: 'Criar orçamento' }).click();
  await expect(dialogo.getByText('Adicione ao menos um item ao orçamento.')).toBeVisible();

  await dialogo.getByRole('button', { name: 'Adicionar item avulso' }).click();
  await item(dialogo, 1).getByLabel('Quantidade').fill('0');
  await dialogo.getByLabel('Válido até').fill('2026-12-01');
  await dialogo.getByRole('button', { name: 'Criar orçamento' }).click();

  await expect(dialogo.getByText('Informe o nome do item.')).toBeVisible();
  await expect(dialogo.getByText(/quantidade inteira de 1 a 9999/)).toBeVisible();
  await expect(dialogo.getByText('A validade não pode ser anterior a hoje.')).toBeVisible();
  expect(estado.posts).toHaveLength(0);
});

test('OPERADOR: desconto acima do teto mostra o aviso e a mensagem do back, sem botão de exceção', async ({
  page,
}) => {
  const estado = await mockApi(page, { role: 'OPERADOR' });

  await page.goto(ABRIR);
  await painel(page).getByRole('button', { name: 'Novo orçamento' }).click();

  const dialogo = await montarItemAvulso(page, '15');

  // Aviso na prévia, com o teto.
  await expect(
    dialogo.getByRole('status').filter({ hasText: 'Desconto acima do teto' }),
  ).toContainText('teto de 10%');

  await expect(dialogo.getByTestId('orcamento-total')).toContainText('R$ 85,00');

  await dialogo.getByRole('button', { name: 'Criar orçamento' }).click();

  await expect(
    dialogo
      .getByRole('alert')
      .filter({ hasText: 'O desconto passa do teto de 10% definido pelo dono.' }),
  ).toBeVisible();

  await expect(dialogo.getByText('Acima do teto de 10%')).toBeVisible();
  await expect(dialogo.getByRole('button', { name: /exceção do dono/ })).toHaveCount(0);
  expect(estado.posts).toHaveLength(1);
  expect(estado.posts[0].excederTeto).toBeUndefined();
});

test('DONO salva com exceção explícita e a exceção fica registrada no orçamento', async ({
  page,
}) => {
  const estado = await mockApi(page, { role: 'DONO' });

  await page.goto(ABRIR);
  await painel(page).getByRole('button', { name: 'Novo orçamento' }).click();

  const dialogo = await montarItemAvulso(page, '15');

  await dialogo.getByRole('button', { name: 'Criar orçamento' }).click();

  await expect(
    dialogo.getByText('O desconto passa do teto de 10% definido pelo dono.'),
  ).toBeVisible();

  await dialogo.getByRole('button', { name: 'Salvar mesmo assim (exceção do dono)' }).click();

  const confirmacao = page.getByRole('alertdialog');

  await expect(confirmacao).toBeVisible();
  await confirmacao.getByRole('button', { name: 'Salvar mesmo assim (exceção do dono)' }).click();

  await expect(editor(page)).toHaveCount(0);
  expect(estado.posts).toHaveLength(2);
  expect(estado.posts[1].excederTeto).toBe(true);

  const cartao = painel(page).getByRole('group', { name: 'Orçamento 1' });

  await expect(
    cartao.getByText(/Exceção do teto de desconto autorizada por Dora Dona/),
  ).toBeVisible();

  await expect(cartao.getByText('R$ 85,00', { exact: true }).first()).toBeVisible();
});

test('sem teto definido, a equipe não digita desconto e a tela explica onde o dono define o teto', async ({
  page,
}) => {
  await mockApi(page, {
    role: 'OPERADOR',
    teto: { definido: false, percentualMaximo: null, porProduto: [] },
  });

  await page.goto(ABRIR);

  await expect(
    painel(page)
      .getByTestId('orcamentos')
      .getByText(/Atendimento → Configurações → O que o bot pode fazer/),
  ).toBeVisible();

  await painel(page).getByRole('button', { name: 'Novo orçamento' }).click();

  const dialogo = editor(page);

  await dialogo.getByRole('button', { name: 'Adicionar item avulso' }).click();
  await expect(dialogo.getByLabel('Desconto (%)', { exact: true })).toBeDisabled();
  await expect(dialogo.getByLabel('Desconto geral (%)')).toBeDisabled();
});

test('rascunho: editar com versão, marcar enviado, aceitar e criar nova versão', async ({
  page,
}) => {
  const base = montar(
    {
      itens: [
        { catalogoItemId: 'c1', nome: 'Consultoria', quantidade: 1, precoUnitarioCentavos: 15000 },
      ],
      validade: '2026-12-20',
    },
    orcamentoBase(1),
  );
  const estado = await mockApi(page, { orcamentos: [base] });

  await page.goto(ABRIR);

  const secao = painel(page).getByTestId('orcamentos');
  const cartao = secao.getByRole('group', { name: 'Orçamento 1' });

  // Editar.
  await cartao.getByRole('button', { name: 'Editar Orçamento 1' }).click();

  const dialogo = editor(page, 'Editar orçamento 1');

  await item(dialogo, 1).getByLabel('Quantidade').fill('3');
  await dialogo.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(dialogo).toHaveCount(0);
  expect(estado.puts[0].versao).toBe(1);
  await expect(cartao.getByText('R$ 450,00', { exact: true }).first()).toBeVisible();

  // Enviar.
  await cartao.getByRole('button', { name: 'Marcar Orçamento 1 como enviado' }).click();
  await expect(cartao.getByText('Enviado', { exact: true })).toBeVisible();
  expect(estado.situacoes[0]).toEqual({ situacao: 'enviado', versao: 2 });
  await expect(cartao.getByRole('button', { name: 'Editar Orçamento 1' })).toHaveCount(0);

  // Aceitar.
  await cartao.getByRole('button', { name: 'Marcar Orçamento 1 como aceito' }).click();
  await expect(cartao.getByText('Aceito', { exact: true })).toBeVisible();
  await expect(cartao.getByRole('button', { name: /Marcar Orçamento 1 como/ })).toHaveCount(0);

  // Nova versão.
  await cartao.getByRole('button', { name: 'Criar nova versão do Orçamento 1' }).click();

  const nova = secao.getByRole('group', { name: 'Orçamento 2' });

  await expect(nova).toBeVisible();
  await expect(nova.getByText('Rascunho')).toBeVisible();
  expect(estado.novasVersoes).toEqual(['orc-1']);

  // Histórico simples.
  await cartao.getByRole('button', { name: 'Ver histórico do Orçamento 1' }).click();

  await expect(cartao.getByRole('list', { name: 'Histórico do orçamento' })).toContainText(
    'Criado',
  );
});

test('excluir rascunho pede confirmação e cancelar não exclui', async ({ page }) => {
  const base = montar(
    {
      itens: [{ nome: 'Instalação', quantidade: 1, precoUnitarioCentavos: 10000 }],
      validade: '2026-12-20',
    },
    orcamentoBase(1),
  );
  const estado = await mockApi(page, { orcamentos: [base] });

  await page.goto(ABRIR);

  const secao = painel(page).getByTestId('orcamentos');

  await secao.getByRole('button', { name: 'Mais ações de Orçamento 1' }).click();
  await page.getByRole('menuitem', { name: 'Excluir' }).click();

  const confirmacao = page.getByRole('alertdialog');

  await expect(confirmacao).toContainText('Excluir o orçamento 1?');
  await confirmacao.getByRole('button', { name: 'Cancelar' }).click();
  expect(estado.exclusoes).toHaveLength(0);

  await secao.getByRole('button', { name: 'Mais ações de Orçamento 1' }).click();
  await page.getByRole('menuitem', { name: 'Excluir' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir orçamento' }).click();

  await expect(secao.getByText(/^Monte o primeiro com itens/)).toBeVisible();
  expect(estado.exclusoes).toEqual(['orc-1']);
});

test('conflito 409 avisa que outra pessoa alterou e recarrega', async ({ page }) => {
  const base = montar(
    {
      itens: [{ nome: 'Instalação', quantidade: 1, precoUnitarioCentavos: 10000 }],
      validade: '2026-12-20',
    },
    orcamentoBase(1),
  );
  const estado = await mockApi(page, { orcamentos: [base] });

  await page.goto(ABRIR);

  const secao = painel(page).getByTestId('orcamentos');

  estado.conflitoNaProxima = true;
  await secao.getByRole('button', { name: 'Marcar Orçamento 1 como enviado' }).click();

  await expect(secao.getByRole('alert')).toContainText(
    'Este orçamento foi alterado por outra pessoa',
  );

  // Recarregou: a nova tentativa usa a versão atual (2) e funciona.
  await secao.getByRole('button', { name: 'Marcar Orçamento 1 como enviado' }).click();
  await expect(secao.getByText('Enviado', { exact: true })).toBeVisible();
  expect(estado.situacoes.at(-1)).toEqual({ situacao: 'enviado', versao: 2 });
});

test('orçamento expirado e que vence hoje avisam na lista', async ({ page }) => {
  const itens = [{ nome: 'Instalação', quantidade: 1, precoUnitarioCentavos: 10000 }];

  await mockApi(page, {
    orcamentos: [
      montar(
        { itens, validade: HOJE },
        orcamentoBase(1, { situacao: 'enviado', situacaoGravada: 'enviado' }),
      ),
      montar(
        { itens, validade: '2026-12-01' },
        orcamentoBase(2, { situacao: 'expirado', situacaoGravada: 'enviado', expirado: true }),
      ),
    ],
  });

  await page.goto(ABRIR);

  const secao = painel(page).getByTestId('orcamentos');

  await expect(
    secao.getByRole('group', { name: 'Orçamento 1' }).getByText('Vence hoje'),
  ).toBeVisible();

  const expirado = secao.getByRole('group', { name: 'Orçamento 2' });

  await expect(expirado.getByText('Expirado', { exact: true })).toBeVisible();
  // Enviado expirado: não aceita, mas pode recusar e virar nova versão.
  await expect(expirado.getByRole('button', { name: /como aceito/ })).toHaveCount(0);
  await expect(expirado.getByRole('button', { name: /como recusado/ })).toBeVisible();
  await expect(expirado.getByRole('button', { name: /nova versão/i })).toBeVisible();
});

test('no celular o editor e a lista não têm rolagem horizontal', async ({ page }) => {
  const base = montar(
    {
      itens: [
        {
          nome: 'Um nome de item bem comprido para forçar a quebra de linha no celular sem rolagem',
          quantidade: 12,
          precoUnitarioCentavos: 123456,
          descontoPercentual: 5,
        },
      ],
      validade: '2026-12-20',
    },
    orcamentoBase(1),
  );

  await page.setViewportSize({ width: 390, height: 780 });
  await mockApi(page, { orcamentos: [base] });
  await page.goto(ABRIR);

  const semRolagem = () =>
    page.evaluate(
      () => document.scrollingElement.scrollWidth <= document.scrollingElement.clientWidth,
    );
  const painelSemRolagem = () =>
    page.evaluate(() => {
      const caixa = document.querySelector('[data-testid="painel-negocio"]');

      return caixa.scrollWidth <= caixa.clientWidth;
    });

  await expect(painel(page).getByRole('group', { name: 'Orçamento 1' })).toBeVisible();
  expect(await semRolagem()).toBe(true);
  expect(await painelSemRolagem()).toBe(true);

  await painel(page).getByRole('button', { name: 'Editar Orçamento 1' }).click();

  const dialogo = editor(page, 'Editar orçamento 1');

  await expect(item(dialogo, 1)).toBeVisible();
  expect(await semRolagem()).toBe(true);

  const caixa = await dialogo.evaluate((el) => ({ w: el.scrollWidth, c: el.clientWidth }));

  expect(caixa.w).toBeLessThanOrEqual(caixa.c);
  await expect(dialogo.getByTestId('orcamento-total')).toBeVisible();
  expect(moeda(await dialogo.getByTestId('orcamento-total').innerText())).toContain('R$');
});

test('Baixar PDF: pede pelo cliente autenticado, mostra carregando e salva orcamento-1.pdf', async ({
  page,
}) => {
  const base = montar(
    {
      itens: [{ nome: 'Instalação', quantidade: 1, precoUnitarioCentavos: 10000 }],
      validade: '2026-12-20',
    },
    orcamentoBase(1, { situacao: 'enviado', situacaoGravada: 'enviado' }),
  );
  const estado = await mockApi(page, { orcamentos: [base] });

  estado.pdfModo = 'lento';
  await page.goto(ABRIR);

  const cartao = painel(page).getByRole('group', { name: 'Orçamento 1' });
  const botao = cartao.getByRole('button', { name: 'Baixar PDF do Orçamento 1' });

  await expect(botao).toBeVisible();

  // Acessível por teclado: foco e Enter.
  await botao.focus();

  const download = page.waitForEvent('download');

  await page.keyboard.press('Enter');
  await expect(cartao.getByRole('button', { name: 'Gerando PDF do Orçamento 1' })).toBeDisabled();

  await expect(cartao.getByRole('button', { name: 'Gerando PDF do Orçamento 1' })).toHaveAttribute(
    'aria-busy',
    'true',
  );

  expect((await download).suggestedFilename()).toBe('orcamento-1.pdf');
  await expect(cartao.getByText('PDF baixado', { exact: false })).toBeAttached();

  // Autenticado por cabeçalho; a URL não leva token nem segredo.
  expect(estado.pdfs).toHaveLength(1);
  expect(estado.pdfs[0].authorization).toBe('Bearer test-access-token');
  expect(estado.pdfs[0].url).not.toMatch(/token|access/i);
  expect(estado.pdfs[0].url).toMatch(/\/crm\/oportunidades\/o1\/orcamentos\/orc-1\/pdf$/);
});

test('Baixar PDF: erro ensina o que fazer e a fila cheia deixa tentar de novo', async ({
  page,
}) => {
  const base = montar(
    {
      itens: [{ nome: 'Instalação', quantidade: 1, precoUnitarioCentavos: 10000 }],
      validade: '2026-12-20',
    },
    orcamentoBase(1),
  );
  const estado = await mockApi(page, { orcamentos: [base], role: 'OPERADOR' });

  estado.pdfModo = '503';
  await page.goto(ABRIR);

  const cartao = painel(page).getByRole('group', { name: 'Orçamento 1' });

  await cartao.getByRole('button', { name: 'Baixar PDF do Orçamento 1' }).click();
  await expect(cartao.getByRole('alert')).toContainText('muitos PDFs sendo gerados');
  await expect(cartao.getByRole('alert')).toContainText('tente de novo');

  estado.pdfModo = 'ok';

  const download = page.waitForEvent('download');

  await cartao.getByRole('button', { name: 'Tentar de novo' }).click();
  expect((await download).suggestedFilename()).toBe('orcamento-1.pdf');
  await expect(cartao.getByRole('alert')).toHaveCount(0);

  // Orçamento que sumiu: sem botão de nova tentativa, com o caminho.
  estado.pdfModo = '404';
  await cartao.getByRole('button', { name: 'Baixar PDF do Orçamento 1' }).click();
  await expect(cartao.getByRole('alert')).toContainText('não está mais disponível');
  await expect(cartao.getByRole('button', { name: 'Tentar de novo' })).toHaveCount(0);
});

test('Baixar PDF no celular não cria rolagem horizontal', async ({ page }) => {
  const base = montar(
    {
      itens: [
        {
          nome: 'Um nome de item bem comprido para o celular',
          quantidade: 1,
          precoUnitarioCentavos: 10000,
        },
      ],
      validade: '2026-12-20',
    },
    orcamentoBase(1),
  );
  const estado = await mockApi(page, { orcamentos: [base] });

  estado.pdfModo = '503';
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto(ABRIR);

  const cartao = painel(page).getByRole('group', { name: 'Orçamento 1' });

  await cartao.getByRole('button', { name: 'Baixar PDF do Orçamento 1' }).click();
  await expect(cartao.getByRole('alert')).toBeVisible();

  expect(
    await page.evaluate(() => {
      const caixa = document.querySelector('[data-testid="painel-negocio"]');

      return caixa.scrollWidth <= caixa.clientWidth;
    }),
  ).toBe(true);
});
