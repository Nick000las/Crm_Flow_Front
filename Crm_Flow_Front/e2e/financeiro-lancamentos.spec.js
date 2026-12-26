import { expect, test } from '@playwright/test';

import { esperarProtecaoDoRascunho } from './apoio/rascunho.js';

const BANCO = { id: 'banco', nome: 'Banco', saldoCentavos: 0, arquivada: false };
const CAIXA = { id: 'caixa', nome: 'Caixa', saldoCentavos: 0, arquivada: false };
const LONGA = 'Pacote de 10 sessões de fisioterapia com desconto para pagamento à vista';

/** API simulada: um lançamento aberto que vai recebendo baixas parciais. */
async function mockApi(page, { contas = [BANCO, CAIXA], natureza = 'receber' } = {}) {
  const estado = {
    baixas: [],
    criados: [],
    falhas: [],
    statusDaCriacao: 201,
    segurarCriacao: null,
  };
  const user = {
    id: 'u1',
    nome: 'Maria',
    email: 'maria@example.test',
    role: 'DONO',
    tenantId: 't1',
    modulosAtivos: ['crm', 'financeiro'],
    featuresAtivas: [],
  };
  const lancamento = () => ({
    id: 'l1',
    natureza,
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
  });

  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const caminho = `${route.request().method()} ${url.pathname.replace(/^\/api/, '')}`;
    const ok = (json, status = 200) => route.fulfill({ status, json });

    if (url.searchParams.get('scope') === 'admin') {
      return ok({ accessToken: null, user: null });
    }

    switch (caminho) {
      case 'GET /auth/session':
        return ok({ accessToken: 't', user });
      case 'GET /auth/me':
        return ok(user);
      case 'GET /notificacoes':
        return ok({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 });
      case 'GET /financeiro/contas':
        return ok(contas);
      case 'GET /financeiro/categorias':
        return ok([
          { id: 'k1', tipo: 'receita', nome: 'Venda', arquivada: false, exigeDetalhe: false },
        ]);
      case 'GET /financeiro/lancamentos':
        return ok({ itens: [lancamento()], total: 1, page: 1, perPage: 25 });
      case 'POST /financeiro/lancamentos':
        await estado.segurarCriacao;
        estado.criados.push(route.request().postDataJSON());

        if (estado.falhas.length > 0) {
          return route.fulfill(estado.falhas.shift());
        }

        return ok([lancamento()], estado.statusDaCriacao);
      case 'GET /financeiro/lancamentos/l1':
        return ok(lancamento());
      case 'POST /financeiro/lancamentos/l1/baixas':
        estado.baixas.push(route.request().postDataJSON());

        return ok({ id: `b${estado.baixas.length}`, semRegra: [] }, 201);
      case 'GET /financeiro/extratos/linhas':
        return ok({
          itens: [
            {
              id: 'e1',
              contaId: 'banco',
              data: '2026-12-08',
              descricao: 'PIX_RECEBIDO_MARIA_APARECIDA_SOUZA_E_SILVA_00012345678900',
              arquivoNome: 'extrato-banco-dezembro-2026-conta-corrente-principal.ofx',
              valorCentavos: 123456,
              situacao: 'pendente',
              sugestoes: {
                lancamentos: [{ id: 'l1', descricao: LONGA, vencimento: '2026-12-08' }],
                baixas: [{ id: 'b9', descricao: LONGA, data: '2026-12-08' }],
              },
            },
          ],
          total: 1,
          page: 1,
          perPage: 25,
        });
      default:
        return ok([]);
    }
  });

  return estado;
}

const dialogoDaBaixa = (page) => page.getByRole('dialog', { name: 'Registrar baixa' });

async function abrirBaixa(page) {
  await page.getByRole('button', { name: 'Registrar baixa' }).click();

  return dialogoDaBaixa(page);
}

