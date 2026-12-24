/**
 * @file Conexão do inbox com o socket `/atendimento` (C12), no mesmo padrão de conexão e
 * autenticação do Kanban: cada aviso só com ids invalida as queries afetadas e a tela relê pela
 * API; ao reconectar, relê tudo.
 */
import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import {
  caiuPeloServidor,
  ESPERA_DA_RENOVACAO_MS,
  TENTATIVAS_DE_RENOVACAO,
} from '@/lib/tempo-real';
import { API_BASE_URL } from '@/services/api';

import {
  AVISOS_LEMBRADOS,
  ESPERA_PARA_RECONECTAR_MS,
  SOCKET_DO_ATENDIMENTO,
  TIPOS_DE_AVISO,
} from '../constants';
import { criarMemoriaDeAvisos, queriesDoAviso } from '../lib/tempo-real';
import { inboxKeys } from '../query-keys';

/** Estados da conexão. Só `reconectando` e `indisponivel` aparecem na tela. */
export const ESTADOS_DO_TEMPO_REAL = Object.freeze({
  CONECTANDO: 'conectando',
  CONECTADO: 'conectado',
  RECONECTANDO: 'reconectando',
  INDISPONIVEL: 'indisponivel',
});

const E = ESTADOS_DO_TEMPO_REAL;

/**
 * @param {{
 *   ativo: boolean,
 *   onAviso?: (aviso: { tipo: string, conversaId: string, codigo?: string }) => void,
 *   onConversa?: (aviso: { tipo: string, conversaId: string, mensagemId?: string }) => void,
 *   onAcessoRevogado?: (conversaId: string) => void,
 * }} opcoes  `onAviso` recebe os avisos de tipo `aviso` (com `codigo`); `onConversa`, todo
 *   aviso novo (já sem repetidos), para quem notifica o atendente.
 * @returns {string} um valor de `ESTADOS_DO_TEMPO_REAL`
 */
export function useInboxTempoReal({ ativo, onAviso, onConversa, onAcessoRevogado }) {
  const { accessToken, authApi } = useAuth();
  const queryClient = useQueryClient();
  const [estado, setEstado] = useState(E.CONECTANDO);
  const callbacks = useRef({ onAviso, onConversa, onAcessoRevogado });

  useEffect(() => {
    callbacks.current = { onAviso, onConversa, onAcessoRevogado };
  }, [onAviso, onConversa, onAcessoRevogado]);

  useEffect(() => {
    if (!ativo || !accessToken) {
      return undefined;
    }

    let vivo = true;
    let conexao;
    let espera;
    let renovando = false;
    let falhasAoRenovar = 0;
    let jaConectou = false;
    const memoria = criarMemoriaDeAvisos(AVISOS_LEMBRADOS);

    const releTudo = () => queryClient.invalidateQueries({ queryKey: inboxKeys.all() });

    async function renovarSessao() {
      if (renovando || !vivo) {
        return;
      }

      renovando = true;

      const token = await authApi.refreshAccessToken();

      renovando = false;

      if (!vivo) {
        return;
      }

      if (token) {
        falhasAoRenovar = 0;
        conexao.auth = { accessToken: token };
        conexao.connect();

        return;
      }

      // Sessão encerrada desmonta tudo; ainda aqui, foi a rede ou o servidor reiniciando.
      setEstado(E.INDISPONIVEL);
      falhasAoRenovar += 1;

      if (falhasAoRenovar < TENTATIVAS_DE_RENOVACAO) {
        window.clearTimeout(espera);
        espera = window.setTimeout(renovarSessao, ESPERA_DA_RENOVACAO_MS);
      }
    }

    function aoConectar() {
      setEstado(E.CONECTADO);

      // Na primeira conexão a tela acabou de buscar; nas seguintes, pode ter perdido aviso.
      if (jaConectou) {
        void releTudo();
      }

      jaConectou = true;
    }

    function aoReceberAviso(aviso) {
      if (!aviso?.conversaId || !memoria.ehNovo(aviso.id)) {
        return;
      }

      for (const queryKey of queriesDoAviso(aviso)) {
        void queryClient.invalidateQueries({ queryKey });
      }

      if (aviso.tipo === TIPOS_DE_AVISO.AVISO) {
        callbacks.current.onAviso?.(aviso);
      }

      callbacks.current.onConversa?.(aviso);
    }

    function aoPerderAcesso(evento) {
      const conversaId = evento?.conversaId;

      if (!conversaId) {
        return;
      }

      queryClient.removeQueries({ queryKey: inboxKeys.conversa(conversaId) });
      void queryClient.invalidateQueries({ queryKey: inboxKeys.listas() });
      void queryClient.invalidateQueries({ queryKey: inboxKeys.contagens() });
      callbacks.current.onAcessoRevogado?.(conversaId);
    }

    import('socket.io-client')
      .then(({ io }) => {
        if (!vivo) {
          return;
        }

        const url = new URL(API_BASE_URL);

        conexao = io(`${url.origin}${SOCKET_DO_ATENDIMENTO.NAMESPACE}`, {
          path: `${url.pathname.replace(/\/$/, '')}/socket.io`,
          auth: { accessToken },
          transports: ['websocket'],
          autoConnect: false,
          forceNew: true,
        });

        setEstado(E.CONECTANDO);
        conexao.on('connect', aoConectar);

        conexao.on('disconnect', (motivo) => {
          setEstado(E.RECONECTANDO);

          if (caiuPeloServidor(motivo)) {
            void renovarSessao();
          }
        });

        conexao.on('realtime:unavailable', () => setEstado(E.RECONECTANDO));

        conexao.on('realtime:ready', () => {
          setEstado(E.CONECTADO);
          void releTudo();
        });

        conexao.on(SOCKET_DO_ATENDIMENTO.EVENTO_CONVERSA, aoReceberAviso);
        conexao.on(SOCKET_DO_ATENDIMENTO.EVENTO_ACESSO_REVOGADO, aoPerderAcesso);
        conexao.on(SOCKET_DO_ATENDIMENTO.EVENTO_SESSAO_EXPIRADA, renovarSessao);

        conexao.on('connect_error', (erro) => {
          const codigo = erro?.data?.code;

          if (codigo === 'AUTH_TOKEN_INVALID') {
            setEstado(E.RECONECTANDO);
            void renovarSessao();
          } else if (codigo === 'FORBIDDEN') {
            setEstado(E.INDISPONIVEL);
          } else {
            setEstado(E.RECONECTANDO);

            if (codigo === 'REALTIME_UNAVAILABLE') {
              window.clearTimeout(espera);

              espera = window.setTimeout(() => {
                if (vivo) {
                  conexao.connect();
                }
              }, ESPERA_PARA_RECONECTAR_MS);
            }
          }
        });

        conexao.connect();
      })
      .catch(() => {
        if (vivo) {
          setEstado(E.INDISPONIVEL);
        }
      });

    return () => {
      vivo = false;
      window.clearTimeout(espera);
      conexao?.disconnect();
      conexao?.removeAllListeners();
    };
  }, [ativo, accessToken, authApi, queryClient]);

  return estado;
}
