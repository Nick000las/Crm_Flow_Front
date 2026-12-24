/** @file O formulário "Qualificação de cliente": publicado, com um link aberto e uma resposta. */
import { consultar, executar, sql } from './banco.js';
import { as, util } from './datas.js';

const URL = '/crm/configuracoes/formularios';
const NOME = 'Qualificação de cliente';
const VALIDADE_DIAS = 30;
const ABERTO = 'thiago';
const RESPONDIDO = 'juliana';

const PRAZOS = ['Esta semana', 'Até 15 dias', 'Até 30 dias', 'Ainda estou pesquisando'];
const PERGUNTA_DO_PRAZO = 'Para quando você precisa?';
const PERGUNTA_DO_ESPACO = 'Conte um pouco sobre o espaço';
const PERGUNTA_DOS_ITENS = 'O que você quer resolver?';
const ITENS = ['Móveis', 'Ferramentas e bancadas', 'EPIs e uniformes', 'Papelaria', 'Limpeza'];

const TERMO =
  'Autorizo a Aurora Distribuidora a usar estes dados para preparar meu orçamento e falar comigo sobre ele. Posso pedir a correção ou a exclusão quando quiser.';

const campo = (campoId, obrigatorio = false) => ({ campoId, obrigatorio, preencher: true });

const secoesDe = (campos) => [
  {
    titulo: 'Sobre você',
    itens: [campo(campos.nome, true), campo(campos.cargo), campo(campos.email)],
  },
  {
    titulo: 'Sobre a empresa',
    itens: [
      campo(campos.empresa, true),
      campo(campos.segmento, true),
      campo(campos.numero_de_funcionarios),
    ],
  },
  {
    titulo: 'O que você precisa',
    itens: [
      {
        pergunta: { rotulo: PERGUNTA_DOS_ITENS, tipo: 'selecao_multipla', opcoes: ITENS },
        obrigatorio: true,
      },
      {
        pergunta: { rotulo: PERGUNTA_DO_PRAZO, tipo: 'selecao', opcoes: PRAZOS },
        obrigatorio: true,
      },
      campo(campos.frequencia_de_compra),
      {
        pergunta: {
          rotulo: PERGUNTA_DO_ESPACO,
          ajuda: 'Tamanho, andar, prazo da obra: o que ajudar no orçamento.',
          tipo: 'texto_longo',
        },
        obrigatorio: false,
      },
    ],
  },
];

/** Os ids das perguntas pelo texto, depois de salvas. */
const perguntasDe = ({ secoes }) =>
  Object.fromEntries(
    secoes
      .flatMap(({ itens }) => itens)
      .filter(({ pergunta }) => pergunta)
      .map(({ pergunta }) => [pergunta.rotulo, pergunta.id]),
  );

async function publicar(marcos, campos) {
  const existente = (await marcos.get(URL)).find(({ nome }) => nome === NOME);

  if (existente) {
    return existente.id;
  }

  const { id } = await marcos.post(URL, {
    nome: NOME,
    descricao: 'Entende a necessidade antes do orçamento.',
    validadeDias: VALIDADE_DIAS,
  });
  const base = {
    secoes: secoesDe(campos),
    introducao: 'Leva dois minutos e ajuda a preparar um orçamento do tamanho certo para você.',
    termo: TERMO,
  };
  const { rascunho } = await marcos.put(`${URL}/${id}`, { rascunho: base });
  const perguntas = perguntasDe(rascunho);
  const secoes = base.secoes.map((secao) => ({
    ...secao,
    itens: secao.itens.map((item) =>
      item.pergunta
        ? { ...item, pergunta: { ...item.pergunta, id: perguntas[item.pergunta.rotulo] } }
        : item,
    ),
  }));

  await marcos.put(`${URL}/${id}`, {
    rascunho: {
      ...base,
      secoes,
      alertas: [
        {
          alvo: { perguntaId: perguntas[PERGUNTA_DO_PRAZO] },
          operador: 'igual',
          valor: PRAZOS[0],
          nivel: 'warning',
          texto: 'Precisa para esta semana: ligue hoje.',
        },
      ],
    },
  });

  await marcos.post(`${URL}/${id}/publicar`, {});

  return id;
}

/** O caminho público que o link carrega, sem o endereço da máquina. */
const caminho = (url) => url.slice(url.indexOf('/f/'));

async function responder({ api, pessoas, publica }, id, campos) {
  const pessoa = pessoas[RESPONDIDO];
  const cliente = api[pessoa.responsavel];
  const rota = `/crm/leads/${pessoa.id}/formularios`;

  if ((await cliente.get(`${rota}/respostas`)).length > 0) {
    return;
  }

  const { rascunho } = await api.marcos.get(`${URL}/${id}`);
  const perguntas = perguntasDe(rascunho);
  const [antes] = consultar(sql`SELECT updated_at, ultima_interacao_em FROM modulo_crm.leads
    WHERE id = ${pessoa.id}`);
  const { url, link } = await cliente.post(`${rota}/${id}/link`, {
    oportunidadeId: pessoa.negocioId,
  });

  await publica('POST', `/public${caminho(url)}/respostas`, {
    respostas: {
      [campos.nome]: pessoa.nome,
      [campos.cargo]: pessoa.cargo,
      [campos.email]: pessoa.email,
      [campos.empresa]: pessoa.empresa,
      [campos.segmento]: pessoa.segmento,
      [campos.numero_de_funcionarios]: pessoa.funcionarios,
      [perguntas[PERGUNTA_DOS_ITENS]]: [ITENS[0], ITENS[3]],
      [perguntas[PERGUNTA_DO_PRAZO]]: PRAZOS[1],
      [perguntas[PERGUNTA_DO_ESPACO]]:
        'Sala de 120 m² no 4º andar, com 14 posições e uma mesa de reunião. A obra termina no fim do mês.',
    },
    aceite: true,
    preenchidoPor: 'titular',
  });

  const enviado = as(util(-3, -1), '09:40');
  const respondido = as(util(-2, -1), '11:25');

  executar([
    sql`UPDATE modulo_crm.crm_form_link SET created_at = ${enviado}, opened_at = ${respondido},
      submitted_at = ${respondido} WHERE id = ${link.id}`,
    sql`UPDATE modulo_crm.crm_form_submission SET submitted_at = ${respondido},
      consent_accepted_at = ${respondido} WHERE link_id = ${link.id}`,
    sql`UPDATE modulo_crm.leads SET updated_at = ${antes.updated_at},
      ultima_interacao_em = ${antes.ultima_interacao_em} WHERE id = ${pessoa.id}`,
  ]);
}

/** @param {object} contexto @param {Record<string, string>} campos  o id de cada campo pela chave */
export async function semearFormulario(contexto, campos) {
  const { api, pessoas } = contexto;
  const id = await publicar(api.marcos, campos);
  const aberto = pessoas[ABERTO];

  await responder(contexto, id, campos);

  const { url } = await api[aberto.responsavel].post(
    `/crm/leads/${aberto.id}/formularios/${id}/link`,
    { oportunidadeId: aberto.negocioId },
  );

  return {
    qualificacao: { id, rota: '/crm/formularios' },
    aberto: { pessoa: ABERTO, leadId: aberto.id, url, rota: caminho(url) },
    respondido: { pessoa: RESPONDIDO, leadId: pessoas[RESPONDIDO].id },
  };
}
