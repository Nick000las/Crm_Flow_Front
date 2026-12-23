/**
 * @file Diz quando o endereço mudou de tela. A ficha por cima da lista, a seção de Configurações e a
 * aba de Mensagens ou Resultados continuam na mesma tela: animar a tela inteira ali faria piscar.
 */
const MESMA_TELA = [
  [/\/(leads|oportunidades)\/[^/]+$/, ''],
  [/^\/(crm|atendimento)\/configuracoes\/[^/]+$/, '/$1/configuracoes'],
  [/^\/atendimento\/(respostas-rapidas|templates)$/, '/atendimento/mensagens'],
  [/^\/atendimento\/(metricas|uso-ia)$/, '/atendimento/resultados'],
];

/** @param {string} pathname */
export function chaveDaTela(pathname) {
  return MESMA_TELA.reduce((chave, [padrao, troca]) => chave.replace(padrao, troca), pathname);
}
