/**
 * @file Regras puras das notas internas e da menção a colega (S2-G03, INB-06 e INB-07): achar o
 * "@" que a pessoa está digitando, filtrar os colegas, inserir a menção e descobrir, no texto
 * final, quem foi mencionado. A nota é só da equipe e nunca vai ao cliente.
 */
import { LIMITES_DAS_NOTAS, MAXIMO_DE_SUGESTOES } from '../respostas-rapidas-constants.js';

/** @param {string} valor */
const semAcento = (valor) => valor.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** @param {string} texto */
const escapar = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * O "@algo" logo antes do cursor: a consulta e onde ele começa. O "@" precisa abrir a palavra
 * (início do texto ou depois de espaço), para e-mail não virar menção.
 *
 * @param {string} texto
 * @param {number} cursor
 * @returns {{ consulta: string, inicio: number } | null}
 */
export function mencaoEmDigitacao(texto, cursor) {
  const ate = texto.slice(0, cursor);
  const achou = /(?:^|\s)@([^\s@]*)$/.exec(ate);

  if (!achou) {
    return null;
  }

  return { consulta: achou[1], inicio: ate.length - achou[1].length - 1 };
}

/**
 * Os colegas que casam com o que veio depois do "@" (começo do nome primeiro, depois o meio).
 *
 * @param {import('../api/notas.api').ColegaParaMencao[]} colegas
 * @param {string} consulta
 * @param {number} [limite]
 */
export function filtrarColegas(colegas, consulta, limite = MAXIMO_DE_SUGESTOES) {
  const busca = semAcento(consulta);

  if (!busca) {
    return colegas.slice(0, limite);
  }

  const comeca = [];
  const contem = [];

  for (const colega of colegas) {
    const nome = semAcento(colega.nome);

    if (nome.startsWith(busca) || nome.split(/\s+/).some((parte) => parte.startsWith(busca))) {
      comeca.push(colega);
    } else if (nome.includes(busca)) {
      contem.push(colega);
    }
  }

  return [...comeca, ...contem].slice(0, limite);
}

/**
 * Troca o "@consulta" em digitação por "@Nome " e devolve onde o cursor fica.
 *
 * @param {string} texto
 * @param {{ inicio: number }} mencao  de `mencaoEmDigitacao`
 * @param {number} cursor
 * @param {{ nome: string }} colega
 * @returns {{ texto: string, cursor: number }}
 */
export function inserirMencao(texto, mencao, cursor, colega) {
  const inserido = `@${colega.nome} `;
  const novo = `${texto.slice(0, mencao.inicio)}${inserido}${texto.slice(cursor)}`;

  return { texto: novo, cursor: mencao.inicio + inserido.length };
}

/**
 * Quem foi mencionado no texto final: o colega cujo `@Nome` aparece, inteiro, seguido de espaço,
 * pontuação ou do fim. Os nomes mais longos casam primeiro e "gastam" o trecho, então "@Ana
 * Souza" não conta também para uma "Ana". Sem repetição e no máximo o limite da nota.
 *
 * @param {string} texto
 * @param {import('../api/notas.api').ColegaParaMencao[]} colegas
 * @returns {string[]}  ids
 */
export function mencoesDoTexto(texto, colegas) {
  const ordenados = [...colegas].sort((a, b) => b.nome.length - a.nome.length);
  let restante = texto;
  const ids = [];

  for (const colega of ordenados) {
    const regra = new RegExp(`(^|\\s)@${escapar(colega.nome)}(?=$|[\\s.,;:!?)\\]])`, 'giu');

    if (regra.test(restante)) {
      ids.push(colega.id);
      restante = restante.replace(regra, '$1 ');
    }
  }

  return ids.slice(0, LIMITES_DAS_NOTAS.MENCOES_MAXIMO);
}

/**
 * O texto da nota em pedaços para a tela: o que é "@Nome" de quem foi mencionado vem com
 * `mencao: true` (destaque); o resto, normal.
 *
 * @param {string} texto
 * @param {string[]} nomes  nomes dos mencionados
 * @returns {{ texto: string, mencao: boolean }[]}
 */
export function pedacosDaNota(texto, nomes) {
  if (nomes.length === 0) {
    return [{ texto, mencao: false }];
  }

  const ordenados = [...nomes].sort((a, b) => b.length - a.length);
  const regra = new RegExp(
    `(@(?:${ordenados.map(escapar).join('|')}))(?=$|[\\s.,;:!?)\\]])`,
    'giu',
  );

  // Com um grupo de captura, `split` devolve [texto, mencao, texto, mencao, ...].
  return texto
    .split(regra)
    .map((parte, indice) => ({ texto: parte, mencao: indice % 2 === 1 }))
    .filter((pedaco) => pedaco.texto !== '');
}

/**
 * Valida a nota antes de enviar (o back confere de novo).
 *
 * @param {string} texto
 * @returns {string | null}  a mensagem do problema, ou `null`
 */
export function problemaNaNota(texto) {
  const limpo = texto.trim();

  if (!limpo) {
    return 'Escreva a nota.';
  }

  return limpo.length > LIMITES_DAS_NOTAS.TEXTO_MAXIMO
    ? `A nota tem até ${LIMITES_DAS_NOTAS.TEXTO_MAXIMO} caracteres.`
    : null;
}
