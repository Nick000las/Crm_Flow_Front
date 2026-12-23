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

/** @param {string} search */
export const temQuadro = (search) => Boolean(new URLSearchParams(search).get('quadro'));

/**
 * A galeria e o quadro dividem o endereço `/kanban`, e só a busca (`?quadro=`) os separa.
 *
 * @param {{ pathname: string, search?: string }} endereco
 */
export function chaveDaTela({ pathname, search = '' }) {
  if (pathname === '/kanban' && temQuadro(search)) {
    return '/kanban/quadro';
  }

  return MESMA_TELA.reduce((chave, [padrao, troca]) => chave.replace(padrao, troca), pathname);
}
