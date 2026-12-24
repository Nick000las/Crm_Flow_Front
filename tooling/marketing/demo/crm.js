/**
 * @file Semeia a base do CRM: funil, listas, campos, pessoas e negócios. Os outros arquivos da
 * semeadura partem do que este deixa no contexto (`pessoas`, `negocios`, `funis`, `campos`).
 */
import { consultar, executar, sql } from './banco.js';
import { ETIQUETAS, NEGOCIOS_EXTRAS, PESSOAS, SEGMENTOS } from './crm-dados.js';
import { as, dia, util } from './datas.js';

const PRIMEIRO_TELEFONE = 101;
const ABERTAS = ['novo', 'qualificado', 'proposta', 'negociacao', 'fechamento'];

const ETAPAS = {
  novo: { label: 'Novo contato', color: '#3B82F6', staleDays: 3 },
  qualificado: { label: 'Qualificação', color: '#6366F1', staleDays: 5 },
  proposta: { label: 'Proposta enviada', color: '#8B5CF6', staleDays: 7 },
  negociacao: {
    ...{ label: 'Negociação', color: '#F59E0B', category: 'aberto' },
    ...{ probabilidadePadrao: 75, staleDays: 7 },
  },
  fechamento: {
    ...{ label: 'Fechamento', color: '#F97316', category: 'aberto' },
    ...{ probabilidadePadrao: 90, staleDays: 5 },
  },
};

const CAMPOS = [
  { label: 'Segmento', tipo: 'selecao', opcoes: SEGMENTOS },
  { label: 'Número de funcionários', tipo: 'numero' },
  {
    label: 'Frequência de compra',
    tipo: 'selecao',
    opcoes: ['Mensal', 'Trimestral', 'Semestral', 'Sob demanda'],
  },
  { label: 'Renovação do contrato', tipo: 'data' },
  { label: 'Precisa de montagem', tipo: 'booleano' },
];

const VISIVEIS = ['empresa', 'cargo', 'cidade', 'uf', 'cnpj', 'leadScore', 'proximoFollowup'];

async function montarFunil({ api }) {
  const base = '/crm/configuracoes/pipelines';
  const vendas = (await api.marcos.get(base)).find(({ padrao }) => padrao);
  const rota = `${base}/${vendas.id}/status`;
  const daChave = Object.fromEntries(vendas.status.map((etapa) => [etapa.key, etapa]));

  await api.marcos.delete(`${rota}/${daChave.em_contato.id}`);

  for (const [chave, etapa] of Object.entries(ETAPAS)) {
    if (daChave[chave]) {
      await api.marcos.put(`${rota}/${daChave[chave].id}`, etapa);
    } else {
      daChave[chave] = await api.marcos.post(rota, etapa);
    }
  }

  await api.marcos.put(`${rota}/ordem`, {
    ids: [...ABERTAS, 'ganho', 'perdido'].map((chave) => daChave[chave].id),
  });

  const funis = await api.marcos.get(base);

  return {
    vendas: funis.find(({ padrao }) => padrao),
    posVenda: funis.find(({ tipo }) => tipo === 'service'),
  };
}

async function montarListasECampos({ api }) {
  await api.marcos.post('/crm/configuracoes/listas/fonte_lead', { label: 'Evento' });

  for (const [label, color] of Object.entries(ETIQUETAS)) {
    await api.marcos.post('/crm/configuracoes/listas/tag', { label, color });
  }

  for (const [ordem, campo] of CAMPOS.entries()) {
    await api.marcos.post('/crm/field-definitions', { ...campo, obrigatorio: false, ordem });
  }

  for (const { id, systemKey } of await api.marcos.get('/crm/configuracoes/campos')) {
    if (VISIVEIS.includes(systemKey)) {
      await api.marcos.put(`/crm/configuracoes/campos/${id}`, {
        visibilidade: { create_form: systemKey !== 'leadScore', detail: true, filter: true },
      });
    }
  }

  const campos = await api.marcos.get('/crm/configuracoes/campos');

  return Object.fromEntries(campos.map(({ chave, id }) => [chave, id]));
}

