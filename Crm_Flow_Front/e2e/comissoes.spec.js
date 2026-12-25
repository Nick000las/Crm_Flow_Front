import { expect, test } from '@playwright/test';

import { esperarProtecaoDoRascunho } from './apoio/rascunho.js';

const ANA = { id: 'p-ana', nome: 'Ana', usuarioId: null, especialidade: null, arquivado: false };
const BIA = { id: 'p-bia', nome: 'Bia', usuarioId: null, especialidade: null, arquivado: false };
const SEM_LIMITES = {
  profissionalId: null,
  especialidadeId: null,
  convenioId: null,
  categoriaId: null,
};
const dadosAna = {
  limites: { ...SEM_LIMITES, profissionalId: 'p-ana' },
  calculo: { tipo: 'percentual', percentual: 40, abaterCusto: true },
  vencimento: { tipo: 'dia_do_mes_seguinte', dia: 5 },
};
const exemplo = {
  valorCentavos: 100000,
  custoCentavos: 20000,
  forma: 'pix',
  baseCentavos: 80000,
  comissaoCentavos: 32000,
};
const regraAna = {
  id: 'r-ana',
  tipo: 'financeiro.comissao',
  nome: 'Comissão da Ana',
  rascunho: null,
  textoOriginal: null,
  origem: 'dono',
  versaoAtiva: 2,
};
const conta = {
  id: 'l1',
  natureza: 'receber',
  descricao: 'Consulta',
  valorCentavos: 100000,
  abatidoCentavos: 0,
  saldoCentavos: 100000,
  status: 'aberto',
  atrasado: false,
  vencimento: '2027-01-10',
  categoria: { id: 'cat', nome: 'Venda de serviço', exigeDetalhe: false },
  pessoa: null,
  contraparte: 'Cliente',
  observacao: null,
  serie: null,
  criadoEm: '2026-12-01T10:00:00.000Z',
  excluidoEm: null,
  comissao: {
    profissionais: [
      { id: 'p-ana', nome: 'Ana', parte: 60 },
      { id: 'p-bia', nome: 'Bia', parte: 40 },
    ],
    custoCentavos: 20000,
    convenio: null,
  },
  comissoes: [],
  baixas: [],
};
const pendente = {
  id: 'c1',
  estado: 'pendente',
  valorCentavos: 24000,
  profissional: { id: 'p-ana', nome: 'Ana' },
  regra: { id: 'r-ana', nome: 'Comissão da Ana', versao: 2 },
  baixaId: 'b0',
  origem: { lancamentoId: 'l1', descricao: 'Consulta' },
  lancamentoId: 'pagar1',
  vencimento: '2027-02-05',
  observacao: null,
  resolvidaEm: null,
  criadaEm: '2026-12-20T10:00:00.000Z',
};
const semDados = {
  ...pendente,
  id: 'c2',
  estado: 'cancelada',
  baixaId: null,
  origem: null,
  lancamentoId: null,
  vencimento: null,
};
const proposta = (extra) => ({
  situacao: 'proposta',
  acao: 'criar',
  dados: { tipo: 'financeiro.comissao', nome: 'Comissão — Ana', dados: dadosAna },
  sugeridos: ['nome'],
  previa: { texto: 'Ana recebe 40% do que o cliente paga.', exemplo, antes: null },
  salvar: { metodo: 'POST', caminho: '/regras' },
  textoOriginal: 'a Ana recebe 40% descontando o custo, dia 5',
  ...extra,
});

