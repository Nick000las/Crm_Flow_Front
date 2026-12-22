/**
 * @file Roteiro do assistente (Negócio M8.4): a leitura, pular ou retomar um passo, salvar uma
 * sugestão pronta e a abertura automática, uma vez por empresa.
 */
import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '@/hooks/useAuth';
import { deveOferecerRoteiro, ROTA_DO_ROTEIRO } from '@/lib/onboarding';
import { salvarProposta } from '@/modules/crm/api/assistente-configuracao.api';

import { buscarRoteiro, marcarPasso, marcarRoteiroOferecido } from '../api/roteiro.api';

const roteiroKeys = Object.freeze({ roteiro: ['onboarding', 'roteiro'] });

/** Sem cache entre visitas: o estado dos passos muda nas outras telas. */
export function useRoteiro() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: roteiroKeys.roteiro,
    queryFn: ({ signal }) => buscarRoteiro(authApi, { signal }),
    staleTime: 0,
    gcTime: 0,
  });
}

export function useMarcarPasso() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ alvo, pulado }) => marcarPasso(authApi, alvo, pulado),
    // Também no erro: o 404 é de um passo que saiu do roteiro.
    onSettled: () => queryClient.invalidateQueries({ queryKey: roteiroKeys.roteiro }),
  });
}

/** Segue pendente até o roteiro ser relido: a mesma sugestão não pode ser salva duas vezes. */
export function useSalvarSugestao() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sugestao) => salvarProposta(authApi, sugestao),
    // Tudo: a sugestão pode ser de qualquer módulo, e a tela dele precisa reler.
    onSettled: () => queryClient.invalidateQueries(),
  });
}

/**
 * Leva ao roteiro no primeiro acesso do DONO. Só olha o usuário da entrada: uma releitura do `/me`
 * no meio do trabalho não tira a pessoa da tela em que ela está.
 */
export function useAberturaDoRoteiro() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const abrir = useRef(deveOferecerRoteiro(user));

  useEffect(() => {
    if (abrir.current) {
      abrir.current = false;
      navigate(ROTA_DO_ROTEIRO);
    }
  }, [navigate]);
}

/** Com o roteiro aberto, avisa o back. Se falhar, ele é oferecido de novo no próximo acesso. */
export function useRegistrarOferta() {
  const { user, authApi, recarregarUsuario } = useAuth();
  const oferecer = deveOferecerRoteiro(user);
  const enviado = useRef(false);

  useEffect(() => {
    if (!oferecer || enviado.current) {
      return;
    }

    enviado.current = true;

    marcarRoteiroOferecido(authApi)
      .then(() => recarregarUsuario())
      .catch(() => undefined);
  }, [oferecer, authApi, recarregarUsuario]);
}
