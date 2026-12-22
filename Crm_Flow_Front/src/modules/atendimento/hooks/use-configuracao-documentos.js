/**
 * @file Hooks da validade, do arquivamento e da categoria dos documentos (S2-C05): lista com todos
 * os documentos (arquivos e páginas) e a gravação. Só DONO com `atendimento.ia`.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { atualizarConfiguracaoDoDocumento, listarDocumentos } from '../api/paginas-importadas.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import {
  algumaEmProcessamento,
  INTERVALO_DO_PROCESSAMENTO_MS,
  lerDocumentos,
} from '../lib/paginas-importadas';
import { atendimentoKeys } from '../query-keys';

/** Todos os documentos da base (arquivos e páginas) e os limites. */
export function useDocumentosDaBase() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.documentosDaBase(),
    queryFn: ({ signal }) => listarDocumentos(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
    select: lerDocumentos,
    // Enquanto algum documento é processado no worker, a lista é relida.
    refetchInterval: (consulta) =>
      algumaEmProcessamento(lerDocumentos(consulta.state.data).itens)
        ? INTERVALO_DO_PROCESSAMENTO_MS
        : false,
  });
}

/** `mutateAsync({ id, corpo })`. Refaz a lista: o estado (vencido, arquivado) vem do back. */
export function useAtualizarConfiguracaoDocumento() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, corpo }) => atualizarConfiguracaoDoDocumento(authApi, id, corpo),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: atendimentoKeys.documentosDaBase() }),
  });
}
