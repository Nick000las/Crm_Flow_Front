/**
 * @file A gestão do comercial: formulário, distribuição, permissões, regra de campo, pontuação,
 * visões, automações, duplicidade e CNPJ. Roda depois de `comercial.js`, também sobre uma empresa já
 * em uso (`DEMO_CONTINUAR=1`): o que já existe com o mesmo nome fica como está.
 */
import { randomUUID } from 'node:crypto';
import process from 'node:process';
import { setTimeout as esperar } from 'node:timers/promises';

import { consultar, executar, sql } from './banco.js';
import { semearFormulario } from './comercial-formulario.js';
import { dia, noMes } from './datas.js';

/** Nestas empresas a equipe de gravação cria a configuração em cena: nada daqui pode aparecer. */
const EQUIPES_SEM_CONFIGURACAO = ['e3', 'e4'];

const CONFIG = '/crm/configuracoes';
const ESPERA_DOS_EVENTOS_MS = 30_000;

const FORMAS_DE_PAGAMENTO = ['Pix', 'Boleto em 30 dias', 'Boleto em 30 e 60 dias', 'Cartão'];
const CAMPO_DE_PAGAMENTO = { label: 'Forma de pagamento', chave: 'forma_de_pagamento' };

const OFICINAS = ['Oficina mecânica', 'Indústria', 'Construção', 'Logística'];
const ESCRITORIOS = ['Escritório', 'Saúde', 'Educação', 'Varejo', 'Hotelaria', 'Serviços'];
const QUEM_DECIDE = [
  'Proprietário',
  'Proprietária',
  'Sócio',
  'Sócia',
  'Diretor',
  'Diretora',
  'CEO',
];

/** Fichas completadas: o CNPJ sai de uma raiz inventada, da faixa 99 milhões. */
const FICHAS = {
  ricardo: { raiz: '99810114', renovacao: { meses: 1, diaDoMes: 20 } },
  gustavo: { raiz: '99810120', renovacao: { meses: 2, diaDoMes: 10 } },
  fernanda: { raiz: '99810125', pagamento: FORMAS_DE_PAGAMENTO[2] },
  rodrigo: { raiz: '99810126', pagamento: FORMAS_DE_PAGAMENTO[1] },
  tatiane: { raiz: '99810127', pagamento: FORMAS_DE_PAGAMENTO[2] },
  andre: { raiz: '99810128', pagamento: FORMAS_DE_PAGAMENTO[3] },
};

/** A empresa que a lupa do CNPJ encontra: a do lead que chegou sem dono. */
const NA_RECEITA = {
  raiz: '99810190',
  dados: {
    razaoSocial: 'Assis Auto Elétrica Ltda',
    nomeFantasia: 'Assis Auto Elétrica',
    situacao: 'ATIVA',
    cnae: '4520003 - Serviços de manutenção e reparação elétrica de veículos automotores',
    logradouro: 'Rua Exemplo',
    numero: '190',
    bairro: 'Centro',
    municipio: 'São Paulo',
    uf: 'SP',
    dataAbertura: '2019-03-11',
  },
};

function digito(numeros) {
  const soma = [...numeros]
    .reverse()
    .reduce((total, numero, posicao) => total + Number(numero) * ((posicao % 8) + 2), 0);
  const resto = soma % 11;

  return resto < 2 ? 0 : 11 - resto;
}

/** CNPJ com dígitos válidos a partir de uma raiz de 8 números. */
function cnpjDe(raiz) {
  const base = `${raiz}0001`;
  const primeiro = digito(base);

  return `${base}${primeiro}${digito(`${base}${primeiro}`)}`;
}

/** Roda `tarefa` e devolve às pessoas a data de antes; o que entrou no histórico também recua. */
async function semMexerNasDatas(ids, tarefa) {
  const lista = ids.map((id) => `'${id}'`).join(', ');
  const antes = consultar(`SELECT id, updated_at, ultima_interacao_em, now()::timestamp AS agora
    FROM modulo_crm.leads WHERE id IN (${lista})`);

  await tarefa();

  executar(
    antes.flatMap(({ id, updated_at: alterada, ultima_interacao_em: conversa, agora }) => [
      sql`UPDATE modulo_crm.leads SET updated_at = ${alterada}, ultima_interacao_em = ${conversa}
        WHERE id = ${id}`,
      sql`UPDATE modulo_crm.crm_lead_event SET created_at = coalesce(${conversa}, ${alterada})::timestamp
        WHERE lead_id = ${id} AND tipo = 'atualizado' AND created_at >= ${agora}`,
    ]),
  );
}