/** Anda o negócio etapa a etapa, como a equipe faria: cada passo entra no histórico. */
async function andar(cliente, id, { etapa, motivo }) {
  const ate = ABERTAS.includes(etapa) ? ABERTAS.indexOf(etapa) : ABERTAS.length - 1;

  for (const status of ABERTAS.slice(1, ate + 1)) {
    await cliente.patch(`/crm/oportunidades/${id}/status`, { status });
  }

  if (!ABERTAS.includes(etapa)) {
    await cliente.patch(`/crm/oportunidades/${id}/status`, { status: etapa, motivoPerda: motivo });
  }
}

const previsaoDe = ({ previsao }) => `${dia(util(previsao))}T00:00:00.000Z`;

async function criarPessoa({ api, usuarios }, pessoa, posicao) {
  const cliente = api[pessoa.responsavel];
  const { id } = await cliente.post('/crm/leads', {
    nome: pessoa.nome,
    email: `${pessoa.chave}@exemplo.com.br`,
    telefone: `(11) 90000-0${PRIMEIRO_TELEFONE + posicao}`,
    empresa: pessoa.empresa,
    cargo: pessoa.cargo,
    cidade: pessoa.cidade,
    uf: pessoa.uf,
    fonteLead: pessoa.origem,
    tags: pessoa.etiquetas,
    valor: pessoa.negocio.valor,
    usuarioResponsavelId: usuarios[pessoa.responsavel],
    customFields: {
      segmento: pessoa.segmento,
      numero_de_funcionarios: pessoa.funcionarios,
      frequencia_de_compra: CAMPOS[2].opcoes[posicao % CAMPOS[2].opcoes.length],
      precisa_de_montagem: pessoa.etiquetas.includes('Escritório'),
    },
  });
  const [{ id: negocioId, atualizadaEm }] = await cliente.get(`/crm/leads/${id}/oportunidades`);

  await cliente.put(`/crm/oportunidades/${negocioId}`, {
    titulo: pessoa.negocio.titulo,
    dataPrevistaFechamento: previsaoDe(pessoa.negocio),
    expectedUpdatedAt: atualizadaEm,
  });

  await andar(cliente, negocioId, pessoa.negocio);

  return {
    ...pessoa,
    id,
    negocioId,
    telefone: `551190000${String(PRIMEIRO_TELEFONE + posicao).padStart(4, '0')}`,
    email: `${pessoa.chave}@exemplo.com.br`,
  };
}

/** Espalha os eventos da pessoa entre a criação e a última conversa, na ordem em que nasceram. */
function envelhecer(tabela, coluna, data, inicio, fim) {
  return `UPDATE ${tabela} e SET ${data} = p.quando
    FROM (SELECT id, ${sql`${inicio}`}::timestamp + (${sql`${fim}`}::timestamp - ${sql`${inicio}`}::timestamp)
        * (row_number() OVER (ORDER BY ${data}, id) - 1) / greatest(count(*) OVER () - 1, 1) AS quando
      FROM ${tabela} WHERE ${coluna}) p WHERE p.id = e.id`;
}

function datasDoNegocio({ id, etapa, inicio, fim }) {
  return [
    sql`UPDATE modulo_crm.crm_deal SET created_at = ${inicio}, updated_at = ${fim},
      won_at = CASE WHEN won_at IS NOT NULL THEN ${fim}::timestamp END,
      lost_at = CASE WHEN lost_at IS NOT NULL THEN ${fim}::timestamp END WHERE id = ${id}`,
    envelhecer('modulo_crm.crm_event', sql`entidade_id = ${id}`, 'occurred_at', inicio, fim),
    ...(etapa === 'ganho'
      ? [
          sql`UPDATE modulo_crm.crm_deal SET created_at = ${fim}, updated_at = ${fim}
            WHERE source_deal_id = ${id}`,
        ]
      : []),
  ];
}

