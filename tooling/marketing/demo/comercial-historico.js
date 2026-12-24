/**
 * @file O passado comercial: clientes antigos com as compras (e as perdas) de meses atrás, negócios
 * abertos com a previsão espalhada e o que cada venda abriu no pós-venda.
 */
import { consultar, executar, sql } from './banco.js';
import { CLIENTES_ANTIGOS, ESFRIANDO, NEGOCIOS_ABERTOS } from './comercial-dados.js';
import { as, dia, MS_POR_DIA, noMes, util } from './datas.js';

const PRIMEIRO_TELEFONE = 160;
const DIAS_DE_NEGOCIACAO = 16;
const CAMINHO = ['qualificado', 'proposta'];
const FUNIS = '/crm/configuracoes/pipelines';

/** Dias contados de hoje em que a compra fechou: `diaDoMes` negativo já vem em dias. */
const fechouEm = ({ meses, diaDoMes }) =>
  diaDoMes < 0 ? util(diaDoMes, -1) : util(noMes(-meses, diaDoMes));

async function fechar(cliente, id, { motivo }, motivos) {
  for (const status of CAMINHO) {
    await cliente.patch(`/crm/oportunidades/${id}/status`, { status });
  }

  await cliente.patch(`/crm/oportunidades/${id}/status`, {
    status: motivo ? 'perdido' : 'ganho',
    ...(motivo ? { motivoPerda: motivos[motivo] } : {}),
  });
}

async function criarCliente({ api, usuarios }, pessoa, posicao, motivos) {
  const cliente = api[pessoa.responsavel];
  const numero = PRIMEIRO_TELEFONE + posicao;
  const [primeira, ...outras] = pessoa.compras;
  const { id } = await cliente.post('/crm/leads', {
    nome: pessoa.nome,
    email: `${pessoa.chave}@exemplo.com.br`,
    telefone: `(11) 90000-0${numero}`,
    empresa: pessoa.empresa,
    cargo: pessoa.cargo,
    cidade: pessoa.cidade,
    uf: 'SP',
    fonteLead: pessoa.origem,
    tags: pessoa.etiquetas,
    valor: primeira.valor,
    usuarioResponsavelId: usuarios[pessoa.responsavel],
    customFields: { segmento: pessoa.segmento, numero_de_funcionarios: pessoa.funcionarios },
  });
  const [{ id: negocioId, atualizadaEm }] = await cliente.get(`/crm/leads/${id}/oportunidades`);

  await cliente.put(`/crm/oportunidades/${negocioId}`, {
    titulo: primeira.titulo,
    dataPrevistaFechamento: `${dia(fechouEm(primeira))}T00:00:00.000Z`,
    expectedUpdatedAt: atualizadaEm,
  });

  await fechar(cliente, negocioId, primeira, motivos);

  const negocios = [{ ...primeira, id: negocioId }];

  for (const compra of outras) {
    const { id: outroId } = await cliente.post(`/crm/leads/${id}/oportunidades`, {
      titulo: compra.titulo,
      valor: compra.valor,
      dataPrevistaFechamento: `${dia(fechouEm(compra))}T00:00:00.000Z`,
    });

    await fechar(cliente, outroId, compra, motivos);
    negocios.push({ ...compra, id: outroId });
  }

  return {
    ...pessoa,
    ...{ id, negocioId, negocios },
    email: `${pessoa.chave}@exemplo.com.br`,
    telefone: `551190000${String(numero).padStart(4, '0')}`,
  };
}

/** Espalha os eventos que casam com `filtro` entre `inicio` e `fim`, na ordem em que nasceram. */
const espalhar = (
  tabela,
  coluna,
  filtro,
  inicio,
  fim,
) => `UPDATE ${tabela} e SET ${coluna} = p.quando
  FROM (SELECT id, ${sql`${inicio}`}::timestamp + (${sql`${fim}`}::timestamp - ${sql`${inicio}`}::timestamp)
      * (row_number() OVER (ORDER BY ${coluna}, id) - 1) / greatest(count(*) OVER () - 1, 1) AS quando
    FROM ${tabela} WHERE ${filtro}) p WHERE p.id = e.id`;

/** O negócio e o histórico dele no período da história. */
export const contarNegocio = ({ id, leadId, inicio, fim }) => [
  sql`UPDATE modulo_crm.crm_deal SET created_at = ${inicio}, updated_at = ${fim},
    won_at = CASE WHEN won_at IS NOT NULL THEN ${fim}::timestamp END,
    lost_at = CASE WHEN lost_at IS NOT NULL THEN ${fim}::timestamp END WHERE id = ${id}`,
  espalhar('modulo_crm.crm_event', 'occurred_at', sql`entidade_id = ${id}`, inicio, fim),
  espalhar(
    'modulo_crm.crm_lead_event',
    'created_at',
    sql`lead_id = ${leadId} AND detalhes->>'oportunidadeId' = ${id}`,
    inicio,
    fim,
  ),
];

const periodoDa = (compra) => {
  const fim = as(fechouEm(compra), '15:20');

  return { fim, inicio: new Date(fim.getTime() - DIAS_DE_NEGOCIACAO * MS_POR_DIA) };
};

