/**
 * @file Regras puras das instruções do bot (CFG-04): exemplos prontos, contagem, validação
 * de texto puro e inserção de exemplo sem passar do limite.
 */

/**
 * Exemplos curtos para PME brasileira. Cada um vira um trecho de texto ao ser inserido.
 *
 * @type {readonly { id: string, titulo: string, texto: string }[]}
 */
export const EXEMPLOS_DE_INSTRUCOES = Object.freeze([
  Object.freeze({
    id: 'tom',
    titulo: 'Tom de voz',
    texto:
      'Atenda sempre de forma cordial e objetiva, em português do Brasil. Trate o cliente por você e evite gírias.',
  }),
  Object.freeze({
    id: 'nao-prometer',
    titulo: 'O que não prometer',
    texto:
      'Nunca prometa prazo de entrega, desconto ou troca que não esteja na base de conhecimento. Se não souber, diga que vai verificar.',
  }),
  Object.freeze({
    id: 'passar-para-humano',
    titulo: 'Quando passar para um atendente',
    texto:
      'Passe para um atendente quando o cliente pedir para falar com uma pessoa, reclamar ou tratar de cobrança.',
  }),
  Object.freeze({
    id: 'horario',
    titulo: 'Horário de atendimento',
    texto:
      'Informe o horário de atendimento só quando o cliente perguntar. Fora dele, avise que a equipe responde no próximo dia útil.',
  }),
]);

/** Tag HTML ou comentário, igual ao back (`limites.validacao.js`). */
const PADRAO_DE_HTML = /<\/?[a-zA-Z][^>]*>|<!--/;

/** @param {string} texto */
export const contarCaracteres = (texto) => texto.length;

/**
 * Mensagem de erro do texto, ou `null` quando vale. Espelha o back só para dar retorno antes do envio;
 * a regra de verdade é a da API.
 *
 * @param {string} texto
 * @param {number} limite
 * @returns {string | null}
 */
export function validarTextoDasInstrucoes(texto, limite) {
  if (contarCaracteres(texto) > limite) {
    return `Use até ${limite} caracteres.`;
  }

  if (PADRAO_DE_HTML.test(texto)) {
    return 'Escreva só texto, sem HTML.';
  }

  return null;
}

/**
 * Acrescenta o exemplo no fim do texto, separado por linha em branco. Se não couber no limite,
 * devolve o texto atual sem mudança (quem chama avisa o dono).
 *
 * @param {string} atual
 * @param {string} trecho
 * @param {number} limite
 * @returns {{ texto: string, cabe: boolean }}
 */
export function inserirExemplo(atual, trecho, limite) {
  const separador = atual.trim().length === 0 ? '' : '\n\n';
  const proximo = `${atual.trimEnd()}${separador}${trecho}`;

  if (contarCaracteres(proximo) > limite) {
    return { texto: atual, cabe: false };
  }

  return { texto: proximo.trimStart(), cabe: true };
}
