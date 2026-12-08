/**
 * @file Regras puras do prazo de aprovação do bot (S1-D02): opções, valores do formulário,
 * validação e corpo da gravação.
 */

export const OPCOES_DO_PRAZO = Object.freeze([
  Object.freeze({
    valor: 'segurar',
    rotulo: 'Segurar a resposta',
    descricao: 'Nada sai ao cliente. A resposta continua esperando alguém da equipe.',
  }),
  Object.freeze({
    valor: 'avisar',
    rotulo: 'Avisar o cliente',
    descricao:
      'A resposta continua esperando e o cliente recebe: “Recebemos a sua mensagem. Uma pessoa da nossa equipe vai responder assim que possível.”',
  }),
  Object.freeze({
    valor: 'enviar',
    rotulo: 'Enviar sem aprovação',
    descricao: 'A resposta do bot sai para o cliente sem que ninguém da equipe a leia.',
  }),
]);

/** @param {{ prazoMinutos: number | null, acao: string }} config */
export const valoresDoPrazo = ({ prazoMinutos, acao }) => ({
  prazo: prazoMinutos === null ? '' : String(prazoMinutos),
  acao,
});

/**
 * Corpo do PUT: prazo em branco vira `null` (sem prazo).
 *
 * @param {{ prazo: string, acao: string }} valores
 */
export const corpoDoPrazo = ({ prazo, acao }) => ({
  prazoMinutos: prazo.trim() === '' ? null : Number(prazo),
  acao,
});

/**
 * Mensagem de erro do prazo, ou `null`. Só retorno antes do envio; a regra de verdade é a da API.
 *
 * @param {{ prazo: string, acao: string }} valores
 * @param {{ minutosMinimo: number, minutosMaximo: number }} limites
 * @returns {string | null}
 */
export function validarPrazo(valores, { minutosMinimo, minutosMaximo }) {
  const { prazoMinutos, acao } = corpoDoPrazo(valores);

  if (prazoMinutos === null) {
    return acao === 'segurar' ? null : 'Informe o prazo para usar esta opção.';
  }

  const dentro =
    Number.isInteger(prazoMinutos) &&
    prazoMinutos >= minutosMinimo &&
    prazoMinutos <= minutosMaximo;

  return dentro ? null : `Use um número inteiro de ${minutosMinimo} a ${minutosMaximo} minutos.`;
}