/** API em memória; `erros`: `{ 'POST /caminho': [respostas] }`, usadas uma vez cada. */
async function mockApi(page, { user: extra = {}, turno, lancamento = conta, erros = {} } = {}) {
  const user = {
    id: 'u1',
    nome: 'Maria Silva',
    email: 'maria@example.test',
    role: 'DONO',
    tenantId: 't1',
    modulosAtivos: ['crm', 'financeiro'],
    featuresAtivas: [],
    ...extra,
  };
  const chamadas = [];
  let regras = [regraAna];
  let comissoes = [pendente, semDados];

  await page.route('**/api/**', async (route) => {
    const requisicao = route.request();
    const url = new URL(requisicao.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = requisicao.method();
    const corpo = requisicao.postDataJSON?.() ?? null;
    const ok = (json) => route.fulfill({ status: 200, json });
    const rota = `${metodo} ${path}`;

    chamadas.push({ rota, corpo, busca: url.search });

    const erro = erros[rota]?.shift();

    if (erro) {
      return route.fulfill({
        status: erro.status,
        json: { statusCode: erro.status, error: { message: 'Mensagem do back', ...erro } },
      });
    }

    const gravar = (regra) => {
      regras = [...regras.filter(({ id }) => id !== regra.id), regra];

      return ok(regra);
    };

    switch (rota) {
      case 'GET /auth/session':
        return ok(
          url.searchParams.get('scope') === 'admin'
            ? { accessToken: null, user: null }
            : { accessToken: 'token', user },
        );
      case 'GET /me':
      case 'GET /auth/me':
        return ok(user);
      case 'GET /notificacoes':
        return ok({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 });
      case 'GET /notificacoes/nao-lidas':
        return ok({ total: 0 });
      case 'GET /financeiro/profissionais':
        return ok([ANA, BIA]);
      case 'GET /financeiro/categorias':
        return ok([{ id: 'cat', tipo: 'receita', nome: 'Venda de serviço', arquivada: false }]);
      case 'GET /financeiro/contas':
        return ok([{ id: 'banco', nome: 'Banco', arquivada: false, saldoCentavos: 0 }]);
      case 'GET /financeiro/lancamentos':
        return ok({ itens: [lancamento], total: 1, page: 1, perPage: 50 });
      case 'GET /financeiro/lancamentos/l1':
        return ok(lancamento);
      case 'GET /financeiro/lancamentos/pagar1':
        return ok({
          ...conta,
          id: 'pagar1',
          natureza: 'pagar',
          descricao: 'Comissão de Ana',
          comissao: null,
        });
      case 'POST /financeiro/lancamentos':
        return ok([lancamento]);
      case 'PATCH /financeiro/lancamentos/l1':
        return ok({ atualizados: 1, lancamento });
      case 'POST /financeiro/lancamentos/l1/baixas':
        return ok({ id: 'b1', comissoes: [], semRegra: [{ id: 'p-bia', nome: 'Bia' }] });
      case 'GET /financeiro/extratos/linhas':
        return ok({
          itens: [
            {
              id: 'x1',
              data: '2026-12-20',
              descricao: 'PIX RECEBIDO',
              valorCentavos: 100000,
              situacao: 'pendente',
              sugestoes: { lancamentos: [conta], baixas: [] },
            },
          ],
          total: 1,
          page: 1,
          perPage: 50,
          resumo: { pendentes: 1, conciliadas: 0, ignoradas: 0 },
        });
      case 'POST /financeiro/extratos/linhas/x1/conciliar':
        return ok({ linha: {}, baixa: { id: 'b1', semRegra: [{ id: 'p-bia', nome: 'Bia' }] } });
      case 'GET /financeiro/comissoes': {
        const estado = url.searchParams.get('estado');
        const itens = comissoes.filter((item) => !estado || item.estado === estado);

        return ok({ itens, total: itens.length, page: 1, perPage: 50 });
      }

      case 'POST /financeiro/comissoes/c1/resolver':
        comissoes = [{ ...pendente, estado: 'resolvida', ...corpo }, semDados];

        return ok(comissoes[0]);
      case 'GET /regras':
        return ok(regras);
      case 'GET /regras/r-ana/versoes':
        return ok([
          { versao: 2, dados: dadosAna, origem: 'dono', restauradaDe: null },
          {
            versao: 1,
            dados: { ...dadosAna, calculo: { tipo: 'fixo', valorCentavos: 5000 } },
            origem: 'dono',
            restauradaDe: null,
          },
        ]);
      case 'PUT /regras/r-ana/rascunho':
        return gravar({ ...regraAna, nome: corpo.nome ?? regraAna.nome, rascunho: corpo.dados });
      case 'POST /regras':
        return gravar({
          ...regraAna,
          id: 'r-nova',
          nome: corpo.nome,
          rascunho: corpo.dados,
          versaoAtiva: null,
        });
      case 'GET /assistente/alvos':
        return ok({
          disponivel: Boolean(turno),
          motivo: null,
          alvos: [{ alvo: 'financeiro.comissao', titulo: 'Comissão', modulo: 'financeiro' }],
        });
      case 'POST /assistente/propostas':
        return ok(turno);
      default:
    }

    const doCiclo = /^(GET|POST) \/regras\/([^/]+)\/(previa|ativar)$/.exec(rota);

    if (doCiclo) {
      const regra = regras.find(({ id }) => id === doCiclo[2]);

      // Como no back: sem rascunho não há prévia.
      if (!regra.rascunho) {
        return route.fulfill({
          status: 409,
          json: { statusCode: 409, error: { code: 'REGRA_SEM_RASCUNHO', message: 'Sem rascunho' } },
        });
      }

      return doCiclo[3] === 'previa'
        ? ok({ sensivel: true, texto: 'Texto da prévia do back.', exemplo, previaHash: 'hash-1' })
        : gravar({ ...regra, rascunho: null, versaoAtiva: (regra.versaoAtiva ?? 0) + 1 });
    }

    return ok([]);
  });

  return { chamadas, de: (rota) => chamadas.filter((chamada) => chamada.rota === rota) };
}

async function escolher(page, rotulo, opcao) {
  await page.getByRole('combobox', { name: rotulo, exact: true }).click();
  await page.getByRole('option', { name: opcao, exact: true }).click();
}

test('editar a regra ativa parte do que está valendo e só ativa pela prévia', async ({ page }) => {
  const api = await mockApi(page);

  await page.goto('/financeiro/comissoes');
  await page.getByRole('button', { name: 'Editar Comissão da Ana' }).click();

  const dialog = page.getByRole('dialog', { name: 'Editar regra de comissão' });

  await expect(dialog.getByRole('textbox', { name: 'Percentual (%)' })).toHaveValue('40');
  await expect(dialog.getByRole('combobox', { name: 'Pessoa', exact: true })).toHaveText(/Ana/);
  await expect(dialog.getByRole('switch', { name: 'Descontar o custo' })).toBeChecked();
  await expect(dialog.getByRole('textbox', { name: 'Dia do mês' })).toHaveValue('5');
  await dialog.getByRole('textbox', { name: 'Percentual (%)' }).fill('50');
  await dialog.getByRole('button', { name: 'Salvar e ver prévia' }).click();

  const previa = page.getByRole('dialog', { name: /Ativar/ });

  await expect(previa.getByText('Texto da prévia do back.')).toBeVisible();
  await expect(previa.getByText('R$ 320,00')).toBeVisible();
  expect(api.de('POST /regras/r-ana/ativar')).toHaveLength(0);
  await previa.getByRole('button', { name: 'Confirmar e ativar' }).click();
  await expect(page.getByText('Regra ativada. Vale para os próximos pagamentos.')).toBeVisible();
  await expect(previa).toHaveCount(0);
  await expect(page.getByText('Ativa · versão 3')).toBeVisible();

  expect(api.de('PUT /regras/r-ana/rascunho')[0].corpo).toEqual({
    nome: 'Comissão da Ana',
    dados: { ...dadosAna, calculo: { ...dadosAna.calculo, percentual: 50 } },
  });

  expect(api.de('POST /regras/r-ana/ativar')[0].corpo).toEqual({ previaHash: 'hash-1' });
  expect(api.de('GET /regras')[0].busca).toBe('?tipo=financeiro.comissao');
  // A prévia não é relida depois de ativar (daria 409).
  expect(api.de('GET /regras/r-ana/previa')).toHaveLength(1);
});

test('conflito e prévia desatualizada não ativam nem perdem a prévia', async ({ page }) => {
  await mockApi(page, {
    erros: {
      'POST /regras/r-nova/ativar': [
        { status: 409, code: 'REGRA_PREVIA_DESATUALIZADA' },
        { status: 409, code: 'REGRA_CONFLITO', message: 'Já existe uma regra: "Outra"' },
      ],
    },
  });

  await page.goto('/financeiro/comissoes');
  await page.getByRole('button', { name: 'Nova regra' }).click();
  await page.getByRole('button', { name: 'Salvar e ver prévia' }).click();
  await expect(page.getByText('Informe o nome.')).toBeVisible();
  await page.getByRole('textbox', { name: 'Nome da regra' }).fill('Geral');
  await escolher(page, 'Cálculo', 'Valor fixo');
  await page.getByRole('textbox', { name: 'Valor (R$)' }).fill('50,00');
  await page.getByRole('button', { name: 'Salvar e ver prévia' }).click();

  const confirmar = page.getByRole('button', { name: 'Confirmar e ativar' });

  await confirmar.click();
  await expect(page.getByText(/O rascunho mudou depois desta prévia/)).toBeVisible();
  await confirmar.click();
  await expect(page.getByText('Já existe uma regra: "Outra"')).toBeVisible();
});

test('assistente: renomear, salvar o rascunho e confirmar a prévia', async ({ page }) => {
  const api = await mockApi(page, { turno: proposta() });

  await page.goto('/financeiro/comissoes');
  await page.getByRole('textbox', { name: 'Seu pedido' }).fill('a Ana recebe 40%');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByText('Ana recebe 40% do que o cliente paga.')).toBeVisible();
  await expect(page.getByText('R$ 320,00')).toBeVisible();

  const nome = page.getByRole('textbox', { name: 'Nome da regra' });

  await expect(nome).toHaveValue('Comissão — Ana');
  await nome.fill('');
  await expect(page.getByRole('button', { name: 'Salvar e ver prévia' })).toBeDisabled();
  await nome.fill('Repasse da Ana');
  await page.getByRole('button', { name: 'Salvar e ver prévia' }).click();
  await page.getByRole('button', { name: 'Confirmar e ativar' }).click();
  await expect(page.getByText(/Regra ativada/)).toBeVisible();

  expect(api.de('POST /assistente/propostas')[0].corpo.alvo).toBe('financeiro.comissao');

  expect(api.de('POST /regras')[0].corpo).toEqual({
    tipo: 'financeiro.comissao',
    nome: 'Repasse da Ana',
    dados: dadosAna,
    textoOriginal: proposta().textoOriginal,
  });

  expect(api.de('POST /regras/r-nova/ativar')[0].corpo).toEqual({ previaHash: 'hash-1' });
});

