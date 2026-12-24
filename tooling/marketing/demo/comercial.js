/**
 * @file A parte comercial da demonstração: funis, catálogo, orçamentos, histórico, atividades e
 * acerto da previsão. Formulário, distribuição, pontuação e automações vêm depois, em
 * `comercial-b.js`.
 */
import { consultar, executar, sql } from './banco.js';
import { semearAtividades } from './comercial-atividades.js';
import { ESFRIANDO, MOTIVOS, MOTIVOS_NOVOS } from './comercial-dados.js';
import { esfriar, semearAbertos, semearClientes } from './comercial-historico.js';
import { semearCatalogo, semearMarca, semearOrcamentos } from './comercial-orcamentos.js';
import { semearFotosDaPrevisao } from './comercial-previsao.js';
import { dia, haHoras, util } from './datas.js';

const FUNIS = '/crm/configuracoes/pipelines';
const LISTA_DE_MOTIVOS = '/crm/configuracoes/listas/motivo_perda';

/** As etapas do pós-venda na linguagem da empresa; `null` fica como veio. */
const ETAPAS_DO_POS_VENDA = {
  aguardando: { label: 'Pedido confirmado', color: '#3B82F6', staleDays: 7 },
  em_atendimento: { label: 'Entrega e montagem', color: '#8B5CF6', staleDays: 10 },
  acompanhamento: { label: 'Acompanhamento', color: '#F59E0B', category: 'aberto', staleDays: 30 },
};

async function montarPosVenda({ api: { marcos }, funis }) {
  const rota = `${FUNIS}/${funis.posVenda.id}/status`;
  const ids = Object.fromEntries(funis.posVenda.status.map(({ key, id }) => [key, id]));
  const { acompanhamento, ...existentes } = ETAPAS_DO_POS_VENDA;

  for (const [chave, etapa] of Object.entries(existentes)) {
    await marcos.put(`${rota}/${ids[chave]}`, etapa);
  }

  const { id } = await marcos.post(rota, acompanhamento);
  const { aguardando, em_atendimento: entrega, ...finais } = ids;

  await marcos.put(`${rota}/ordem`, { ids: [aguardando, entrega, id, ...Object.values(finais)] });

  const atuais = await marcos.get(FUNIS);

  return {
    vendas: atuais.find(({ padrao }) => padrao),
    posVenda: atuais.find(({ id: funilId }) => funilId === funis.posVenda.id),
  };
}

/** @returns {Promise<Record<string, string>>} a chave de cada motivo pelo nome */
async function nomearMotivos({ marcos }) {
  const { motivo_perda: motivos } = await marcos.get('/crm/configuracoes/listas');

  for (const { id, key } of motivos.filter((motivo) => MOTIVOS[motivo.key])) {
    await marcos.put(`${LISTA_DE_MOTIVOS}/${id}`, { label: MOTIVOS[key] });
  }

  for (const label of MOTIVOS_NOVOS) {
    await marcos.post(LISTA_DE_MOTIVOS, { label });
  }

  const { motivo_perda: atuais } = await marcos.get('/crm/configuracoes/listas');

  return Object.fromEntries(atuais.map(({ label, key }) => [label, key]));
}

/** Atividade e orçamento mexem na data da pessoa e do negócio: devolve quem as repõe. */
function guardarDatas(tenantId) {
  const leads = consultar(sql`SELECT id, updated_at, ultima_interacao_em
    FROM modulo_crm.leads WHERE tenant_id = ${tenantId}`);
  const negocios = consultar(sql`SELECT id, updated_at FROM modulo_crm.crm_deal
    WHERE tenant_id = ${tenantId}`);

  return () =>
    executar([
      ...leads.map(
        (lead) => sql`UPDATE modulo_crm.leads SET updated_at = ${lead.updated_at},
          ultima_interacao_em = ${lead.ultima_interacao_em} WHERE id = ${lead.id}`,
      ),
      ...negocios.map(
        ({ id, updated_at: quando }) =>
          sql`UPDATE modulo_crm.crm_deal SET updated_at = ${quando} WHERE id = ${id}`,
      ),
    ]);
}

