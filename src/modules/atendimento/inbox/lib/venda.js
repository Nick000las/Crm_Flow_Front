/**
 * @file Regras puras do contexto da venda na linha da conversa (S1-E08): valor em BRL, etapas
 * que a linha oferece e a troca otimista da etapa nas páginas já carregadas.
 */
import { formatarMoeda } from '../../../crm/lib/formatadores.js';

const CATEGORIA_ABERTA = 'aberto';

/** "R$ 1.500,00", ou `null` sem valor. @param {{ valor: number | null } | null | undefined} venda */
export function valorDaVenda(venda) {
  return venda?.valor === null || venda?.valor === undefined ? null : formatarMoeda(venda.valor);
}

/**
 * As etapas abertas do pipeline da oportunidade, na ordem dele. Ganho e Perdido ficam de fora:
 * pedem motivo e regras, e o atendente decide isso na ficha do CRM, não na lista.
 *
 * @param {{ id: string, status?: { key: string, label: string, category?: string }[] }[] | undefined} pipelines
 * @param {{ pipelineId: string } | null | undefined} venda
 * @returns {{ key: string, label: string }[]}
 */
export function etapasAbertasDoPipeline(pipelines, venda) {
  const pipeline = pipelines?.find((item) => item.id === venda?.pipelineId);

  return (pipeline?.status ?? [])
    .filter((etapa) => etapa.category === CATEGORIA_ABERTA)
    .map(({ key, label }) => ({ key, label }));
}

/**
 * Troca a etapa da oportunidade em todas as conversas já carregadas (de qualquer pessoa que a
 * tenha), sem mexer no resto. Devolve os mesmos objetos quando nada muda.
 *
 * @param {{ pages: { itens: any[] }[], pageParams?: unknown[] } | undefined} dados  cache da lista
 * @param {string} oportunidadeId
 * @param {{ key: string, label: string }} etapa
 */
export function comEtapaTrocada(dados, oportunidadeId, etapa) {
  if (!dados?.pages) {
    return dados;
  }

  return {
    ...dados,
    pages: dados.pages.map((pagina) => ({
      ...pagina,
      itens: pagina.itens.map((conversa) =>
        conversa.oportunidade?.oportunidadeId === oportunidadeId
          ? {
              ...conversa,
              oportunidade: {
                ...conversa.oportunidade,
                etapaId: etapa.key,
                etapaNome: etapa.label,
              },
            }
          : conversa,
      ),
    })),
  };
}
