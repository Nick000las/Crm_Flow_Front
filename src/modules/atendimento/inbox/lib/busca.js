/**
 * @file Busca nas conversas (S2-G04): normaliza o texto digitado, monta os parâmetros da lista e
 * valida o trecho destacado que o back devolve. Funções puras, sem React. O trecho chega em
 * segmentos `{ texto, destaque }` (nunca HTML) e é desenhado como texto.
 */
import { BUSCA_DA_LISTA } from '../constants.js';

/**
 * O texto que a URL traz, aparado e limitado ao máximo do back. Vazio quando não há.
 *
 * @param {string | null | undefined} valor  `params.get('busca')`
 * @returns {string}
 */
export function buscaDaUrl(valor) {
  return typeof valor === 'string' ? valor.trim().slice(0, BUSCA_DA_LISTA.MAXIMO) : '';
}

/**
 * O termo que vai à consulta: aparado, com o mínimo de caracteres. Menos que isso: `null` (a lista
 * volta ao normal, sem consultar).
 *
 * @param {string | null | undefined} texto
 * @returns {string | null}
 */
export function termoDaBusca(texto) {
  const termo = buscaDaUrl(texto);

  return termo.length >= BUSCA_DA_LISTA.MINIMO ? termo : null;
}

/**
 * O parâmetro de `GET /atendimento/conversas`.
 *
 * @param {string | null | undefined} termo  já passado por `termoDaBusca`
 * @returns {{ busca?: string }}
 */
export function parametrosDaBusca(termo) {
  return termo ? { busca: termo } : {};
}

/**
 * O acerto da conversa para a lista: origem e segmentos válidos. Sem busca ativa, ou com resposta
 * fora do formato, `null` (a linha mostra a última mensagem, como sempre).
 *
 * @param {{ busca?: { origem?: string, segmentos?: unknown } | null } | null | undefined} conversa
 * @returns {{ origem: string, segmentos: { texto: string, destaque: boolean }[] } | null}
 */
export function acertoDaConversa(conversa) {
  const busca = conversa?.busca;

  if (!busca || !Array.isArray(busca.segmentos)) {
    return null;
  }

  const segmentos = busca.segmentos
    .filter((segmento) => segmento && typeof segmento.texto === 'string')
    .map((segmento) => ({ texto: segmento.texto, destaque: segmento.destaque === true }));

  return segmentos.length ? { origem: String(busca.origem ?? ''), segmentos } : null;
}
