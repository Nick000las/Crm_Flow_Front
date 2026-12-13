/**
 * @file Exportação (M5): gera o arquivo e já dispara o download, lê a permissão de exportar, as
 * colunas por tipo, a lista de permissões dos OPERADORES (DONO) e os tipos de atividade.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { salvarBlob } from '@/lib/download';

import {
  definirPermissaoDeExportar,
  exportarLeads,
  exportarOportunidades,
  exportarTarefas,
  lerPermissaoDeExportar,
  listarColunasDeExportacao,
  listarPermissoesDeExportar,
  listarTiposDeAtividade,
} from '../api/exportacao.api';
import { TIPOS_EXPORTACAO } from '../lib/exportacao';
import { crmKeys } from '../query-keys';

const EXPORTADORES = Object.freeze({
  pessoas: exportarLeads,
  oportunidades: exportarOportunidades,
  tarefas: exportarTarefas,
});

// A permissão muda pouco (o DONO liga/desliga); o menu não precisa reler a cada tela.
const PERMISSAO_STALE_TIME_MS = 5 * 60_000;

/**
 * Gera o arquivo e já dispara o download (sem nome do back, `<arquivo>.<formato>`).
 *
 * @param {'pessoas' | 'oportunidades' | 'tarefas'} tipo
 */
export function useExportar(tipo) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (pedido) => EXPORTADORES[tipo](authApi, pedido),
    onSuccess: ({ blob, filename }, { formato }) => {
      salvarBlob(blob, filename ?? `${TIPOS_EXPORTACAO[tipo].arquivo}.${formato ?? 'xlsx'}`);
      queryClient.invalidateQueries({ queryKey: crmKeys.exportacoes() });
    },
  });
}

/** Export de pessoas (lista de leads). */
export function useExportarLeads() {
  return useExportar('pessoas');
}

/** `{ podeExportar }` deste usuário: mostra ou esconde o botão de exportar. */
export function usePermissaoDeExportar({ enabled = true } = {}) {
  const { authApi } = useAuth();
  const query = useQuery({
    queryKey: crmKeys.exportPermissao(),
    queryFn: ({ signal }) => lerPermissaoDeExportar(authApi, { signal }),
    staleTime: PERMISSAO_STALE_TIME_MS,
    enabled,
  });

  return { ...query, podeExportar: query.data?.podeExportar === true };
}

/** @param {'oportunidades' | 'tarefas'} tipo */
export function useColunasDeExportacao(tipo, { enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.exportColunas(tipo),
    queryFn: ({ signal }) => listarColunasDeExportacao(authApi, tipo, { signal }),
    enabled,
  });
}

/** DONO: quem pode exportar. */
export function usePermissoesDeExportar() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.exportPermissoes(),
    queryFn: ({ signal }) => listarPermissoesDeExportar(authApi, { signal }),
  });
}

/** Liga/desliga "pode exportar" de um OPERADOR, otimista; volta se o back recusar. */
export function useDefinirPermissaoDeExportar() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();
  const chave = crmKeys.exportPermissoes();

  return useMutation({
    mutationFn: ({ usuarioId, podeExportar }) =>
      definirPermissaoDeExportar(authApi, usuarioId, podeExportar),
    onMutate: async ({ usuarioId, podeExportar }) => {
      await queryClient.cancelQueries({ queryKey: chave });

      const anterior = queryClient.getQueryData(chave);

      queryClient.setQueryData(chave, (lista) =>
        Array.isArray(lista)
          ? lista.map((item) => (item.usuarioId === usuarioId ? { ...item, podeExportar } : item))
          : lista,
      );

      return { anterior };
    },
    onError: (_erro, _variaveis, contexto) => {
      if (contexto?.anterior) {
        queryClient.setQueryData(chave, contexto.anterior);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: chave }),
  });
}

/** Tipos de atividade `[{ key, label, ativo }]` para o filtro de tarefas. */
export function useTiposDeAtividade({ enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.tiposDeAtividade(),
    queryFn: ({ signal }) => listarTiposDeAtividade(authApi, { signal }),
    enabled,
  });
}