async function criarCampoDePagamento(marcos) {
  const campos = await marcos.get(`${CONFIG}/campos`);

  if (!campos.some(({ chave }) => chave === CAMPO_DE_PAGAMENTO.chave)) {
    await marcos.post('/crm/field-definitions', {
      label: CAMPO_DE_PAGAMENTO.label,
      tipo: 'selecao',
      opcoes: FORMAS_DE_PAGAMENTO,
      obrigatorio: false,
      ordem: 5,
    });
  }

  const atuais = await marcos.get(`${CONFIG}/campos`);

  return Object.fromEntries(atuais.map(({ chave, id }) => [chave, id]));
}

/** Só preenche o que está vazio. */
async function completarFichas({ api: { marcos }, pessoas }) {
  await semMexerNasDatas(
    Object.keys(FICHAS).map((chave) => pessoas[chave].id),
    async () => {
      for (const [chave, { raiz, renovacao, pagamento }] of Object.entries(FICHAS)) {
        const rota = `/crm/leads/${pessoas[chave].id}`;
        const lead = await marcos.get(rota);
        const proprios = lead.customFields ?? {};
        const novos = {
          ...(renovacao && !proprios.renovacao_do_contrato
            ? { renovacao_do_contrato: dia(noMes(renovacao.meses, renovacao.diaDoMes)) }
            : {}),
          ...(pagamento && !proprios.forma_de_pagamento ? { forma_de_pagamento: pagamento } : {}),
        };

        if (!lead.cnpj || Object.keys(novos).length > 0) {
          await marcos.put(rota, {
            ...(lead.cnpj ? {} : { cnpj: cnpjDe(raiz) }),
            customFields: novos,
          });
        }
      }
    },
  );
}

async function distribuir({ api: { marcos }, usuarios }, campos) {
  const url = `${CONFIG}/distribuicao`;
  const nome = 'Equipe de escritórios';
  let atual = await marcos.get(url);

  if (!atual.grupos.some((grupo) => grupo.nome === nome)) {
    await marcos.post(`${url}/grupos`, { nome, membros: [usuarios.camila, usuarios.bianca] });
    atual = await marcos.get(url);
  }

  const grupo = atual.grupos.find((item) => item.nome === nome);
  const regra = (titulo, segmentos, destino) => ({
    nome: titulo,
    ativo: true,
    condicoes: [{ campoId: campos.segmento, operador: 'e_um_dos', valor: segmentos }],
    destino,
  });
  const minhas = [
    regra('Oficinas e indústrias', OFICINAS, { tipo: 'usuario', id: usuarios.rafael }),
    regra('Escritórios, clínicas e escolas', ESCRITORIOS, { tipo: 'grupo', id: grupo.id }),
  ];
  const existentes = atual.regras.map(({ id, nome: titulo, ativo, condicoes, destino }) => ({
    ...{ id, nome: titulo, ativo },
    condicoes: condicoes.map(({ campoId, operador, valor }) => ({ campoId, operador, valor })),
    destino: { tipo: destino.tipo, id: destino.id },
  }));

  await marcos.put(url, {
    ativo: true,
    fallback: atual.fallback,
    regras: [
      ...existentes,
      ...minhas.filter((nova) => !existentes.some((antiga) => antiga.nome === nova.nome)),
    ],
  });
}

async function restringir({ marcos }, campos) {
  const url = `${CONFIG}/permissoes`;
  const { campos: matriz } = await marcos.get(url);
  const atuais = Object.fromEntries(
    matriz
      .filter(({ acessos }) => acessos.OPERADOR !== 'edit')
      .map(({ id, acessos }) => [id, acessos.OPERADOR]),
  );

  await marcos.put(url, {
    OPERADOR: { [campos.leadScore]: 'view', [campos.cnpj]: 'hidden', ...atuais },
  });
}

/** Ao entrar em Fechamento, a etapa pede a forma de pagamento. */
async function exigirPagamento({ marcos }, campos) {
  const campoId = campos[CAMPO_DE_PAGAMENTO.chave];
  const regras = await marcos.get(`${CONFIG}/regras`);

  if (!regras.some(({ alvo }) => alvo.id === campoId)) {
    await marcos.post(`${CONFIG}/regras`, {
      kind: 'required_from_status',
      campoId,
      condicao: { status: ['fechamento'] },
      ativo: true,
    });
  }
}

async function ate(pronto) {
  const limite = Date.now() + ESPERA_DOS_EVENTOS_MS;

  while (!pronto() && Date.now() < limite) {
    await esperar(500);
  }
}