test('baixa: confirma o recebimento, inclusive o segundo seguido, e lembra a conta', async ({
  page,
}) => {
  const api = await mockApi(page);

  await page.goto('/financeiro/lancamentos?lancamento=l1');

  const dialogo = await abrirBaixa(page);
  const aviso = page.getByText('Recebimento registrado.');

  // Duas contas e nenhuma usada antes: a pessoa escolhe.
  await dialogo.getByRole('button', { name: 'Registrar baixa' }).click();
  await expect(dialogo.getByText('Escolha a conta.')).toBeVisible();
  await dialogo.getByLabel('Conta', { exact: true }).click();
  await page.getByRole('option', { name: 'Caixa' }).click();
  await dialogo.getByRole('button', { name: 'Registrar baixa' }).click();
  await expect(aviso).toBeVisible();
  await page.getByRole('button', { name: 'Fechar aviso' }).click();
  await expect(aviso).toHaveCount(0);

  await abrirBaixa(page);
  await expect(dialogo.getByLabel('Conta', { exact: true })).toContainText('Caixa');
  await dialogo.getByRole('button', { name: 'Registrar baixa' }).click();
  await expect(aviso).toBeVisible();
  expect(api.baixas.map(({ contaId }) => contaId)).toEqual(['caixa', 'caixa']);
});

test('baixa de conta a pagar: a única conta ativa já vem escolhida', async ({ page }) => {
  const api = await mockApi(page, {
    contas: [BANCO, { ...CAIXA, arquivada: true }],
    natureza: 'pagar',
  });

  await page.goto('/financeiro/lancamentos?lancamento=l1');

  const dialogo = await abrirBaixa(page);

  await expect(dialogo.getByLabel('Conta', { exact: true })).toContainText('Banco');
  await dialogo.getByRole('button', { name: 'Registrar baixa' }).click();
  await expect(page.getByText('Pagamento registrado.')).toBeVisible();
  expect(api.baixas[0].contaId).toBe('banco');
});

test('novo lançamento: fechar com algo preenchido pede confirmação', async ({ page }) => {
  await mockApi(page);
  await page.goto('/financeiro/lancamentos');

  const novo = page.getByRole('dialog', { name: /Novo lançamento/ });
  const confirmar = page.getByRole('alertdialog', { name: 'Descartar o lançamento?' });
  const abrir = () => page.getByRole('button', { name: 'Nova conta a receber' }).click();

  // Vazio fecha direto.
  await abrir();
  await expect(novo).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(novo).toHaveCount(0);

  await abrir();
  await novo.getByLabel('Descrição').fill('Consulta');
  await page.keyboard.press('Escape');
  await expect(confirmar).toBeVisible();

  // Esc na confirmação volta ao formulário, com tudo no lugar.
  await page.keyboard.press('Escape');
  await expect(confirmar).toHaveCount(0);
  await expect(novo.getByLabel('Descrição')).toHaveValue('Consulta');

  await novo.getByRole('button', { name: 'Cancelar' }).click();
  await confirmar.getByRole('button', { name: 'Continuar editando' }).click();
  await expect(confirmar).toHaveCount(0);
  await expect(novo.getByLabel('Descrição')).toHaveValue('Consulta');

  await novo.getByRole('button', { name: 'Fechar' }).click();
  await confirmar.getByRole('button', { name: 'Descartar' }).click();
  await expect(novo).toHaveCount(0);
  await expect(confirmar).toHaveCount(0);

  await abrir();
  await expect(novo.getByLabel('Descrição')).toHaveValue('');
});

test('novo lançamento: não fecha durante o envio e, salvo, fecha sem perguntar', async ({
  page,
}) => {
  const api = await mockApi(page);
  let liberar;

  api.segurarCriacao = new Promise((resolve) => {
    liberar = resolve;
  });

  await page.goto('/financeiro/lancamentos');
  await page.getByRole('button', { name: 'Nova conta a receber' }).click();

  const novo = page.getByRole('dialog', { name: /Novo lançamento/ });

  await novo.getByLabel('Descrição').fill('Consulta');
  await novo.getByLabel('Valor (R$)').fill('100,00');
  await novo.getByLabel('Vencimento').fill('2026-12-30');
  await novo.getByLabel('Categoria de receita').click();
  await page.getByRole('option', { name: 'Venda' }).click();
  await novo.getByRole('button', { name: 'Criar lançamento' }).click();
  await expect(novo.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(novo).toBeVisible();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);

  liberar();
  await expect(page.getByText('Lançamento criado.')).toBeVisible();
  await expect(novo).toHaveCount(0);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  expect(api.criados).toHaveLength(1);
});