test('assistente: Ajustar uma alteração abre a regra certa com os dados novos', async ({
  page,
}) => {
  const novos = { ...dadosAna, calculo: { ...dadosAna.calculo, percentual: 45 } };
  const api = await mockApi(page, {
    turno: proposta({
      acao: 'alterar',
      dados: { dados: novos },
      sugeridos: [],
      previa: {
        texto: 'Ana recebe 45%.',
        exemplo,
        antes: { texto: 'Ana recebe 40%.', exemplo },
      },
      salvar: { metodo: 'PUT', caminho: '/regras/r-ana/rascunho' },
    }),
  });

  await page.goto('/financeiro/comissoes');
  await page.getByRole('textbox', { name: 'Seu pedido' }).fill('muda a Ana para 45%');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByText('Ana recebe 40%.')).toBeVisible();
  await page.getByRole('button', { name: 'Ajustar' }).click();
  await expect(page.getByRole('textbox', { name: 'Percentual (%)' })).toHaveValue('45');
  await expect(page.getByRole('textbox', { name: 'Nome da regra' })).toHaveValue('Comissão da Ana');

  await page.getByRole('dialog').getByRole('button', { name: 'Salvar e ver prévia' }).click();

  await expect(page.getByText('Texto da prévia do back.')).toBeVisible();

  expect(api.de('PUT /regras/r-ana/rascunho')[0].corpo).toEqual({
    nome: 'Comissão da Ana',
    dados: novos,
    textoOriginal: proposta().textoOriginal,
  });
});

