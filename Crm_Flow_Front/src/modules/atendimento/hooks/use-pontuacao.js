/**
 * @file Hooks de "O que mais conta" (S2-E06): a regra (DONO e OPERADOR leem), a gravação (só
 * DONO) e a prévia do efeito. Papel e flag aqui são só UX; o back decide com 403/409/400.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { crmKeys } from '@/modules/crm/query-keys';

import {
  obterConfiguracaoDePontuacao,
  preverPontuacao,
  salvarConfiguracaoDePontuacao,
} from '../api/pontuacao.api';
import { ATENDIMENTO_FEATURES } from '../constants';
import { PAPEIS_QUE_LEEM_PONTUACAO } from '../lib/pontuacao';
import { atendimentoKeys } from '../query-keys';

/**
 * A regra da pontuação. Sem o papel ou a flag, nem busca (o MASTER leva 403 no back).
 *
 * @param {{ enabled?: boolean }} [opcoes]
 */
export function usePontuacaoConfig({ enabled = true } = {}) {
  const { authApi, user } = useAuth();
  const liberado = podeVer(
    { roles: PAPEIS_QUE_LEEM_PONTUACAO, feature: ATENDIMENTO_FEATURES.IA },
    user,
  );

  return useQuery({
    queryKey: atendimentoKeys.pontuacaoRegra(),
    queryFn: ({ signal }) => obterConfiguracaoDePontuacao(authApi, { signal }),
    enabled: liberado && enabled,
    // 403 (flag desligada) e 404 não melhoram com nova tentativa.
    retry: (tentativas, erro) => ![403, 404].includes(erro?.status) && tentativas < 2,
  });
}

/**
 * `mutate({ ativo, pesos, faixas, versaoAtual })`: grava e põe no cache o que o back confirmou. As
 * notas de pessoas são recalculadas em segundo plano; por isso as leituras do CRM são invalidadas.
 */
export function useSalvarPontuacao() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => salvarConfiguracaoDePontuacao(authApi, corpo),
    onSuccess: (dados) => {
      queryClient.setQueryData(atendimentoKeys.pontuacaoRegra(), dados);
      void queryClient.invalidateQueries({ queryKey: crmKeys.pontuacoes() });
    },
  });
}

/** `mutate({ ativo?, pesos, faixas })`: não grava; a resposta é o efeito sobre as pessoas. */
export function usePreviaDaPontuacao() {
  const { authApi } = useAuth();

  return useMutation({
    mutationFn: (corpo) => preverPontuacao(authApi, corpo),
  });
}