test('novo lançamento: clique duplo cria um só; o reenvio repete a chave e a mudança troca', async ({
  page,
}) => {
  const api = await mockApi(page);
  const usada = 'Esta chave já foi usada em outro pedido';

  api.falhas = [
    { status: 500, json: { statusCode: 500, error: { code: 'INTERNAL_ERROR', message: 'Falha' } } },
    {
      status: 409,
      json: {
        statusCode: 409,
        error: { code: 'RESOURCE_CONFLICT', message: usada, fields: { chave: [usada] } },
      },
    },
  ];

  // 200: o back reconheceu a chave e devolveu o que já tinha gravado.
  api.statusDaCriacao = 200;
  await page.goto('/financeiro/lancamentos');
  await page.getByRole('button', { name: 'Nova conta a receber' }).click();

  const novo = page.getByRole('dialog', { name: /Novo lançamento/ });
  const criar = novo.getByRole('button', { name: 'Criar lançamento' });

  await novo.getByLabel('Descrição').fill('Consulta');
  await novo.getByLabel('Valor (R$)').fill('100,00');
  await novo.getByLabel('Vencimento').fill('2026-12-30');
  await novo.getByLabel('Categoria de receita').click();
  await page.getByRole('option', { name: 'Venda' }).click();

  await criar.dblclick();
  await expect(novo.getByRole('alert')).toBeVisible();
  expect(api.criados).toHaveLength(1);

  await criar.click();
  await expect(novo.getByRole('alert')).toContainText(usada);

  await novo.getByLabel('Descrição').fill('Consulta de retorno');
  await criar.click();
  await expect(page.getByText('Lançamento criado.')).toBeVisible();

  const [primeira, reenvio, mudada] = api.criados.map(({ chave }) => chave);

  expect(api.criados).toHaveLength(3);
  expect(primeira).toMatch(/^[0-9a-f-]{36}$/);
  expect(reenvio).toBe(primeira);
  expect(mudada).not.toBe(primeira);
});

test('editar: descartar volta ao detalhe, que continua aberto', async ({ page }) => {
  await mockApi(page);
  await page.goto('/financeiro/lancamentos?lancamento=l1');
  await page.getByRole('button', { name: 'Editar' }).click();

  const editar = page.getByRole('dialog', { name: 'Editar lançamento' });

  await expect(
    editar.getByText('Para mudar entre a receber e a pagar, exclua e crie de novo.'),
  ).toBeVisible();

  await editar.getByLabel('Descrição').fill('Outra');
  await page.keyboard.press('Escape');

  await page
    .getByRole('alertdialog', { name: 'Descartar alterações?' })
    .getByRole('button', { name: 'Descartar' })
    .click();

  await expect(editar).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Consulta' })).toBeVisible();
});

for (const [largura, altura] of [
  [320, 640],
  [360, 640],
  [390, 844],
  [768, 1024],
  [1280, 720],
]) {
  test(`conciliação não rola para o lado em ${largura} px`, async ({ page }) => {
    await mockApi(page);
    await page.setViewportSize({ width: largura, height: altura });
    await page.goto('/financeiro/conciliacao?conta=banco');
    await expect(page.getByRole('button', { name: /^Conciliar com Pacote/ })).toBeVisible();

    const sobra = await page.evaluate(() =>
      [document.documentElement, document.querySelector('#conteudo-principal')].map(
        (alvo) => alvo.scrollWidth - alvo.clientWidth,
      ),
    );

    expect(sobra).toEqual([0, 0]);
    await expect(page.getByText(/^\+ R\$\s1\.234,56$/)).toBeInViewport({ ratio: 1 });
  });
}

