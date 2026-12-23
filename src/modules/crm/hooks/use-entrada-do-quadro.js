/**
 * @file Descartar um negócio da coluna Entrada (S2-016): arquiva a oportunidade e recarrega só a
 * coluna. Aceitar é mover o card, e usa o caminho de mover do quadro.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { acaoDaOportunidade } from '../api/oportunidades.api';
import { crmKeys } from '../query-keys';

/**
 * Variáveis: o card (`CardQuadro`). Arquivar não marca perdido.
 *
 * @param {string} quadroRef id do funil
 * @param {string} colunaRef chave da etapa Entrada
 */
export function useDescartarDaEntrada(quadroRef, colunaRef) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (card) => acaoDaOportunidade(authApi, card.entidadeId, 'arquivar'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.leads(), refetchType: 'none' });

      return Promise.all([
        queryClient.invalidateQueries({ queryKey: crmKeys.quadroCards(quadroRef, colunaRef) }),
        queryClient.invalidateQueries({ queryKey: crmKeys.quadroResumo(quadroRef, colunaRef) }),
      ]);
    },
  });
}
