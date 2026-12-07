/**
 * @file Regras puras do tom e do nome do assistente (S1-G04, RESP-01/02): opções de tom, validação e prévia.
 */

/** Valores do tom: os mesmos do back (`configuracao/constants.js`, contrato C11). */
export const TONS = Object.freeze({
  FORMAL: 'formal',
  NEUTRO: 'neutro',
  DESCONTRAIDO: 'descontraido',
});

/** Limite do nome quando a resposta do back não traz o seu (`limiteDoNome`). */
export const LIMITE_PADRAO_DO_NOME = 40;

/**
 * Opções do tom, com uma frase de exemplo de cada um (é o que a prévia mostra).
 *
 * @type {readonly { valor: string, rotulo: string, descricao: string, exemplo: string }[]}
 */
export const OPCOES_DE_TOM = Object.freeze([
  Object.freeze({
    valor: TONS.FORMAL,
    rotulo: 'Formal',
    descricao: 'Tratamento cuidadoso, sem gírias.',
    exemplo: 'Olá. Em que posso ajudá-lo hoje?',
  }),
  Object.freeze({
    valor: TONS.NEUTRO,
    rotulo: 'Neutro',
    descricao: 'Educado e direto, sem muita formalidade.',
    exemplo: 'Olá! Em que posso ajudar hoje?',
  }),
  Object.freeze({
    valor: TONS.DESCONTRAIDO,
    rotulo: 'Descontraído',
    descricao: 'Leve e próximo, como numa conversa.',
    exemplo: 'Oi! No que posso te ajudar hoje?',
  }),
]);

export const MENSAGENS_DA_PERSONA = Object.freeze({
  nomeVazio: 'Informe o nome do assistente.',
  nomeLongo: (limite) => `O nome aceita até ${limite} caracteres.`,
  tomInvalido: 'Escolha um dos tons da lista.',
});

/**
 * Valida o que a tela envia. O back valida de novo (é a autoridade).
 *
 * @param {{ nomeAssistente: string, tom: string }} valores
 * @param {number} [limite]
 * @returns {{ nomeAssistente?: string, tom?: string }}
 */
export function validarPersona({ nomeAssistente, tom }, limite = LIMITE_PADRAO_DO_NOME) {
  const erros = {};
  const nome = (nomeAssistente ?? '').trim();

  if (nome.length === 0) {
    erros.nomeAssistente = MENSAGENS_DA_PERSONA.nomeVazio;
  } else if (nome.length > limite) {
    erros.nomeAssistente = MENSAGENS_DA_PERSONA.nomeLongo(limite);
  }

  if (!OPCOES_DE_TOM.some((opcao) => opcao.valor === tom)) {
    erros.tom = MENSAGENS_DA_PERSONA.tomInvalido;
  }

  return erros;
}

/**
 * A mensagem de exemplo da prévia: autor é o nome digitado e o texto é a frase do tom escolhido.
 *
 * @param {{ nomeAssistente: string, tom: string }} valores
 * @returns {{ autor: string, texto: string }}
 */
export function previaDaPersona({ nomeAssistente, tom }) {
  const opcao = OPCOES_DE_TOM.find((item) => item.valor === tom) ?? OPCOES_DE_TOM[1];
  const autor = (nomeAssistente ?? '').trim();

  return { autor: autor || 'Assistente', texto: opcao.exemplo };
}
