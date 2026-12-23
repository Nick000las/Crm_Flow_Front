/**
 * @file Regras puras do "Ganhou e Perdeu em um gesto" (S2-014): as faixas que aparecem ao arrastar,
 * a etapa final que cada uma usa, as colunas do quadro e da visão "Ganhos / Perdidos", o corpo do
 * mover e a navegação por teclado entre os destinos do arraste.
 */
import { CATEGORIAS_STATUS } from '../constants.js';

/**
 * @typedef {import('../api/quadro.api.js').ColunaQuadro} ColunaQuadro
 * @typedef {'ganhou' | 'perdeu'} TipoDaFaixa
 */

export const FAIXAS = Object.freeze({ GANHOU: 'ganhou', PERDEU: 'perdeu' });

/** A chave de `etapasFinais` que cada faixa usa. */
const CATEGORIA_DA_FAIXA = Object.freeze({
  [FAIXAS.GANHOU]: 'ganho',
  [FAIXAS.PERDEU]: 'perdido',
});

export const ROTULOS_DAS_FAIXAS = Object.freeze({
  [FAIXAS.GANHOU]: 'Ganhou',
  [FAIXAS.PERDEU]: 'Perdeu',
});

const PREFIXO_DO_ID = 'faixa-';

/** `droppable` das faixas não pode colidir com o `ref` de uma coluna. */
export const idDaFaixa = (/** @type {TipoDaFaixa} */ tipo) => `${PREFIXO_DO_ID}${tipo}`;

/**
 * @param {unknown} id
 * @returns {TipoDaFaixa | null}
 */
export function tipoDaFaixa(id) {
  const tipo = typeof id === 'string' && id.startsWith(PREFIXO_DO_ID) ? id.slice(6) : null;

  return tipo === FAIXAS.GANHOU || tipo === FAIXAS.PERDEU ? tipo : null;
}

/** @param {ColunaQuadro} coluna */
export const ehEtapaFinal = (coluna) => coluna.categoria !== CATEGORIAS_STATUS.ABERTO;

/**
 * A etapa final de cada categoria: funil antigo pode ter várias, e a faixa usa a primeira ativa,
 * na ordem do funil. As demais seguem no menu "Mover para…" do card. Sem etapa ativa, a faixa
 * não existe.
 *
 * @param {ColunaQuadro[]} colunas na ordem do funil
 * @returns {{ ganho: ColunaQuadro | null, perdido: ColunaQuadro | null }}
 */
export function etapasFinais(colunas) {
  const primeira = (/** @type {string} */ categoria) =>
    colunas.find((coluna) => coluna.ativa && coluna.categoria === categoria) ?? null;

  return {
    ganho: primeira(CATEGORIAS_STATUS.GANHO),
    perdido: primeira(CATEGORIAS_STATUS.PERDIDO),
  };
}

/**
 * As etapas do funil do CRM no formato das colunas do quadro, para ganhar e perder sem o Kanban.
 *
 * @param {{ status?: import('../api/pipelines.api.js').StatusDoPipeline[] } | null | undefined} pipeline
 */
export const colunasDoFunil = (pipeline) =>
  (pipeline?.status ?? []).map(({ key, label, category, ativo }) => ({
    ref: key,
    nome: label,
    categoria: category,
    ativa: ativo,
  }));

/**
 * As faixas a mostrar, na ordem Ganhou, Perdeu, cada uma com a coluna de destino.
 *
 * @param {ColunaQuadro[]} colunas
 * @returns {{ tipo: TipoDaFaixa, rotulo: string, coluna: ColunaQuadro }[]}
 */
export function faixasDoQuadro(colunas) {
  const finais = etapasFinais(colunas);

  return [FAIXAS.GANHOU, FAIXAS.PERDEU].flatMap((tipo) => {
    const coluna = finais[CATEGORIA_DA_FAIXA[tipo]];

    return coluna ? [{ tipo, rotulo: ROTULOS_DAS_FAIXAS[tipo], coluna }] : [];
  });
}

/**
 * Soltar nesta faixa muda alguma coisa? Não, se o card já está na etapa que a faixa usa.
 *
 * @param {{ coluna: ColunaQuadro } | undefined} faixa
 * @param {string} colunaDoCard
 */
export const faixaMuda = (faixa, colunaDoCard) =>
  Boolean(faixa) && faixa?.coluna.ref !== colunaDoCard;

