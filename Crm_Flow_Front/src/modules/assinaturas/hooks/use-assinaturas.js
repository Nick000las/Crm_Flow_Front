/**
 * @file Consultas e gravações do módulo Assinaturas (M9.1). Toda gravação relê o módulo inteiro.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import * as api from '../api/assinaturas.api';
import { permissoesDe } from '../lib/assinaturas';

const RAIZ = 'assinaturas';

function useConsulta(chave, buscar, opcoes) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: [RAIZ, ...chave],
    queryFn: ({ signal }) => buscar(authApi, { signal }),
    ...opcoes,
  });
}

/** Listas fixas dos formulários e o que a pessoa pode fazer. */
export function useOpcoes() {
  const { user } = useAuth();
  const consulta = useConsulta(['opcoes'], api.buscarOpcoes);

  return { ...consulta, permissoes: permissoesDe(consulta.data, user) };
}

/** @param {string} query de `queryDosClientes` */
export const useClientes = (query) =>
  useConsulta(
    ['clientes', query],
    (authApi, opcoes) => api.listarClientes(authApi, query, opcoes),
    {
      placeholderData: keepPreviousData,
    },
  );

/** @param {string} clienteId */
export const useCliente = (clienteId) =>
  useConsulta(['cliente', clienteId], (authApi, opcoes) =>
    api.buscarCliente(authApi, clienteId, opcoes),
  );

/** @param {'planos' | 'addons'} tipo @param {boolean} incluirArquivados */
export const useItens = (tipo, incluirArquivados) =>
  useConsulta(
    [tipo, incluirArquivados],
    (authApi, opcoes) => api.listarItens(authApi, tipo, incluirArquivados, opcoes),
    { placeholderData: keepPreviousData },
  );

/** @param {'planos' | 'addons'} tipo @param {string} itemId @param {{ pagina: number, tamanho: number }} pagina */
export const useVersoes = (tipo, itemId, pagina) =>
  useConsulta(
    [tipo, 'versoes', itemId, pagina],
    (authApi, opcoes) => api.listarVersoes(authApi, tipo, itemId, pagina, opcoes),
    { placeholderData: keepPreviousData },
  );

/** @param {{ incluirArquivados: boolean, pagina: number, tamanho: number }} filtro */
export const useCupons = (filtro) =>
  useConsulta(['cupons', filtro], (authApi, opcoes) => api.listarCupons(authApi, filtro, opcoes), {
    placeholderData: keepPreviousData,
  });

/** @param {(api: import('@/hooks/create-auth-session').AuthApi, variaveis: any) => Promise<any>} gravar */
export function useGravacao(gravar) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variaveis) => gravar(authApi, variaveis),
    // Também no erro: 404 e 409 dizem que a lista da tela está velha.
    onSettled: () => queryClient.invalidateQueries({ queryKey: [RAIZ] }),
  });
}
