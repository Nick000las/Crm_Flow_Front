/**
 * @file Corpo do PUT: só os status que mudaram, `null` para desligar. `null` quando nada mudou.
 * Status fechado nunca vai (o back daria 400).
 */
import { CATEGORIAS_STATUS, INATIVIDADE } from '../constants.js';

const MS_POR_DIA = 24 * 60 * 60 * 1000;
const INTEIRO = /^\d+$/;

/**
 * Lead esfriando (flag `crm.inatividade`). Quem decide se o lead esfria é o
 * back (`esfriando_desde`); aqui só a apresentação e a configuração por status.
 *
 * @typedef {{
 *   id: string,
 *   key: string,
 *   label: string,
 *   color: string | null,
 *   category: string,
 *   ativo: boolean,
 *   dias: number | null,
 * }} StatusInatividade  `dias: null` = desligado
 * @typedef {{ ligado: boolean, dias: string }} ValorInatividade  `dias` como digitado
 */

/**
 * O filtro que vai para a busca. Sem a flag, `esfriando` sai (o back daria
 * 403): um link ou view antiga não quebra a lista.
 *
 * @param {import('./filtro.js').FiltroAplicado} filtro
 * @param {boolean} comInatividade
 */
export function filtroDaBusca(filtro, comInatividade) {
  if (comInatividade || !filtro.esfriando) {
    return filtro;
  }

  return Object.fromEntries(Object.entries(filtro).filter(([chave]) => chave !== 'esfriando'));
}

/**
 * Dias inteiros desde que o lead começou a esfriar (para baixo: 30h é 1 dia).
 * `null` sem data válida.
 *
 * @param {string | null | undefined} esfriandoDesde ISO
 * @param {Date} [agora]
 */
export function diasEsfriando(esfriandoDesde, agora = new Date()) {
  const instante = esfriandoDesde ? Date.parse(esfriandoDesde) : Number.NaN;

  if (Number.isNaN(instante)) {
    return null;
  }

  return Math.max(0, Math.floor((agora.getTime() - instante) / MS_POR_DIA));
}

/** "Esfriando há 3 dias" — o selo da tabela e do drawer. Vazio sem data. */
export function textoEsfriando(esfriandoDesde, agora) {
  const dias = diasEsfriando(esfriandoDesde, agora);

  if (dias === null) {
    return '';
  }

  if (dias === 0) {
    return 'Esfriando desde hoje';
  }

  return `Esfriando há ${dias} ${dias === 1 ? 'dia' : 'dias'}`;
}

/** Só status de categoria aberta esfria; ganho e perdido ficam travados. */
export function statusEsfria(status) {
  return status.category === CATEGORIAS_STATUS.ABERTO;
}

/**
 * @param {StatusInatividade[]} lista
 * @returns {Record<string, ValorInatividade>}
 */
export function valoresDaInatividade(lista) {
  return Object.fromEntries(
    lista.map(({ key, dias }) => [
      key,
      { ligado: dias !== null, dias: dias === null ? '' : String(dias) },
    ]),
  );
}

/**
 * Ligar um status sem dias sugere o padrão; desligar guarda o número digitado
 * (religar volta a ele).
 *
 * @param {ValorInatividade} atual
 * @param {boolean} ligado
 * @returns {ValorInatividade}
 */
export function alternarStatus(atual, ligado) {
  return {
    ligado,
    dias: ligado && atual.dias === '' ? String(INATIVIDADE.DIAS_PADRAO) : atual.dias,
  };
}

/** @param {string} texto */
function lerDias(texto) {
  const limpo = texto.trim();

  return INTEIRO.test(limpo) ? Number(limpo) : Number.NaN;
}

/**
 * Erro de UX por status ligado com dias fora de 1–365 (inteiro). O back
 * valida de novo; a mensagem dele (`status.<key>`) prevalece.
 *
 * @param {Record<string, ValorInatividade>} valores
 * @returns {Record<string, string>}
 */
export function errosLocais(valores) {
  return Object.fromEntries(
    Object.entries(valores).flatMap(([key, { ligado, dias }]) => {
      if (!ligado) {
        return [];
      }

      const numero = lerDias(dias);
      const valido = numero >= INATIVIDADE.DIAS_MIN && numero <= INATIVIDADE.DIAS_MAX;

      return valido
        ? []
        : [
            [
              key,
              `Use um número inteiro de ${INATIVIDADE.DIAS_MIN} a ${INATIVIDADE.DIAS_MAX} dias`,
            ],
          ];
    }),
  );
}

/**
 * Corpo do PUT: só os status que mudaram, `null` para desligar. `null` quando
 * nada mudou. Status fechado nunca vai (o back daria 400).
 *
 * @param {Record<string, ValorInatividade>} valores
 * @param {StatusInatividade[]} lista
 * @returns {Record<string, number | null> | null}
 */
