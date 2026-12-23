/**
 * @file Hooks da assinatura do atendente (S2-G08): ler o que vale para quem está logado, mudar o
 * padrão da empresa (DONO) e a própria preferência. Papel e flag aqui são só UX.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { ROLES } from '@/lib/roles';

import {
  definirMinhaAssinatura,
  definirPadraoDaAssinatura,
  obterAssinatura,
} from '../api/assinatura.api';
import { ATENDIMENTO_FEATURES } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** 403 (flag) e 404 não melhoram com nova tentativa. */
const repetir = (tentativas, erro) => ![403, 404].includes(erro?.status) && tentativas < 2;

const PAPEIS_DA_EQUIPE = Object.freeze([ROLES.MASTER, ROLES.DONO, ROLES.OPERADOR]);

export function useAssinatura() {
  const { authApi, user } = useAuth();
  const liberado = podeVer({ roles: PAPEIS_DA_EQUIPE, feature: ATENDIMENTO_FEATURES.INBOX }, user);

  return useQuery({
    queryKey: atendimentoKeys.assinatura(),
    queryFn: ({ signal }) => obterAssinatura(authApi, { signal }),
    enabled: liberado,
    retry: repetir,
  });
}

/** `mutate(ativa)` (só DONO): o back devolve a situação já recalculada. */
export function useDefinirPadraoDaAssinatura() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ativa) => definirPadraoDaAssinatura(authApi, ativa),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.assinatura(), dados),
  });
}

/** `mutate(true | false | null)`: `null` volta a seguir o padrão da empresa. */
export function useDefinirMinhaAssinatura() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ativa) => definirMinhaAssinatura(authApi, ativa),
    onSuccess: (dados) => queryClient.setQueryData(atendimentoKeys.assinatura(), dados),
  });
}