async function pontuar({ api: { marcos }, tenantId }, campos) {
  const url = `${CONFIG}/score`;
  const atual = await marcos.get(url);
  const regra = (nome, pontos, chave, operador, valor) => ({
    ...{ nome, pontos, ativo: true },
    condicoes: [{ campoId: campos[chave], operador, valor }],
  });
  const minhas = [
    regra('Veio por indicação', 25, 'fonteLead', 'igual', 'indicacao'),
    regra('Chamou no WhatsApp', 15, 'fonteLead', 'igual', 'whatsapp'),
    regra('Fala com quem decide', 20, 'cargo', 'e_um_dos', QUEM_DECIDE),
    regra('Empresa com 40 pessoas ou mais', 25, 'numero_de_funcionarios', 'entre', { de: 40 }),
    regra('Negócio acima de R$ 30 mil', 20, 'valor', 'entre', { de: 30_000 }),
    regra('Compra todo mês', 15, 'frequencia_de_compra', 'igual', 'Mensal'),
    regra('Só compra sob demanda', -10, 'frequencia_de_compra', 'igual', 'Sob demanda'),
  ];
  const existentes = atual.regras.map(({ nome, ativo, pontos, condicoes }) => ({
    ...{ nome, ativo, pontos },
    condicoes: condicoes.map(({ campoId, operador, valor }) => ({ campoId, operador, valor })),
  }));

  await marcos.put(url, {
    regras: [
      ...existentes,
      ...minhas.filter((nova) => !existentes.some((antiga) => antiga.nome === nova.nome)),
    ],
    faixas: atual.faixasConfiguradas
      ? atual.faixas.map(({ chave, rotulo, minimo, maximo, cor }) => ({
          ...{ chave, rotulo, minimo, maximo, cor },
        }))
      : [
          { chave: 'frio', rotulo: 'Começando', minimo: null, maximo: 29, cor: '#64748B' },
          { chave: 'morno', rotulo: 'Bom perfil', minimo: 30, maximo: 59, cor: '#F59E0B' },
          { chave: 'quente', rotulo: 'Prioridade', minimo: 60, maximo: null, cor: '#16A34A' },
        ],
  });

  // O recálculo vai para a fila: sem esperar, a demonstração guardaria leads sem pontos.
  await ate(
    () =>
      consultar(sql`SELECT count(*)::int AS faltam FROM modulo_crm.leads
        WHERE tenant_id = ${tenantId} AND lead_score IS NULL`)[0].faltam === 0,
  );
}

async function salvarVisoes({ api, usuarios }) {
  const visoes = [
    ['marcos', 'Clientes VIP', { filtros: [{ chave: 'tags', operador: 'contem', valor: 'VIP' }] }],
    ['marcos', 'Em aberto acima de R$ 40 mil', { valorMin: 40_000, cicloDeVida: ['oportunidade'] }],
    [
      'marcos',
      'Oficinas do Rafael',
      {
        usuarioResponsavelId: usuarios.rafael,
        filtros: [{ chave: 'segmento', operador: 'igual', valor: 'Oficina mecânica' }],
      },
    ],
    [
      'camila',
      'Minhas indicações',
      {
        usuarioResponsavelId: usuarios.camila,
        filtros: [{ chave: 'fonteLead', operador: 'igual', valor: 'indicacao' }],
      },
    ],
  ];

  for (const [quem, nome, filtros] of visoes) {
    const salvas = await api[quem].get('/crm/filter-views');

    if (!salvas.some((visao) => visao.nome === nome)) {
      await api[quem].post('/crm/filter-views', { nome, filtros: { filtros: [], ...filtros } });
    }
  }
}

/**
 * Espera o motor ler tudo o que a semeadura gerou: ligado antes, criaria tarefa para cada venda.
 * A posição dele é o par (txid, seq); o seq volta a zero quando não há evento novo.
 */
const eventosLidos = (tenantId) =>
  ate(
    () =>
      consultar(sql`SELECT NOT EXISTS (SELECT 1 FROM modulo_crm.crm_event e
          WHERE e.tenant_id = ${tenantId}
          AND e.tipo IN ('deal.created', 'deal.status_changed', 'deal.won', 'deal.lost')
          AND (e.txid, e.seq) > (
            SELECT coalesce(c.ultimo_txid, k.inicio_txid), coalesce(c.ultimo_seq, 0)
            FROM evento_consumidor k LEFT JOIN evento_cursor c
              ON c.consumidor = k.nome AND c.tenant_id = ${tenantId}
            WHERE k.nome = 'automacoes_etapas')) AS lidos`)[0].lidos,
  );