export function inatividadeParaEnvio(valores, lista) {
  const mudancas = Object.fromEntries(
    lista.flatMap((status) => {
      const valor = valores[status.key];

      if (!valor || !statusEsfria(status)) {
        return [];
      }

      const dias = valor.ligado ? lerDias(valor.dias) : null;

      return dias === status.dias ? [] : [[status.key, dias]];
    }),
  );

  return Object.keys(mudancas).length > 0 ? mudancas : null;
}

// --- B3: dias de esfriar por pipeline ---

/**
 * O pipeline da tela de Inatividade a partir do `?pipeline=`: o da URL, se
 * existir na lista; senão o padrão (link velho não chega ao 404/400). `null`
 * sem pipelines = consulta sem `pipelineId` (o back usa o padrão).
 *
 * @param {import('../api/pipelines.api.js').Pipeline[] | undefined} pipelines
 * @param {string | null | undefined} param
 * @returns {import('../api/pipelines.api.js').Pipeline | null}
 */
export function pipelineDaConsulta(pipelines, param) {
  if (!pipelines?.length) {
    return null;
  }

  return (
    pipelines.find((pipeline) => pipeline.id === param) ??
    pipelines.find((pipeline) => pipeline.padrao) ??
    pipelines[0]
  );
}

/**
 * Opções do seletor: o padrão primeiro, depois os ativos e, por último, os
 * inativos (marcados), na ordem do back.
 *
 * @param {import('../api/pipelines.api.js').Pipeline[] | undefined} pipelines
 * @returns {{ valor: string, rotulo: string }[]}
 */
export function pipelinesDoSeletor(pipelines) {
  const peso = (pipeline) => (pipeline.padrao ? 0 : pipeline.ativo ? 1 : 2);

  return [...(pipelines ?? [])]
    .map((pipeline, indice) => ({ pipeline, indice }))
    .sort((a, b) => peso(a.pipeline) - peso(b.pipeline) || a.indice - b.indice)
    .map(({ pipeline }) => ({
      valor: pipeline.id,
      rotulo: pipeline.ativo ? pipeline.nome : `${pipeline.nome} (inativo)`,
    }));
}

/**
 * 404 (pipeline apagado com a tela aberta) ou 400 em `pipelineId`: a tela
 * mostra o aviso com "Voltar ao pipeline padrão" em vez do erro cru.
 *
 * @param {{ status?: number, fields?: Record<string, unknown> } | null | undefined} error
 */
export function erroDoPipeline(error) {
  if (!error) {
    return false;
  }

  return error.status === 404 || (error.status === 400 && Boolean(error.fields?.pipelineId));
}

/**
 * Dias salvos de um status (coluna "Esfria após"), pela rota de inatividade:
 * a do pipeline não traz `staleDays`. `null` = desligado ou ainda sem a lista.
 *
 * @param {StatusInatividade[] | undefined} lista
 * @param {string} statusId
 */
export function diasDoStatus(lista, statusId) {
  return lista?.find((status) => status.id === statusId)?.dias ?? null;
}

/**
 * O campo de dias do editor de status ao sair dele: vazio desliga (`null`),
 * número fora de 1–365 é erro, igual ao salvo não envia.
 *
 * @param {string} texto
 * @param {number | null} salvo
 * @returns {{ valor: number | null } | { erro: string } | null}
 */
export function staleDaysParaEnvio(texto, salvo) {
  const ligado = texto.trim() !== '';
  const erro = errosLocais({ campo: { ligado, dias: texto } }).campo;

  if (erro) {
    return { erro };
  }

  const valor = ligado ? lerDias(texto) : null;

  return valor === salvo ? null : { valor };
}

/**
 * POST de status **aberto** de pipeline com os dias (B3, opcional): vazio não
 * manda nada; fora de 1–365 é erro de UX. Só com `crm.inatividade` e categoria
 * `aberto` (sem a flag, `staleDays` dá 403; em status fechado, 400) — quem
 * chama decide.
 *
 * @param {Record<string, unknown>} corpo
 * @param {string} texto
 * @returns {{ corpo: Record<string, unknown> } | { erro: string }}
 */
export function comStaleDaysDaCriacao(corpo, texto) {
  const resultado = staleDaysParaEnvio(texto ?? '', null);

  if (resultado && 'erro' in resultado) {
    return { erro: resultado.erro };
  }

  return { corpo: resultado?.valor ? { ...corpo, staleDays: resultado.valor } : corpo };
}

/**
 * PUT do status de pipeline que fecha a categoria (aberto → ganho/perdido):
 * vai junto `staleDays: null`, porque status fechado não esfria (com número,
 * o back dá 400). Só com `crm.inatividade`: sem ela, `staleDays` no corpo,
 * até `null`, dá 403 — quem chama decide pela flag.
 *
 * @param {Record<string, unknown> | null} corpo
 * @param {{ category?: string } | null | undefined} original
 */
export function comStaleDaysDaCategoria(corpo, original) {
  if (
    !corpo?.category ||
    corpo.category === CATEGORIAS_STATUS.ABERTO ||
    original?.category !== CATEGORIAS_STATUS.ABERTO
  ) {
    return corpo;
  }

  return { ...corpo, staleDays: null };
}