/**
 * As colunas que o quadro mostra: as etapas abertas. Ganho e perdido viram faixas; só a visão
 * "Ganhos / Perdidos" mostra as finais, e então só elas.
 *
 * @param {ColunaQuadro[]} colunas
 * @param {boolean} fechados
 */
export const colunasDaVisao = (colunas, fechados) =>
  colunas.filter((coluna) => ehEtapaFinal(coluna) === fechados);

/**
 * A consulta da visão "Ganhos / Perdidos": o mesmo filtro da tela mais a chave do CRM
 * `categoriaDaEtapa`, para o total e a soma de cada coluna contarem só os fechados. Sem a visão,
 * a consulta segue como está (o comportamento de sempre).
 *
 * @param {import('./quadro-consulta.js').ConsultaDoQuadro | null} consulta
 * @param {boolean} fechados
 */
export function consultaDaVisao(consulta, fechados) {
  if (!consulta || !fechados) {
    return consulta;
  }

  return {
    ...consulta,
    filtros: {
      ...consulta.filtros,
      categoriaDaEtapa: [CATEGORIAS_STATUS.GANHO, CATEGORIAS_STATUS.PERDIDO],
    },
  };
}

/**
 * Corpo de `PATCH …/cards/:id/mover`. O motivo da perda e a probabilidade vão em `campos`; sem
 * filtro na tela, a chave some.
 *
 * @param {{
 *   colunaDestino: string,
 *   atualizadoEm?: string,
 *   versao?: string,
 *   filtros?: Record<string, unknown>,
 *   campos?: Record<string, unknown>,
 * }} dados `versao` (a de quem acabou de gravar) vence `atualizadoEm` (a do card)
 */
export function corpoDoMover({ colunaDestino, atualizadoEm, versao, filtros, campos }) {
  return {
    colunaDestino,
    expectedUpdatedAt: versao ?? atualizadoEm,
    ...(filtros && { filtros }),
    ...(campos && { campos }),
  };
}

/**
 * Soltar em "Perdeu" abre a lista de motivos quando este papel pode escolher um: o campo existe,
 * é editável e tem opções. Sem isso, mover direto: o back diz o que falta (`CAMPOS_OBRIGATORIOS`).
 *
 * @param {{ opcoes?: string[] | null, acesso?: string } | null | undefined} campoDoMotivo
 */
export function pedeListaDeMotivos(campoDoMotivo) {
  return Boolean(
    campoDoMotivo && campoDoMotivo.acesso !== 'view' && (campoDoMotivo.opcoes?.length ?? 0) > 0,
  );
}

/**
 * Aviso depois de soltar numa faixa: o card some da coluna, então o aviso diz para onde foi.
 *
 * @param {TipoDaFaixa} tipo
 * @param {string} titulo
 * @param {string} etapa
 */
export function avisoDaFaixa(tipo, titulo, etapa) {
  return `${tipo === FAIXAS.GANHOU ? 'Ganhou' : 'Perdeu'}: "${titulo}" foi para ${etapa}.`;
}

/**
 * Teclado: o destino mais próximo na direção da seta, entre os centros dos destinos. Quem arrasta
 * pelo teclado salta de destino em destino (colunas e faixas), em vez de andar pixel a pixel.
 *
 * @param {'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'} tecla
 * @param {{ x: number, y: number }} atual centro de onde o card está
 * @param {{ id: string, centro: { x: number, y: number } }[]} alvos
 * @returns {{ id: string, centro: { x: number, y: number } } | null}
 */
export function alvoNaDirecao(tecla, atual, alvos) {
  const vertical = tecla === 'ArrowUp' || tecla === 'ArrowDown';
  const sinal = tecla === 'ArrowUp' || tecla === 'ArrowLeft' ? -1 : 1;
  const candidatos = alvos
    .map((alvo) => {
      const principal = (vertical ? alvo.centro.y - atual.y : alvo.centro.x - atual.x) * sinal;
      const lateral = Math.abs(vertical ? alvo.centro.x - atual.x : alvo.centro.y - atual.y);

      return { alvo, principal, lateral };
    })
    .filter(({ principal }) => principal > 1);

  candidatos.sort((a, b) => a.lateral * 2 + a.principal - (b.lateral * 2 + b.principal));

  return candidatos[0]?.alvo ?? null;
}
