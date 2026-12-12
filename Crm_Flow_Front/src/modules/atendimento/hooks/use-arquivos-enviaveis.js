/**
 * @file Hooks TanStack Query da biblioteca de arquivos enviáveis (S2-D01): leitura, envio, edição,
 * remoção, abrir por URL assinada e envio manual numa conversa.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import {
  editarArquivoEnviavel,
  enviarArquivoDaBiblioteca,
  enviarArquivoEnviavel,
  listarArquivosEnviaveis,
  removerArquivoEnviavel,
  urlDoArquivoEnviavel,
} from '../api/arquivos-enviaveis.api';
import { ATENDIMENTO_FEATURES } from '../constants';
import { inboxKeys } from '../inbox/query-keys';
import { atendimentoKeys } from '../query-keys';

/** A biblioteca inteira (DONO e OPERADOR, flag `atendimento.inbox`, como no back). */
export function useArquivosEnviaveis({ enabled = true } = {}) {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.arquivosEnviaveis(),
    queryFn: ({ signal }) => listarArquivosEnviaveis(authApi, { signal }),
    enabled: enabled && podeVer({ feature: ATENDIMENTO_FEATURES.INBOX }, user),
  });
}

/** Toda gravação refaz a leitura: o back devolve o uso e a ordem certos. */
function useGravarNaBiblioteca(mutationFn) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variaveis) => mutationFn(authApi, variaveis),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: atendimentoKeys.arquivosEnviaveis() }),
  });
}

/** `mutate({ arquivo, nome, quandoEnviar, tags })`. */
export function useEnviarArquivoEnviavel() {
  return useGravarNaBiblioteca((authApi, dados) => enviarArquivoEnviavel(authApi, dados));
}

/** `mutate({ id, corpo })`. */
export function useEditarArquivoEnviavel() {
  return useGravarNaBiblioteca((authApi, { id, corpo }) =>
    editarArquivoEnviavel(authApi, id, corpo),
  );
}

/** `mutateAsync(id)`. */
export function useRemoverArquivoEnviavel() {
  return useGravarNaBiblioteca((authApi, id) => removerArquivoEnviavel(authApi, id));
}

/**
 * Abre o arquivo numa aba nova pela URL assinada (curta, gerada na hora). A aba abre antes da
 * chamada, para o navegador não tratar como pop-up bloqueado.
 */
export function useAbrirArquivoEnviavel() {
  const { authApi } = useAuth();

  return useMutation({
    mutationFn: async (id) => {
      const aba = window.open('about:blank', '_blank');

      try {
        const { url } = await urlDoArquivoEnviavel(authApi, id);

        if (aba) {
          aba.opener = null;
          aba.location.href = url;
        }

        return url;
      } catch (erro) {
        aba?.close();

        throw erro;
      }
    },
  });
}

/** `mutate(arquivoId)`: manda o arquivo da biblioteca nesta conversa. */
export function useEnviarDaBiblioteca(conversaId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => enviarArquivoDaBiblioteca(authApi, id, conversaId),
    // Também na falha: a mensagem pode ter sido gravada (`falhou` pelo canal).
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: inboxKeys.conversa(conversaId) }),
        queryClient.invalidateQueries({ queryKey: inboxKeys.listas() }),
      ]),
  });
}
