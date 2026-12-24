/**
 * @file Hooks TanStack Query do cadastro da agenda (S3-A01): listas de recursos, serviços,
 * expediente, bloqueios e regras, e as mutações. Toda mutação relê o cadastro e também as listas
 * de apoio do "Agendar", a grade e os horários livres, que dependem do que foi cadastrado.
 */
import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  criarBloqueio,
  criarRecurso,
  criarServico,
  definirExpediente,
  definirRecursosDoServico,
  definirRegraDaEmpresa,
  definirRegraDoRecurso,
  editarRecurso,
  editarServico,
  excluirBloqueio,
  excluirRecurso,
  excluirServico,
  listarBloqueios,
  listarRecursosDoCadastro,
  listarServicosDoCadastro,
  obterExpediente,
  obterRegras,
  removerRegraDoRecurso,
} from '../api/cadastro.api';
import { obterQuadro } from '../api/quadro.api';
import { LIMITES_DO_CADASTRO } from '../constants';
import { hojeNoFuso } from '../lib/calendario';
import { passosDoCadastro } from '../lib/passos-do-cadastro';
import { agendaKeys } from '../query-keys';

/** Relê o cadastro e o que a agenda monta a partir dele. */
function useRecarregarCadastro() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: agendaKeys.cadastro() }),
      queryClient.invalidateQueries({ queryKey: agendaKeys.recursos() }),
      queryClient.invalidateQueries({ queryKey: agendaKeys.servicos() }),
      queryClient.invalidateQueries({ queryKey: agendaKeys.quadros() }),
      queryClient.invalidateQueries({ queryKey: ['agenda', 'horarios'] }),
    ]);
}

/** Cria uma mutação que relê o cadastro ao terminar (com sucesso ou não). */
function useMutacaoDoCadastro(mutationFn) {
  const { authApi } = useAuth();
  const recarregar = useRecarregarCadastro();

  return useMutation({
    mutationFn: (variaveis) => mutationFn(authApi, variaveis),
    onSettled: recarregar,
  });
}

/** O fuso do tenant, lido do quadro de um dia (não muda: lido uma vez por sessão). */
export function useFusoDaAgenda() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: agendaKeys.fuso(),
    queryFn: async ({ signal }) => {
      const hoje = new Intl.DateTimeFormat('sv-SE').format(new Date());
      const quadro = await obterQuadro(authApi, { data: hoje, dias: 1 }, { signal });

      return quadro.fuso;
    },
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });
}

/* ---------------------------------------------------------------- recursos */

export function useRecursosDoCadastro() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: agendaKeys.cadastroRecursos(),
    queryFn: ({ signal }) =>
      listarRecursosDoCadastro(authApi, { porPagina: LIMITES_DO_CADASTRO.POR_PAGINA }, { signal }),
  });
}

export const useCriarRecurso = () => useMutacaoDoCadastro((api, corpo) => criarRecurso(api, corpo));

export const useEditarRecurso = () =>
  useMutacaoDoCadastro((api, { id, corpo }) => editarRecurso(api, id, corpo));

export const useExcluirRecurso = () => useMutacaoDoCadastro((api, id) => excluirRecurso(api, id));

/* ---------------------------------------------------------------- serviços */

/** @param {{ enabled?: boolean }} [opcoes] */
export function useServicosDoCadastro({ enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: agendaKeys.cadastroServicos(),
    queryFn: ({ signal }) =>
      listarServicosDoCadastro(authApi, { porPagina: LIMITES_DO_CADASTRO.POR_PAGINA }, { signal }),
    enabled,
  });
}

export const useCriarServico = () => useMutacaoDoCadastro((api, corpo) => criarServico(api, corpo));

export const useEditarServico = () =>
  useMutacaoDoCadastro((api, { id, corpo }) => editarServico(api, id, corpo));

export const useExcluirServico = () => useMutacaoDoCadastro((api, id) => excluirServico(api, id));

export const useDefinirRecursosDoServico = () =>
  useMutacaoDoCadastro((api, { id, recursoIds }) => definirRecursosDoServico(api, id, recursoIds));

/* ---------------------------------------------------------- primeiros passos */

/**
 * O que já está pronto no cadastro. O quadro de um dia traz o expediente de todos numa leitura só.
 *
 * @param {import('@tanstack/react-query').UseQueryResult<any>} recursos
 * @param {{ enabled: boolean }} opcoes
 * @returns {{ aba: string, feito: boolean }[]} vazio enquanto não se sabe
 */
export function usePassosDoCadastro(recursos, { enabled }) {
  const { authApi } = useAuth();
  const servicos = useServicosDoCadastro({ enabled });
  const [hoje] = useState(() => hojeNoFuso());
  const quadro = useQuery({
    queryKey: agendaKeys.quadro(hoje, 1),
    queryFn: ({ signal }) => obterQuadro(authApi, { data: hoje, dias: 1 }, { signal }),
    enabled,
  });

  if (!enabled || !recursos.data || !servicos.data || !quadro.data) {
    return [];
  }

  return passosDoCadastro({
    recursos: recursos.data.itens,
    servicos: servicos.data.itens,
    comExpediente: quadro.data.recursos
      .filter(({ expediente }) => expediente?.length > 0)
      .map(({ id }) => id),
  });
}

/* -------------------------------------------------------------- expediente */

/** @param {string} recursoId */
export function useExpediente(recursoId) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: agendaKeys.expediente(recursoId),
    queryFn: ({ signal }) => obterExpediente(authApi, recursoId, { signal }),
    enabled: Boolean(recursoId),
  });
}

export const useDefinirExpediente = () =>
  useMutacaoDoCadastro((api, { recursoId, corpo }) => definirExpediente(api, recursoId, corpo));

/* --------------------------------------------------------------- bloqueios */

/** @param {{ recursoId?: string, de?: string, porPagina: number }} filtro */
export function useBloqueios(filtro) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: agendaKeys.bloqueios(filtro),
    queryFn: ({ signal }) => listarBloqueios(authApi, filtro, { signal }),
    placeholderData: keepPreviousData,
  });
}

export const useCriarBloqueio = () =>
  useMutacaoDoCadastro((api, corpo) => criarBloqueio(api, corpo));

export const useExcluirBloqueio = () => useMutacaoDoCadastro((api, id) => excluirBloqueio(api, id));

/* ------------------------------------------------------------------ regras */

export function useRegras() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: agendaKeys.regras(),
    queryFn: ({ signal }) => obterRegras(authApi, { signal }),
  });
}

export const useDefinirRegraDaEmpresa = () =>
  useMutacaoDoCadastro((api, regra) => definirRegraDaEmpresa(api, regra));

export const useDefinirRegraDoRecurso = () =>
  useMutacaoDoCadastro((api, { recursoId, regra }) => definirRegraDoRecurso(api, recursoId, regra));

export const useRemoverRegraDoRecurso = () =>
  useMutacaoDoCadastro((api, recursoId) => removerRegraDoRecurso(api, recursoId));
