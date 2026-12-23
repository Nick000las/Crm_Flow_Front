/**
 * @file Avisos ao atendente (S1-E10): notificação do navegador e som quando chega mensagem de
 * cliente, contador de não lidas e marca de "vista" ao abrir a conversa.
 */
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '@/hooks/useAuth';
import { lerPreferencia } from '@/lib/preferencia-local';

import { ROTAS_ATENDIMENTO } from '../../constants';
import { obterConversa } from '../api/inbox.api';
import { CHAVE_DO_SOM, MENSAGENS_AVISADAS_LEMBRADAS, PERMISSOES } from '../avisos-constants';
import { PARAMETRO_DA_CONVERSA, TIPOS_DE_AVISO } from '../constants';
import { contarNaoLidas, deveNotificar, trechoDaMensagem } from '../lib/avisos';
import { TEXTOS_AVISOS as T } from '../lib/avisos-textos';
import { nomeDaConversa } from '../lib/inbox';
import { tocarSomDeAviso } from '../lib/som-de-aviso';
import { assinarVistas, lerVistas, marcarVista } from '../lib/vistas';
import { inboxKeys } from '../query-keys';
import { useConversa, useConversas } from './use-inbox';

/** Estado atual da permissão de notificação do navegador. */
export function permissaoDoNavegador() {
  return typeof Notification === 'undefined' ? PERMISSOES.INDISPONIVEL : Notification.permission;
}

const abaEmFoco = () => document.visibilityState === 'visible' && document.hasFocus();

/**
 * Devolve `aoReceberConversa`, para ligar em `useInboxTempoReal({ onConversa })`. A conversa
 * aberta vem da URL do inbox, lida na hora de decidir: o estado do React só muda depois que a tela
 * redesenha, e uma mensagem nesse intervalo geraria aviso da conversa que acabou de abrir.
 */
export function useAvisosDoInbox() {
  const { user, authApi } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const avisadas = useRef(new Set());
  const estado = useRef({});

  useEffect(() => {
    estado.current = { usuarioId: user?.id, navigate };
  });

  return useCallback(
    async (aviso) => {
      if (aviso.tipo !== TIPOS_DE_AVISO.MENSAGEM) {
        return;
      }

      let conversa;

      try {
        conversa = await queryClient.fetchQuery({
          queryKey: inboxKeys.cabecalho(aviso.conversaId),
          queryFn: ({ signal }) => obterConversa(authApi, aviso.conversaId, { signal }),
          staleTime: 0,
        });
      } catch {
        // Sem acesso (404) ou rede fora: sem aviso, a lista se atualiza sozinha.
        return;
      }

      const { usuarioId, navigate: ir } = estado.current;
      const aberta = new URLSearchParams(window.location.search).get(PARAMETRO_DA_CONVERSA);

      if (
        !deveNotificar({
          aviso,
          conversa,
          usuarioId,
          abaEmFoco: abaEmFoco(),
          conversaAbertaId: aberta,
        })
      ) {
        return;
      }

      const mensagemId = conversa.ultimaMensagem.id;

      if (avisadas.current.has(mensagemId)) {
        return;
      }

      avisadas.current.add(mensagemId);

      if (avisadas.current.size > MENSAGENS_AVISADAS_LEMBRADAS) {
        avisadas.current.delete(avisadas.current.values().next().value);
      }

      if (lerPreferencia(CHAVE_DO_SOM) === true) {
        tocarSomDeAviso();
      }

      if (permissaoDoNavegador() !== PERMISSOES.CONCEDIDA) {
        return;
      }

      try {
        const nome = nomeDaConversa(conversa);
        const notificacao = new Notification(T.tituloDaNotificacao(nome), {
          body: trechoDaMensagem(conversa.ultimaMensagem.resumo) ?? T.mensagemSemTexto,
          tag: `inbox-${conversa.id}`,
          renotify: true,
          silent: true,
        });

        notificacao.onclick = () => {
          window.focus();
          notificacao.close();

          ir(
            `${ROTAS_ATENDIMENTO.INBOX}?${PARAMETRO_DA_CONVERSA}=${encodeURIComponent(conversa.id)}`,
          );
        };
      } catch {
        // Alguns navegadores (celular) só aceitam notificação pelo service worker.
      }
    },
    [authApi, queryClient],
  );
}

/** As mensagens já vistas por quem está logado (muda ao abrir uma conversa). */
export function useVistas() {
  const { user } = useAuth();

  return useSyncExternalStore(
    assinarVistas,
    () => lerVistas(user?.id),
    () => lerVistas(undefined),
  );
}

/** Quantas conversas têm mensagem não lida (entre as já carregadas) e se há mais páginas. */
export function useContadorDoInbox() {
  const { data, hasNextPage } = useConversas();
  const vistas = useVistas();
  const conversas = data?.pages.flatMap((pagina) => pagina.itens) ?? [];

  return { total: contarNaoLidas(conversas, vistas), maisPaginas: Boolean(hasNextPage) };
}

/**
 * Marca como vista a última mensagem da conversa aberta enquanto a aba está em foco, e de novo
 * quando mensagem nova chega ou a aba volta ao foco.
 *
 * @param {string | null} conversaId
 */
export function useMarcarComoVista(conversaId) {
  const { user } = useAuth();
  const { data } = useConversa(conversaId);
  const ultimaId = data?.ultimaMensagem?.id;
  const usuarioId = user?.id;

  useEffect(() => {
    if (!conversaId || !ultimaId) {
      return undefined;
    }

    const marcar = () => {
      if (abaEmFoco()) {
        marcarVista(usuarioId, conversaId, ultimaId);
      }
    };

    marcar();
    window.addEventListener('focus', marcar);
    document.addEventListener('visibilitychange', marcar);

    return () => {
      window.removeEventListener('focus', marcar);
      document.removeEventListener('visibilitychange', marcar);
    };
  }, [conversaId, ultimaId, usuarioId]);
}