test('baixa e transferência: fechar com algo preenchido pede confirmação', async ({ page }) => {
  await mockApi(page);
  await page.goto('/financeiro/lancamentos?lancamento=l1');

  const baixa = await abrirBaixa(page);

  await esperarProtecaoDoRascunho(page, baixa, baixa.getByLabel('Juros/multa (R$)'), '5,00');

  await page.goto('/financeiro/contas');

  await page
    .getByRole('button', { name: /transfer/i })
    .first()
    .click();

  const transferencia = page.getByRole('dialog', { name: 'Nova transferência' });

  await esperarProtecaoDoRascunho(
    page,
    transferencia,
    transferencia.getByLabel('Descrição (opcional)'),
    'Troco',
  );
});

test('quitar com desconto usa só o valor, mesmo sem a conta', async ({ page }) => {
  await mockApi(page);
  await page.goto('/financeiro/lancamentos?lancamento=l1');

  const dialogo = await abrirBaixa(page);
  const desconto = dialogo.getByLabel('Desconto (R$)');
  const quitar = dialogo.getByRole('button', { name: 'Quitar com desconto' });

  await dialogo.getByLabel('Valor (R$)').fill('80,00');
  await quitar.click();
  await expect(desconto).toHaveValue('20,00');

  await dialogo.getByLabel('Valor (R$)').fill('');
  await quitar.click();
  await expect(dialogo.getByText('Informe um valor maior que zero.')).toBeVisible();
  await expect(desconto).toHaveValue('20,00');
});

test.describe('celular', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 640 } });

  test('diálogo ocupa a tela, com o botão principal à vista e alvos de 44 px', async ({ page }) => {
    await mockApi(page);
    await page.goto('/financeiro/lancamentos');
    await page.getByRole('button', { name: 'Nova conta a receber' }).click();

    const novo = page.getByRole('dialog', { name: /Novo lançamento/ });
    const criar = novo.getByRole('button', { name: 'Criar lançamento' });

    await expect(criar).toBeInViewport({ ratio: 1 });

    await expect.poll(() => novo.boundingBox()).toEqual({ x: 0, y: 0, width: 360, height: 640 });

    for (const nome of ['Fechar', 'Cancelar', 'Criar lançamento']) {
      const caixa = await novo.getByRole('button', { name: nome }).boundingBox();

      expect(caixa.height).toBeGreaterThanOrEqual(44);
      expect(caixa.width).toBeGreaterThanOrEqual(44);
    }

    // O rodapé encosta no fim da tela, e o último campo não fica escondido atrás dele.
    await novo.getByLabel('Observação').focus();

    await expect
      .poll(() =>
        novo.evaluate((dialogo) => {
          const rodape = dialogo
            .querySelector('[data-slot="dialog-footer"]')
            .getBoundingClientRect();
          const campo = document.activeElement.getBoundingClientRect();

          return { fim: Math.round(rodape.bottom), visivel: campo.bottom <= rodape.top };
        }),
      )
      .toEqual({ fim: 640, visivel: true });
  });
});

test('lista vira cartões no celular e volta a ser tabela na tela larga', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page);
  await page.goto('/financeiro/lancamentos');

  const cartao = page
    .getByRole('list', { name: 'Lançamentos: A receber' })
    .getByRole('listitem')
    .first();

  await expect(cartao).toContainText('R$ 100,00');
  await expect(cartao).toContainText('Vence 30/12/2026 · João');
  await expect(cartao).toContainText('Em aberto');
  await expect(page.getByRole('table')).toHaveCount(0);

  // O cartão inteiro abre o detalhe, não só a descrição.
  await cartao.getByText('Em aberto').click({ force: true });
  await expect(page).toHaveURL(/lancamento=l1/);
  await page.keyboard.press('Escape');

  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.getByRole('table', { name: 'Lançamentos: A receber' })).toBeVisible();
});

test('tabela que rola no celular mantém o nome da linha à vista', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page);
  await page.goto('/financeiro/contas');

  const tabela = page.getByRole('table', { name: 'Contas' });
  const nome = tabela.getByRole('row').nth(1).getByRole('cell').first();
  const antes = await nome.boundingBox();

  expect(
    await tabela.evaluate((elemento) => {
      elemento.parentElement.scrollLeft = 9999;

      return elemento.parentElement.scrollLeft;
    }),
  ).toBeGreaterThan(0);

  expect((await nome.boundingBox()).x).toBeCloseTo(antes.x, 0);
});
