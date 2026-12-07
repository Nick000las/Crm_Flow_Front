/**
 * @file Hooks TanStack Query do horário de atendimento: leitura e gravação da semana e dos feriados.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { obterHorario, salvarFeriados, salvarSemana } from '../api/horario.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** Fuso, semana, feriados e limites. Só DONO com a flag `atendimento.ia`. */
export function useHorario() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.horario(),
    queryFn: ({ signal }) => obterHorario(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
  });
}

/**
 * Cada gravação atualiza no cache só a parte que ela trocou, para uma resposta atrasada não
 * desfazer a outra.
 *
 * @param {'semana' | 'feriados'} parte
 * @param {(authApi: object, valor: object[]) => Promise<object>} salvar
 */
function useSalvarParte(parte, salvar) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (valor) => salvar(authApi, valor),
    onSuccess: (dados) =>
      queryClient.setQueryData(atendimentoKeys.horario(), (atual) => ({
        ...atual,
        [parte]: dados[parte],
      })),
  });
}

/** `mutate(semana)`. */
export const useSalvarSemana = () => useSalvarParte('semana', salvarSemana);

/** `mutate(feriados)`. */
export const useSalvarFeriados = () => useSalvarParte('feriados', salvarFeriados);