/** Um contato que chegou agora e ainda não tem responsável: bom para mostrar a distribuição. */
async function criarSemDono({ api: { marcos } }) {
  const { id } = await marcos.post('/crm/leads', {
    nome: 'Leonardo Assis',
    email: 'leonardo@exemplo.com.br',
    telefone: '(11) 90000-0190',
    empresa: 'Assis Auto Elétrica',
    cargo: 'Proprietário',
    cidade: 'São Paulo',
    uf: 'SP',
    fonteLead: 'instagram',
    tags: ['Oficina'],
    valor: 7900,
    customFields: { segmento: 'Oficina mecânica', numero_de_funcionarios: 6 },
  });
  const [negocio] = await marcos.get(`/crm/leads/${id}/oportunidades`);

  await marcos.put(`/crm/oportunidades/${negocio.id}`, {
    titulo: 'Carrinho e jogo de ferramentas',
    dataPrevistaFechamento: `${dia(util(32))}T00:00:00.000Z`,
    expectedUpdatedAt: negocio.atualizadaEm,
  });

  const chegou = haHoras(2);

  executar([
    sql`UPDATE modulo_crm.leads SET usuario_responsavel_id = NULL, created_at = ${chegou},
      updated_at = ${chegou}, ultima_interacao_em = ${chegou} WHERE id = ${id}`,
    sql`UPDATE modulo_crm.crm_deal SET owner_id = NULL, created_at = ${chegou},
      updated_at = ${chegou} WHERE id = ${negocio.id}`,
  ]);

  return { id, negocioId: negocio.id, nome: 'Leonardo Assis' };
}

const rotaDoLead = (id) => `/crm/leads/${id}`;
/** O painel do negócio: é nele que ficam os orçamentos. */
const rotaDoPainel = (id, funil) => `/crm/negocios/oportunidades/${id}?pipeline=${funil}`;

/** @param {object} contexto  o que `crm.js` deixou @param {object} uteis */
export async function semear(contexto, uteis) {
  const { api, tenantId } = contexto;
  const funis = await montarPosVenda(contexto);
  const base = { ...contexto, funis };
  const motivos = await nomearMotivos(api);
  const catalogo = await semearCatalogo(api);

  await semearMarca(base);
  esfriar(base);

  const reporDatas = guardarDatas(tenantId);
  const orcamentos = await semearOrcamentos(base, catalogo);

  await semearAtividades(base);
  reporDatas();

  const clientes = await semearClientes(base, motivos);
  const abertos = await semearAbertos(base);
  const semDono = await criarSemDono(base);

  semearFotosDaPrevisao(base);

  const pessoas = { ...contexto.pessoas, ...clientes };
  const negocio = (chave) => ({
    pessoa: chave,
    leadId: pessoas[chave].id,
    negocioId: pessoas[chave].negocioId,
    titulo: pessoas[chave].negocio.titulo,
    rota: rotaDoLead(pessoas[chave].id),
    painel: rotaDoPainel(pessoas[chave].negocioId, funis.vendas.id),
  });

  uteis.comercial = {
    funis: { vendas: funis.vendas.id, posVenda: funis.posVenda.id },
    orcamentos: {
      rascunho: { ...negocio('marina'), orcamentoId: orcamentos.rascunho },
      enviado: {
        ...negocio('ricardo'),
        orcamentoId: orcamentos.enviado,
        versaoAnteriorId: orcamentos.anterior,
      },
      aceito: { ...negocio('fernanda'), orcamentoId: orcamentos.aceito },
    },
    paraArrastar: negocio('thiago'),
    paraGanhar: negocio('tatiane'),
    paraPerder: negocio('cesar'),
    leadCompleto: negocio('ricardo'),
    esfriando: Object.keys(ESFRIANDO).map(negocio),
    semDono: { leadId: semDono.id, negocioId: semDono.negocioId, rota: rotaDoLead(semDono.id) },
    abertosDeClientes: abertos,
  };

  return { funis, pessoas, catalogo, semDono };
}
