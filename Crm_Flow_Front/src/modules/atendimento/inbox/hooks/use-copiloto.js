/**
 * @file Hooks do copiloto do atendente (S2-G01, S2-G02): pedidos sob demanda. São mutações:
 * nada é guardado em cache nem relido sozinho, porque cada chamada gasta IA da empresa.
 */
import { useMutation } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  consultarBase,
  melhorarTexto,
  resumirConversa,
  sugerirResposta,
} from '../api/copiloto.api';

/** @param {string} conversaId */
export function useSugerirResposta(conversaId) {
  const { authApi } = useAuth();

  return useMutation({ mutationFn: () => sugerirResposta(authApi, conversaId) });
}

/** @param {string} conversaId */
export function useMelhorarTexto(conversaId) {
  const { authApi } = useAuth();

  return useMutation({ mutationFn: (texto) => melhorarTexto(authApi, conversaId, texto) });
}

/** @param {string} conversaId */
export function useResumirConversa(conversaId) {
  const { authApi } = useAuth();

  return useMutation({ mutationFn: () => resumirConversa(authApi, conversaId) });
}

/** @param {string} conversaId */
export function useConsultarBase(conversaId) {
  const { authApi } = useAuth();

  return useMutation({ mutationFn: (pergunta) => consultarBase(authApi, conversaId, pergunta) });
}
