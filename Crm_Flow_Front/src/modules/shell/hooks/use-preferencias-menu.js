/**
 * @file Preferência do menu por usuário: servidor é a fonte da verdade, `localStorage` é cache e
 * uso offline. O estado inicial vem do cache local (sem piscar).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { buscarPreferencias, salvarPreferencias } from '../api/preferencias.api';
import {
  aplicarMenuNoCache,
  lerMenuLocal,
  mesclarComServidor,
  montarCorpoDoMenu,
  normalizarMenu,
  salvarMenuLocal,
} from '../lib/preferencias-menu';
import { shellKeys } from '../query-keys';

/** Cliques repetidos viram uma só gravação. */
export const ATRASO_GRAVACAO_MS = 400;

/**
 * @returns {{
 *   recolhido: boolean,
 *   gruposAbertos: string[],
 *   alternarRecolhido: () => void,
 *   definirGruposAbertos: (grupos: string[]) => void,
 * }}
 */
export function usePreferenciasMenu() {
  const { authApi, user } = useAuth();
  const queryClient = useQueryClient();
  const [menu, setMenu] = useState(lerMenuLocal);
  const menuRef = useRef(menu);
  const pendenteRef = useRef(null);
  const timerRef = useRef(null);
  const gravandoRef = useRef(false);
  const aoReceberRef = useRef(null);

  const aplicar = useCallback((proximo) => {
    menuRef.current = proximo;
    setMenu(proximo);
  }, []);

  // Resposta do servidor vence o cache local, salvo se há mudança do usuário ainda não gravada.
  useEffect(() => {
    aoReceberRef.current = (resposta) => {
      if (pendenteRef.current || gravandoRef.current) {
        return;
      }

      const mesclado = mesclarComServidor(menuRef.current, resposta);

      salvarMenuLocal(mesclado);
      aplicar(mesclado);
    };
  }, [aplicar]);

  useQuery({
    queryKey: shellKeys.preferencias(),
    queryFn: async ({ signal }) => {
      const resposta = await buscarPreferencias(authApi, { signal });

      aoReceberRef.current?.(resposta);

      return resposta;
    },
    enabled: Boolean(user),
    // Falha de preferência é silenciosa: o menu segue só com o cache local.
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  });

  const { mutate } = useMutation({
    mutationFn: (parcial) => {
      const corpo = montarCorpoDoMenu(parcial);

      return corpo ? salvarPreferencias(authApi, corpo) : Promise.resolve(null);
    },
    onMutate: async (parcial) => {
      gravandoRef.current = true;
      await queryClient.cancelQueries({ queryKey: shellKeys.preferencias() });

      const anterior = queryClient.getQueryData(shellKeys.preferencias());

      queryClient.setQueryData(shellKeys.preferencias(), (atual) =>
        atual ? aplicarMenuNoCache(atual, parcial) : atual,
      );

      return { anterior };
    },
    // O cache do servidor volta ao que valia; a escolha do usuário segue no cache local.
    onError: (_erro, _parcial, contexto) => {
      if (contexto?.anterior) {
        queryClient.setQueryData(shellKeys.preferencias(), contexto.anterior);
      }
    },
    onSuccess: (resposta) => {
      if (resposta) {
        queryClient.setQueryData(shellKeys.preferencias(), resposta);
      }
    },
    onSettled: () => {
      gravandoRef.current = false;
    },
  });

  const agendarGravacao = useCallback(
    (parcial) => {
      pendenteRef.current = { ...pendenteRef.current, ...parcial };

      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }

      timerRef.current = window.setTimeout(() => {
        const envio = pendenteRef.current;

        pendenteRef.current = null;
        timerRef.current = null;

        if (envio && user) {
          mutate(envio);
        }
      }, ATRASO_GRAVACAO_MS);
    },
    [mutate, user],
  );

  // Ao sair (logout, troca de tela), não perde o último clique ainda no debounce.
  useEffect(
    () => () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;

        if (pendenteRef.current && authApi) {
          const corpo = montarCorpoDoMenu(pendenteRef.current);

          pendenteRef.current = null;

          if (corpo) {
            salvarPreferencias(authApi, corpo).catch(() => {});
          }
        }
      }
    },
    [authApi],
  );

  const alternarRecolhido = useCallback(() => {
    const recolhido = !menuRef.current.recolhido;

    aplicar({ ...menuRef.current, recolhido });
    salvarMenuLocal({ recolhido });
    agendarGravacao({ recolhido });
  }, [aplicar, agendarGravacao]);

  /** Pronto para o S2-020 (grupos do menu); a lista enviada substitui a anterior. */
  const definirGruposAbertos = useCallback(
    (grupos) => {
      const { gruposAbertos } = normalizarMenu({ gruposAbertos: grupos });

      aplicar({ ...menuRef.current, gruposAbertos });
      salvarMenuLocal({ gruposAbertos });
      agendarGravacao({ gruposAbertos });
    },
    [aplicar, agendarGravacao],
  );

  return {
    recolhido: menu.recolhido,
    gruposAbertos: menu.gruposAbertos,
    alternarRecolhido,
    definirGruposAbertos,
  };
}
