/**
 * @file Leituras do painel do dia. Cada painel espera e falha sozinho, e só pede o que a pessoa pode ver.
 */
import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { useQuadro } from '@/modules/agenda/hooks/use-quadro';
import { hojeNoFuso } from '@/modules/agenda/lib/calendario';
import { contarConversas, listarConversas } from '@/modules/atendimento/inbox/api/inbox.api';
import { parametrosDoFiltro } from '@/modules/atendimento/inbox/lib/filtros';
import { inboxKeys } from '@/modules/atendimento/inbox/query-keys';
import { pesquisarLeads } from '@/modules/crm/api/leads.api';
import { BLOCO_NA_ROTA, BLOCOS_FORECAST } from '@/modules/crm/constants';
import { useListaDoForecast } from '@/modules/crm/hooks/use-forecast';
import { usePipelines } from '@/modules/crm/hooks/use-pipelines';
import { pipelinePrincipal } from '@/modules/crm/lib/pipelines';

import {
  agendaDoDia,
  conversasPrioritarias,
  etapasDoFunil,
  fusoDoInicio,
} from '../lib/painel-do-dia';
import { inicioKeys } from '../query-keys';

/** Quantas linhas cada painel mostra; o resto fica na tela do módulo. */
export const LINHAS_POR_PAINEL = 5;

/**
 * @typedef {{ carregando: boolean, erro: unknown, recarregar: () => void }} EstadoDaLeitura
 */

/** @param {import('@tanstack/react-query').UseQueryResult} consulta @returns {EstadoDaLeitura} */
const estadoDa = (consulta) => ({
  carregando: consulta.isLoading,
  // Falha ao reler mantém na tela o que já se sabia.
  erro: consulta.data === undefined ? consulta.error : null,
  recarregar: () => consulta.refetch(),
});

/** @param {boolean} ligado */
export function useConversasDoInicio(ligado) {
  const { authApi } = useAuth();
  const contagens = useQuery({
    queryKey: inboxKeys.contagens(),
    queryFn: ({ signal }) => contarConversas(authApi, { signal }),
    enabled: ligado,
  });
  const prioridade = conversasPrioritarias(contagens.data);
  const filtro = prioridade?.filtro ?? null;
  const lista = useQuery({
    queryKey: inicioKeys.conversas(filtro),
    queryFn: ({ signal }) =>
      listarConversas(
        authApi,
        { ...parametrosDoFiltro(filtro), limite: LINHAS_POR_PAINEL },
        { signal },
      ),
    enabled: ligado && Boolean(filtro),
    placeholderData: keepPreviousData,
  });

  return {
    ...estadoDa(contagens.error ? contagens : lista),
    carregando: contagens.isLoading || lista.isLoading,
    contagens: contagens.data,
    prioridade,
    itens: prioridade ? (lista.data?.itens ?? []) : [],
  };
}

/** Negócios abertos com a data prevista vencida. @param {boolean} ligado @param {string | null} responsavelId */
export function useVencidosDoInicio(ligado, responsavelId) {
  const consulta = useListaDoForecast(
    ligado
      ? {
          bloco: BLOCO_NA_ROTA[BLOCOS_FORECAST.ATRASADAS],
          pagina: 1,
          tamanho: LINHAS_POR_PAINEL,
          ...(responsavelId && { responsavelId }),
        }
      : null,
  );

  return { ...estadoDa(consulta), total: consulta.data?.total, itens: consulta.data?.itens ?? [] };
}

/** @param {boolean} ligado @param {import('@/modules/crm/lib/filtro').FiltroAplicado} filtro */
export function useEsfriandoDoInicio(ligado, filtro) {
  const { authApi } = useAuth();
  const corpo = { ...filtro, paginacao: { pagina: 1, tamanho: LINHAS_POR_PAINEL } };
  const consulta = useQuery({
    queryKey: inicioKeys.esfriando(corpo),
    queryFn: ({ signal }) => pesquisarLeads(authApi, corpo, { signal }),
    enabled: ligado,
  });

  return { ...estadoDa(consulta), total: consulta.data?.total, itens: consulta.data?.itens ?? [] };
}

/**
 * A agenda de hoje e o fuso da empresa, que só ela devolve. A primeira leitura usa o dia do aparelho;
 * se na empresa já for outro dia, lê de novo o dia certo.
 *
 * @param {boolean} ligado @param {number} agora em milissegundos
 */
export function useAgendaDoInicio(ligado, agora) {
  const [fuso, setFuso] = useState();
  const hoje = hojeNoFuso(fusoDoInicio(fuso), new Date(agora));
  const consulta = useQuadro({ data: hoje, dias: 1 }, { enabled: ligado });
  const fusoLido = consulta.data?.fuso;

  if (fusoLido && fusoLido !== fuso) {
    setFuso(fusoLido);
  }

  return {
    ...estadoDa(consulta),
    // O quadro de outro dia fica no cache enquanto o de hoje não chega: não o mostre como hoje.
    carregando: consulta.isLoading || consulta.isPlaceholderData,
    fuso: fusoDoInicio(fusoLido ?? fuso),
    ...agendaDoDia(consulta.data?.reservas, agora),
  };
}

/** O funil principal, com os negócios em aberto por etapa. @param {boolean} ligado */
export function useFunilDoInicio(ligado) {
  const consulta = usePipelines({ enabled: ligado });
  const funil = consulta.data ? pipelinePrincipal(consulta.data) : null;

  return { ...estadoDa(consulta), funil, ...etapasDoFunil(funil) };
}
