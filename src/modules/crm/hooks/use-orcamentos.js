/**
 * @file Orçamentos do negócio (S2-D02): a lista com teto e limites, as mutações (a lista é
 * relida após cada uma; o valor exibido vem sempre da resposta do back), o histórico e a busca
 * de itens ativos do catálogo.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { buscarItensAtivos } from '../api/catalogo.api';
import {
  criarNovaVersaoDoOrcamento,
  criarOrcamento,
  editarOrcamento,
  excluirOrcamento,
  historicoDoOrcamento,
  listarOrcamentos,
  mudarSituacaoDoOrcamento,
} from '../api/orcamentos.api';
import { crmKeys } from '../query-keys';

/** @param {string | undefined} oportunidadeId @param {{ enabled?: boolean }} [opcoes] */
export function useOrcamentos(oportunidadeId, { enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.orcamentos(oportunidadeId),
    queryFn: ({ signal }) => listarOrcamentos(authApi, oportunidadeId, { signal }),
    enabled: Boolean(oportunidadeId) && enabled,
  });
}

/** Mutação que relê a lista ao terminar (com sucesso ou com 409, que traz o atual). */
function useMutacaoDeOrcamento(oportunidadeId, mutationFn) {
  const queryClient = useQueryClient();
  const reler = () =>
    queryClient.invalidateQueries({ queryKey: crmKeys.orcamentos(oportunidadeId) });

  return useMutation({ mutationFn, onSuccess: reler, onError: reler });
}

/** @param {string} oportunidadeId */
export function useCriarOrcamento(oportunidadeId) {
  const { authApi } = useAuth();

  return useMutacaoDeOrcamento(oportunidadeId, (corpo) =>
    criarOrcamento(authApi, oportunidadeId, corpo),
  );
}

/** @param {string} oportunidadeId */
export function useEditarOrcamento(oportunidadeId) {
  const { authApi } = useAuth();

  return useMutacaoDeOrcamento(oportunidadeId, ({ orcamentoId, corpo }) =>
    editarOrcamento(authApi, oportunidadeId, orcamentoId, corpo),
  );
}

/** @param {string} oportunidadeId */
export function useMudarSituacaoDoOrcamento(oportunidadeId) {
  const { authApi } = useAuth();

  return useMutacaoDeOrcamento(oportunidadeId, ({ orcamentoId, corpo }) =>
    mudarSituacaoDoOrcamento(authApi, oportunidadeId, orcamentoId, corpo),
  );
}

/** @param {string} oportunidadeId */
export function useNovaVersaoDoOrcamento(oportunidadeId) {
  const { authApi } = useAuth();

  return useMutacaoDeOrcamento(oportunidadeId, ({ orcamentoId }) =>
    criarNovaVersaoDoOrcamento(authApi, oportunidadeId, orcamentoId),
  );
}

/** @param {string} oportunidadeId */
export function useExcluirOrcamento(oportunidadeId) {
  const { authApi } = useAuth();

  return useMutacaoDeOrcamento(oportunidadeId, ({ orcamentoId }) =>
    excluirOrcamento(authApi, oportunidadeId, orcamentoId),
  );
}

/** @param {string} oportunidadeId @param {string | null} orcamentoId `null` = não carrega */
export function useHistoricoDoOrcamento(oportunidadeId, orcamentoId) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.orcamentoHistorico(oportunidadeId, orcamentoId),
    queryFn: ({ signal }) => historicoDoOrcamento(authApi, oportunidadeId, orcamentoId, { signal }),
    enabled: Boolean(oportunidadeId && orcamentoId),
  });
}

/**
 * Itens ativos do catálogo que combinam com a busca (já com atraso aplicado pelo chamador).
 *
 * @param {string} busca
 * @param {{ enabled?: boolean }} [opcoes]
 */
export function useBuscaNoCatalogo(busca, { enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.catalogoBusca(busca),
    queryFn: ({ signal }) => buscarItensAtivos(authApi, busca, { signal }),
    placeholderData: keepPreviousData,
    enabled,
  });
}
