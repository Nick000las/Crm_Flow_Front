/**
 * @file Hooks do painel lateral da conversa (S2-E03): o resumo da pessoa (um bloco, uma query) e
 * a abertura do painel, que é fixo ao lado da conversa nas telas largas (preferência salva) e
 * gaveta nas estreitas (sempre fechada ao abrir a conversa).
 */
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';

import { useAuth } from '@/hooks/useAuth';
import { lerPreferencia, salvarPreferencia } from '@/lib/preferencia-local';
import { crmKeys } from '@/modules/crm/query-keys';

import { obterResumoDaPessoa } from '../api/painel-da-conversa.api';
import {
  CHAVE_DA_PREFERENCIA_DO_PAINEL,
  LARGURA_DO_PAINEL_FIXO_PX,
  painelAbertoPorPadrao,
} from '../lib/painel-da-conversa';

/**
 * Oportunidades abertas da pessoa com o orçamento mais recente. Sem `pessoaId` (conversa sem
 * pessoa ligada) ou com `enabled: false`, nem busca.
 *
 * @param {string | null | undefined} pessoaId
 * @param {{ enabled?: boolean }} [opcoes]
 */
export function useResumoDaPessoa(pessoaId, { enabled = true } = {}) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.resumoParaConversa(pessoaId),
    queryFn: ({ signal }) => obterResumoDaPessoa(authApi, pessoaId, { signal }),
    enabled: Boolean(pessoaId) && enabled,
  });
}

const CONSULTA_DE_LARGURA = `(min-width: ${LARGURA_DO_PAINEL_FIXO_PX}px)`;

/** @param {() => void} aviso */
function assinarLargura(aviso) {
  const media = window.matchMedia?.(CONSULTA_DE_LARGURA);

  media?.addEventListener('change', aviso);

  return () => media?.removeEventListener('change', aviso);
}

const larguraAtual = () => Boolean(window.matchMedia?.(CONSULTA_DE_LARGURA).matches);

/** A tela tem largura para o painel ficar ao lado da conversa? */
export function useTelaLarga() {
  return useSyncExternalStore(assinarLargura, larguraAtual, () => false);
}

/**
 * Estado de abrir e fechar o painel: nas telas largas, a preferência salva (abre por padrão);
 * nas estreitas, uma gaveta que começa fechada. `alternar` serve aos dois.
 */
export function useAberturaDoPainel() {
  const larga = useTelaLarga();
  const [preferencia, setPreferencia] = useState(() =>
    lerPreferencia(CHAVE_DA_PREFERENCIA_DO_PAINEL),
  );
  const [gaveta, setGaveta] = useState(false);
  const { pathname } = useLocation();
  const [rota, setRota] = useState(pathname);
  const fixoAberto = painelAbertoPorPadrao(preferencia);

  // A ficha é uma rota filha que abre outro painel modal: com a gaveta ainda aberta, os dois se
  // sobrepõem e um engole os cliques do outro. Trocar de rota fecha a gaveta.
  if (rota !== pathname) {
    setRota(pathname);
    setGaveta(false);
  }

  const alternar = useCallback(() => {
    if (larga) {
      const proxima = !fixoAberto;

      setPreferencia(proxima);
      salvarPreferencia(CHAVE_DA_PREFERENCIA_DO_PAINEL, proxima);
    } else {
      setGaveta((aberta) => !aberta);
    }
  }, [larga, fixoAberto]);

  return {
    larga,
    aberto: larga ? fixoAberto : gaveta,
    alternar,
    fechar: useCallback(() => (larga ? undefined : setGaveta(false)), [larga]),
  };
}
