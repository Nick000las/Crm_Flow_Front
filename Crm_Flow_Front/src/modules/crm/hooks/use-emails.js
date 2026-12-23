/**
 * @file E-mail do lead (Negócio M6.4): configuração, e-mails do lead, envio, anexos e triagem.
 */
import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { toApiError } from '@/services/api';

import {
  descartarEmail,
  enviarEmail,
  listarEmailsDoLead,
  listarTriagem,
  obterAnexoDoEmail,
  obterConfigEmail,
  trocarEndereco,
  vincularEmail,
} from '../api/emails.api';
import { temPendencia } from '../lib/emails';
import { crmKeys } from '../query-keys';

const RELER_MS = 5_000;
const RELER_DEVAGAR_MS = 30_000;
const LEITURAS_RAPIDAS = 12;

/** Relê enquanto há envio em curso ou anexo baixando; se demora, espaça. */
function intervaloDeReleitura({ state }) {
  if (!temPendencia(state.data?.itens)) {
    return false;
  }

  return state.dataUpdateCount < LEITURAS_RAPIDAS ? RELER_MS : RELER_DEVAGAR_MS;
}

export function useConfigEmail({ enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.configEmail(),
    queryFn: ({ signal }) => obterConfigEmail(authApi, { signal }),
    enabled,
    // `enviadosHoje` muda a cada envio, de qualquer pessoa.
    staleTime: 0,
  });
}

export function useTrocarEndereco() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (endereco) => trocarEndereco(authApi, endereco),
    onSuccess: (config) => queryClient.setQueryData(crmKeys.configEmail(), config),
  });
}

/** @param {string} leadId @param {{ pagina: number, tamanho: number }} paginacao */
export function useEmailsDoLead(leadId, paginacao) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.emails(leadId, paginacao),
    queryFn: ({ signal }) => listarEmailsDoLead(authApi, leadId, paginacao, { signal }),
    placeholderData: keepPreviousData,
    // Chega e-mail a qualquer hora: lê de novo a cada abertura.
    staleTime: 0,
    refetchInterval: intervaloDeReleitura,
  });
}

/** @param {string} leadId */
export function useEnviarEmail(leadId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => enviarEmail(authApi, leadId, corpo),
    // Também no erro: sem resposta, o e-mail pode ter saído e já estar na lista.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.emails(leadId) });
      queryClient.invalidateQueries({ queryKey: crmKeys.historico(leadId) });
      queryClient.invalidateQueries({ queryKey: crmKeys.configEmail() });
    },
  });
}

/** Abre o anexo em outra aba. O link vale pouco: é pedido a cada clique. */
export function useAbrirAnexo() {
  const { authApi } = useAuth();
  const [abrindo, setAbrindo] = useState(null);
  const [erro, setErro] = useState(null);

  async function abrir(anexoId) {
    // A aba abre já no clique (bloqueador de pop-up); o link chega depois.
    const janela = window.open('', '_blank');

    setAbrindo(anexoId);
    setErro(null);

    try {
      const { url } = await obterAnexoDoEmail(authApi, anexoId);

      if (janela) {
        janela.opener = null;
        janela.location.href = url;
      } else {
        window.location.assign(url);
      }
    } catch (error) {
      janela?.close();
      setErro(toApiError(error));
    } finally {
      setAbrindo(null);
    }
  }

  return { abrir, abrindo, erro };
}

/** @param {{ pagina: number, tamanho: number }} paginacao */
export function useTriagem(paginacao) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.emailsNaTriagem(paginacao),
    queryFn: ({ signal }) => listarTriagem(authApi, paginacao, { signal }),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

export function useVincularEmail() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ emailId, leadId }) => vincularEmail(authApi, emailId, leadId),
    onSettled: (_item, _erro, { leadId }) => {
      queryClient.invalidateQueries({ queryKey: crmKeys.emails(leadId) });
      queryClient.invalidateQueries({ queryKey: crmKeys.historico(leadId) });

      return queryClient.invalidateQueries({ queryKey: crmKeys.emailsNaTriagem() });
    },
  });
}

export function useDescartarEmail() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (emailId) => descartarEmail(authApi, emailId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: crmKeys.emailsNaTriagem() }),
  });
}