test('ir a Cadastros e voltar não apaga a conversa com o assistente', async ({ page }) => {
  const pergunta = 'Você ainda não tem profissional no cadastro. Cadastre primeiro e volte aqui.';

  await mockApi(page, { turno: { situacao: 'pergunta', texto: pergunta } });
  await page.goto('/financeiro/comissoes');
  await page.getByRole('textbox', { name: 'Seu pedido' }).fill('a Carla recebe 40%');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByText(pergunta)).toBeVisible();
  await page.getByRole('tab', { name: 'Cadastros' }).click();
  await expect(page.getByRole('button', { name: 'Nova pessoa' })).toBeVisible();
  await expect(page.getByText(pergunta)).toBeHidden();
  await page.getByRole('tab', { name: 'Regras' }).click();
  await expect(page.getByText(pergunta)).toBeVisible();
});

test('a baixa não fecha durante o envio e avisa quem ficou sem regra', async ({ page }) => {
  await mockApi(page);

  let liberar;
  const espera = new Promise((resolve) => {
    liberar = resolve;
  });

  await page.route('**/api/financeiro/lancamentos/l1/baixas', async (route) => {
    await espera;
    await route.fallback();
  });

  await page.goto('/financeiro/lancamentos?lancamento=l1');
  await page.getByRole('button', { name: 'Registrar baixa' }).click();
  await escolher(page, 'Conta', 'Banco');

  const dialog = page.getByRole('dialog', { name: 'Registrar baixa' });

  await dialog.getByRole('button', { name: 'Registrar baixa' }).click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  liberar();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(/^Bia não tem regra de comissão/)).toBeVisible();
});

