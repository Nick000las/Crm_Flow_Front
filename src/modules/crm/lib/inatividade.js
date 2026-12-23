/**
 * @file Lead esfriando: filtro da busca, selo "Esfriando há…" e a validação do campo de dias do
 * editor de funil, o único lugar que grava dias e probabilidade (S2-010).
 */
import { CATEGORIAS_STATUS, INATIVIDADE } from '../constants.js';
import { PARAM_EDITAR, VALOR_EDITAR_FUNIL } from './funil-editor.js';

const MS_POR_DIA = 24 * 60 * 60 * 1000;
const INTEIRO = /^\d+$/;

/**
 * Lead esfriando (flag `crm.inatividade`). Quem decide se o lead esfria é o
 * back (`esfriando_desde`); aqui só a apresentação e a configuração por status.
 *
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

// --- B3: dias de esfriar por pipeline ---

/**
 * O campo de dias do painel da etapa (editor de funil): vazio desliga (`null`), número fora de
 * 1–365 é erro, igual ao salvo não envia (o painel nunca manda `staleDays` da etapa que não mudou).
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

// --- S2-010: dias e probabilidade se editam só no editor de funil ---

/**
 * `?pipeline=<id>&editar=funil`: abre o editor daquele funil em Configurações → Funis. Sem id,
 * o editor do funil que a tela escolher (o primeiro).
 *
 * @param {string | null | undefined} pipelineId
 * @returns {string}
 */
export function searchDoEditorDoFunil(pipelineId) {
  const params = new URLSearchParams();

  if (pipelineId) {
    params.set('pipeline', pipelineId);
  }

  params.set(PARAM_EDITAR, VALOR_EDITAR_FUNIL);

  return `?${params}`;
}