/** Põe cada pessoa e negócio na data da história: a API só grava o agora. */
function voltarNoTempo(pessoas, extras) {
  executar(
    pessoas.flatMap((pessoa) => {
      const inicio = as(util(-pessoa.criadaHa, -1), '09:20');
      const agora = new Date();
      const conversa = as(-pessoa.conversouHa, '15:40');
      const ultima = conversa < agora ? conversa : agora;
      const { etapa, fechouHa } = pessoa.negocio;
      const fim = fechouHa === undefined ? ultima : as(-fechouHa, '16:10');
      const comeco = inicio < fim ? inicio : new Date(fim.getTime() - 60_000);

      return [
        sql`UPDATE modulo_crm.leads SET created_at = ${comeco}, updated_at = ${ultima},
          ultima_interacao_em = ${ultima} WHERE id = ${pessoa.id}`,
        ...datasDoNegocio({ id: pessoa.negocioId, etapa, inicio: comeco, fim }),
        envelhecer(
          'modulo_crm.crm_lead_event',
          sql`lead_id = ${pessoa.id}`,
          'created_at',
          comeco,
          fim,
        ),
      ];
    }),
  );

  executar(
    extras.flatMap(({ negocioId: id, etapa, fechouHa, pessoa }) => {
      const fim = fechouHa === undefined ? as(-1, '11:00') : as(-fechouHa, '14:30');

      return [
        ...datasDoNegocio({ id, etapa, inicio: new Date(fim.getTime() - 9 * 86_400_000), fim }),
        sql`UPDATE modulo_crm.crm_lead_event SET created_at = ${fim}
          WHERE lead_id = ${pessoa.id} AND created_at > now() - interval '5 minutes'
            AND detalhes->>'oportunidadeId' = ${id}`,
      ];
    }),
  );
}

/** Pós-venda: os antigos já terminaram, os recentes estão em andamento. */
async function andarPosVenda({ api, funis }) {
  const linhas = consultar(`SELECT d.id, d.created_at < now() - interval '30 days' AS antigo,
      row_number() OVER (ORDER BY d.created_at DESC) AS posicao, d.created_at AS criado
    FROM modulo_crm.crm_deal d WHERE d.pipeline_id = '${funis.posVenda.id}'`);
  const [aguardando, emAtendimento, concluido] = funis.posVenda.status.map(({ key }) => key);

  for (const { id, antigo, posicao } of linhas) {
    const status = antigo ? concluido : posicao > 3 ? emAtendimento : aguardando;

    if (status !== aguardando) {
      await api.marcos.patch(`/crm/oportunidades/${id}/status`, { status });
    }
  }

  executar(
    linhas.map(
      ({ id, criado }) => sql`UPDATE modulo_crm.crm_deal SET updated_at = created_at,
        won_at = CASE WHEN won_at IS NOT NULL THEN ${criado}::timestamp + interval '12 days' END
        WHERE id = ${id}`,
    ),
  );
}

/** @param {{ api: Record<string, any>, usuarios: Record<string, string> }} contexto */
export async function semearCrm(contexto) {
  const funis = await montarFunil(contexto);
  const campos = await montarListasECampos(contexto);
  const pessoas = {};

  for (const [posicao, pessoa] of PESSOAS.entries()) {
    pessoas[pessoa.chave] = await criarPessoa(contexto, pessoa, posicao);
  }

  const extras = [];

  for (const { pessoa: chave, ...negocio } of NEGOCIOS_EXTRAS) {
    const pessoa = pessoas[chave];
    const cliente = contexto.api[pessoa.responsavel];
    const { id } = await cliente.post(`/crm/leads/${pessoa.id}/oportunidades`, {
      titulo: negocio.titulo,
      valor: negocio.valor,
      dataPrevistaFechamento: previsaoDe(negocio),
    });

    await andar(cliente, id, negocio);
    extras.push({ ...negocio, pessoa, negocioId: id });
  }

  voltarNoTempo(Object.values(pessoas), extras);
  await andarPosVenda({ ...contexto, funis });

  return { funis, campos, pessoas, extras };
}