test('versões em português; restaurar segue para a prévia', async ({ page }) => {
  await mockApi(page, {});

  await page.route('**/api/regras/r-ana/restaurar', (route) =>
    route.fulfill({ status: 200, json: { ...regraAna, rascunho: dadosAna } }),
  );

  await page.goto('/financeiro/comissoes');
  await page.getByRole('button', { name: 'Ver regra Comissão da Ana' }).click();
  await expect(page.getByText(/Ana recebe 40% do que o cliente paga, depois/)).toBeVisible();
  await page.getByRole('button', { name: 'Versões Comissão da Ana' }).click();
  await expect(page.getByText(/Ana recebe R\$\s50,00 por venda/)).toBeVisible();
  await page.getByRole('button', { name: 'Restaurar' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Restaurar' }).click();
  await expect(page.getByRole('dialog', { name: /Ativar/ })).toBeVisible();
});

test('conta nova: partes têm de somar 100 e o custo é da venda', async ({ page }) => {
  const api = await mockApi(page);

  await page.goto('/financeiro/lancamentos');
  await page.getByRole('button', { name: 'Nova conta a receber' }).click();
  await page.getByRole('textbox', { name: 'Descrição' }).fill('Implante');
  await page.getByRole('textbox', { name: 'Valor (R$)' }).fill('900,00');
  await page.getByLabel('Vencimento', { exact: true }).fill('2027-01-10');
  await page.getByRole('radio', { name: 'Parcelado' }).check();
  await escolher(page, 'Categoria de receita', 'Venda de serviço');
  await escolher(page, 'Quem recebe', 'Ana');
  await escolher(page, 'Adicionar outra pessoa', 'Bia');
  await page.getByRole('textbox', { name: 'Custo da venda inteira (R$)' }).fill('200,00');
  await page.getByRole('button', { name: 'Criar lançamento' }).click();
  await expect(page.getByText('Informe a parte de cada pessoa, maior que zero.')).toBeVisible();
  await page.getByRole('button', { name: 'Dividir igualmente' }).click();
  await page.getByRole('button', { name: 'Criar lançamento' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  expect(api.de('POST /financeiro/lancamentos')[0].corpo.comissao).toEqual({
    profissionais: [
      { id: 'p-ana', parte: 50 },
      { id: 'p-bia', parte: 50 },
    ],
    custoCentavos: 20000,
    convenioId: null,
  });
});

test('com baixa ativa, a comissão fica travada e não vai na edição', async ({ page }) => {
  const api = await mockApi(page, {
    lancamento: { ...conta, abatidoCentavos: 10000, saldoCentavos: 90000, status: 'parcial' },
  });

  await page.goto('/financeiro/lancamentos?lancamento=l1');
  await page.getByRole('button', { name: 'Editar' }).click();
  await expect(page.getByRole('textbox', { name: 'Parte de Ana (%)' })).toBeDisabled();
  await page.getByRole('textbox', { name: 'Descrição' }).fill('Consulta nova');
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByRole('dialog', { name: 'Editar lançamento' })).toHaveCount(0);

  expect(api.de('PATCH /financeiro/lancamentos/l1')[0].corpo).toEqual({
    descricao: 'Consulta nova',
  });
});

test('quem ficou sem regra é avisado na baixa e na conciliação', async ({ page }) => {
  await mockApi(page);
  await page.goto('/financeiro/lancamentos?lancamento=l1');
  await expect(page.getByText('Ana (60%), Bia (40%)')).toBeVisible();
  await page.getByRole('button', { name: 'Registrar baixa' }).click();
  await escolher(page, 'Conta', 'Banco');
  await page.getByRole('dialog').last().getByRole('button', { name: 'Registrar baixa' }).click();
  await expect(page.getByText(/^Bia não tem regra de comissão/)).toBeVisible();
  await page.getByRole('button', { name: 'Entendi' }).click();
  await expect(page.getByText(/^Bia não tem regra de comissão/)).toHaveCount(0);

  await page.goto('/financeiro/conciliacao?conta=banco');
  await page.getByRole('button', { name: /Conciliar com Consulta/ }).click();
  await page.getByRole('button', { name: 'Conciliar', exact: true }).click();
  await expect(page.getByText(/^Bia não tem regra de comissão/)).toBeVisible();
});

test('pendente: contador, conta a pagar e resolver', async ({ page }) => {
  const api = await mockApi(page);

  await page.goto('/financeiro/comissoes?aba=geradas');
  await expect(page.getByRole('tab', { name: /1 pendente/ })).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(3);
  await page.getByRole('button', { name: 'Resolver' }).click();
  await expect(page.getByText(/saldo da conta a pagar continua em aberto/)).toBeVisible();
  await page.getByRole('button', { name: 'Ver a conta a pagar' }).click();
  await expect(page.getByRole('heading', { name: 'Comissão de Ana' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Resolver' }).click();
  await page.getByRole('textbox', { name: 'Como foi acertado' }).fill('Descontado em janeiro');
  await page.getByRole('button', { name: 'Já acertei' }).click();
  await expect(page.getByText('Comissão resolvida.')).toBeVisible();
  await expect(page.getByRole('tab', { name: /pendente/ })).toHaveCount(0);

  expect(api.de('POST /financeiro/comissoes/c1/resolver')[0].corpo).toEqual({
    observacao: 'Descontado em janeiro',
  });
});

test('suporte só lê; OPERADOR não entra', async ({ page }) => {
  await mockApi(page, {
    turno: proposta(),
    user: { impersonacao: { id: 'i1', modo: 'leitura', modulosSensiveis: ['financeiro'] } },
  });

  await page.goto('/financeiro/comissoes');
  await expect(page.getByRole('button', { name: 'Versões Comissão da Ana' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Editar|Nova regra|Arquivar/ })).toHaveCount(0);
  await expect(page.getByText('Descreva o que você quer')).toHaveCount(0);

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await mockApi(page, { user: { role: 'OPERADOR' } });
  await page.goto('/financeiro/comissoes');
  await expect(page).toHaveURL(/\/dashboard/);
});

test('regra de comissão: fechar com algo mudado pede confirmação', async ({ page }) => {
  await mockApi(page);
  await page.goto('/financeiro/comissoes');
  await page.getByRole('button', { name: 'Editar Comissão da Ana' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Editar regra de comissão' });

  await esperarProtecaoDoRascunho(
    page,
    dialogo,
    dialogo.locator('#regra-comissao-nome'),
    'Outro nome',
  );
});