function voltarNoTempo(clientes) {
  executar(
    clientes.flatMap(({ id, conversouHa, negocios }) => {
      const conversa = as(util(-conversouHa, -1), '11:10');
      const { inicio } = periodoDa(negocios[0]);

      return [
        sql`UPDATE modulo_crm.leads SET created_at = ${inicio}, updated_at = ${conversa},
          ultima_interacao_em = ${conversa} WHERE id = ${id}`,
        sql`UPDATE modulo_crm.crm_lead_event SET created_at = ${inicio} WHERE lead_id = ${id}`,
        ...negocios.flatMap((negocio) =>
          contarNegocio({ id: negocio.id, leadId: id, ...periodoDa(negocio) }),
        ),
      ];
    }),
  );
}

const ligarAutomacao = ({ api, funis }, ativa) =>
  api.marcos.put(`${FUNIS}/${funis.posVenda.id}`, {
    automacao: {
      ativa,
      origemId: funis.vendas.id,
      statusInicial: 'aguardando',
      regraDoDono: 'person_owner',
    },
  });

/**
 * Só as vendas recentes abrem pós-venda: as antigas entram com a automação desligada, para o
 * quadro não nascer lotado. No fim, ela fica ligada.
 */
export async function semearClientes(contexto, motivos) {
  const recente = ({ compras }) => compras.some(({ meses }) => meses <= 1);
  const ordenados = CLIENTES_ANTIGOS.map((pessoa, posicao) => ({ pessoa, posicao }));
  const pessoas = {};

  await ligarAutomacao(contexto, false);

  for (const { pessoa, posicao } of ordenados.filter((item) => !recente(item.pessoa))) {
    pessoas[pessoa.chave] = await criarCliente(contexto, pessoa, posicao, motivos);
  }

  await ligarAutomacao(contexto, true);

  for (const { pessoa, posicao } of ordenados.filter((item) => recente(item.pessoa))) {
    pessoas[pessoa.chave] = await criarCliente(contexto, pessoa, posicao, motivos);
  }

  voltarNoTempo(Object.values(pessoas));
  await andarPosVenda(contexto, Object.values(pessoas));

  return pessoas;
}

/** Venda deste mês espera a entrega; a do mês passado já está em acompanhamento. */
async function andarPosVenda({ api, funis }, clientes) {
  const [, , acompanhamento, concluido] = funis.posVenda.status.map(({ key }) => key);
  const vendas = new Map(
    clientes.flatMap((cliente) =>
      cliente.negocios.map((negocio) => [negocio.id, { ...negocio, leadId: cliente.id }]),
    ),
  );
  const abertos = consultar(sql`SELECT id, source_deal_id AS origem FROM modulo_crm.crm_deal
    WHERE pipeline_id = ${funis.posVenda.id}`).filter(({ origem }) => vendas.has(origem));
  const comandos = [];

  for (const { id, origem } of abertos) {
    const { leadId, ...venda } = vendas.get(origem);
    const status = venda.meses > 1 ? concluido : acompanhamento;

    if (venda.meses > 0) {
      await api.marcos.patch(`/crm/oportunidades/${id}/status`, { status });
    }

    const inicio = periodoDa(venda).fim;
    const fim = venda.meses > 0 ? new Date(inicio.getTime() + 9 * MS_POR_DIA) : inicio;

    comandos.push(...contarNegocio({ id, leadId, inicio, fim }));
  }

  executar(comandos);
}

function previsaoDoAberto(previsao) {
  if (!previsao) {
    return undefined;
  }

  const dias = previsao.dias ?? noMes(previsao.meses, previsao.diaDoMes);

  return `${dia(util(dias, dias < 0 ? -1 : 1))}T00:00:00.000Z`;
}

/** Negócios novos de clientes: enchem a previsão até o quarto mês. */
export async function semearAbertos({ api, pessoas }) {
  const comandos = [];
  const abertos = [];

  for (const [
    posicao,
    { pessoa: chave, etapa, previsao, ...negocio },
  ] of NEGOCIOS_ABERTOS.entries()) {
    const pessoa = pessoas[chave];
    const cliente = api[pessoa.responsavel];
    const { id } = await cliente.post(`/crm/leads/${pessoa.id}/oportunidades`, {
      ...negocio,
      ...(previsao ? { dataPrevistaFechamento: previsaoDoAberto(previsao) } : {}),
    });

    for (const status of CAMINHO.slice(0, ['novo', ...CAMINHO].indexOf(etapa))) {
      await cliente.patch(`/crm/oportunidades/${id}/status`, { status });
    }

    abertos.push({ id, pessoa: chave, titulo: negocio.titulo, previsao });

    comandos.push(
      ...contarNegocio({
        ...{ id, leadId: pessoa.id },
        inicio: as(util(-12 - posicao, -1), '10:30'),
        fim: as(util(-1 - (posicao % 4), -1), '15:45'),
      }),
    );
  }

  executar(comandos);

  return abertos;
}

/** Quem parou de responder: a última conversa volta para o dia em que o assunto esfriou. */
export function esfriar({ pessoas }) {
  executar(
    Object.entries(ESFRIANDO).flatMap(([chave, dias]) => {
      const { id, negocioId } = pessoas[chave];
      const quando = as(-dias, '14:20');

      return [
        sql`UPDATE modulo_crm.leads SET ultima_interacao_em = ${quando}, updated_at = ${quando}
          WHERE id = ${id}`,
        sql`UPDATE modulo_crm.crm_deal SET updated_at = ${quando} WHERE id = ${negocioId}`,
        sql`UPDATE modulo_crm.crm_lead_event SET created_at = least(created_at, ${quando}::timestamp)
          WHERE lead_id = ${id}`,
      ];
    }),
  );
}