async function automatizar({ api: { marcos }, funis, tenantId }, campos) {
  const pipelineId = funis.vendas.id;
  const { gatilhos } = await marcos.get(`/automacoes/gatilhos?pipelineId=${pipelineId}`);
  const gatilho = (nome, resto, titulo, prazoEmDias) => ({
    ...{ id: randomUUID(), pipelineId, nome, ativo: true },
    ...resto,
    acoes: [{ tipo: 'criar_tarefa', autonomia: 'autonomo', titulo, prazoEmDias }],
  });
  const minhas = [
    gatilho(
      'Retorno da proposta',
      { etapa: 'proposta', quando: 'entrou_na_etapa' },
      'Ligar para saber o que achou da proposta',
      2,
    ),
    gatilho(
      'Depois da entrega',
      { etapa: 'ganho', quando: 'ganho', espera: { quantidade: 7, unidade: 'dias' } },
      'Perguntar como foi a entrega',
      1,
    ),
    gatilho(
      'Renovação chegando',
      {
        quando: 'data_do_campo',
        campo: campos.renovacao_do_contrato,
        direcao: 'antes',
        espera: { quantidade: 30, unidade: 'dias' },
      },
      'Preparar a proposta de renovação',
      3,
    ),
  ];
  const novas = minhas.filter(({ nome }) => !gatilhos.some((antigo) => antigo.nome === nome));

  if (novas.length > 0) {
    await eventosLidos(tenantId);

    await marcos.put(`/automacoes/funis/${pipelineId}/gatilhos`, {
      gatilhos: [...gatilhos, ...novas],
    });
  }
}

/**
 * O endereço da consulta (BrasilAPI) é fixo no back e a rede da demonstração é fechada. O back lê
 * antes o próprio cache, válido por 30 dias: a empresa fictícia entra por ele.
 */
async function prepararCnpj({ marcos }) {
  const { ativo, modo, sobrescrever, mapeamento } = await marcos.get(`${CONFIG}/cnpj`);
  const cnpj = cnpjDe(NA_RECEITA.raiz);

  await marcos.put(`${CONFIG}/cnpj`, { ativo, modo, sobrescrever, mapeamento });

  executar([
    sql`INSERT INTO modulo_crm.crm_cnpj_cache (cnpj, status, dados, provedor, consultado_em)
      VALUES (${cnpj}, 'ok', ${NA_RECEITA.dados}, 'brasilapi', now())
      ON CONFLICT (cnpj) DO UPDATE SET consultado_em = now(), dados = EXCLUDED.dados`,
  ]);

  return { cnpj, razaoSocial: NA_RECEITA.dados.razaoSocial };
}

const avisarDuplicidade = ({ marcos }) =>
  marcos.put(`${CONFIG}/duplicidade`, {
    regras: ['email', 'telefone', 'cnpj'].map((campo) => ({ campo, acao: 'warn', ativo: true })),
  });

/** @param {object} contexto  com o que `comercial.js` deixou @param {object} uteis */
export async function semear(contexto, uteis) {
  if (EQUIPES_SEM_CONFIGURACAO.includes(process.env.DEMO_EQUIPE)) {
    console.log(`configuracoes: ${process.env.DEMO_EQUIPE} fica de fora, a equipe cria em cena`);

    return {};
  }

  const { api } = contexto;
  const campos = await criarCampoDePagamento(api.marcos);

  uteis.formularios = await semearFormulario(contexto, campos);
  await distribuir(contexto, campos);
  await completarFichas(contexto);
  await restringir(api, campos);
  await exigirPagamento(api, campos);
  await pontuar(contexto, campos);
  await salvarVisoes(contexto);
  await avisarDuplicidade(api);

  const { id, negocioId } = contexto.pessoas.beatriz;

  uteis.configuracoes = {
    cnpj: await prepararCnpj(api),
    pedeCampoAoMover: {
      ...{ pessoa: 'beatriz', leadId: id, negocioId },
      ...{ de: 'negociacao', para: 'fechamento', campo: CAMPO_DE_PAGAMENTO.label },
    },
    rotas: Object.fromEntries(
      ['distribuicao', 'pontuacao', 'permissoes', 'regras', 'duplicidade', 'enriquecimento'].map(
        (secao) => [secao, `${CONFIG}/${secao}`],
      ),
    ),
  };

  await automatizar(contexto, campos);

  return { campos };
}
