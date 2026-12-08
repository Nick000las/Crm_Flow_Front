/**
 * @file Hooks do simulador de conversa (S1-G06): a rodada de teste, o catálogo enviado junto e a
 * contagem da espera depois do 429.
 */
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { CRM_FEATURES } from '@/modules/crm/constants';

import { listarCatalogoDoSimulador, simularRodada } from '../api/simulador.api';
import { atendimentoKeys } from '../query-keys';

const INTERVALO_MS = 1000;

/** `mutate(corpo)`. Todo pedido pode gastar IA, então o uso do mês é relido ao terminar. */
export function useSimularRodada() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => simularRodada(authApi, corpo),
    onSettled: () => queryClient.invalidateQueries({ queryKey: atendimentoKeys.usoIaTodos() }),
  });
}

/**
 * Catálogo ativo do CRM, relido ao abrir a seção. `disponivel: false` sem o módulo CRM ou a flag
 * `crm.catalogo`: a busca não sai e o teste roda sem preços.
 */
export function useCatalogoDoSimulador() {
  const { authApi, user } = useAuth();
  const disponivel = podeVer({ moduleKey: 'crm', feature: CRM_FEATURES.CATALOGO }, user);
  const consulta = useQuery({
    queryKey: atendimentoKeys.catalogoDoSimulador(),
    queryFn: ({ signal }) => listarCatalogoDoSimulador(authApi, { signal }),
    enabled: disponivel,
    refetchOnMount: 'always',
  });

  return {
    disponivel,
    itens: consulta.data?.itens ?? [],
    truncado: Boolean(consulta.data?.truncado),
    carregando: disponivel && consulta.isPending,
    erro: consulta.isError && !consulta.data,
  };
}

/**
 * Contagem até o prazo do 429 (guarda o instante, não um contador).
 *
 * @returns {{ restantes: number, esperar: (segundos: number) => void }}
 */
export function useEsperaDoSimulador() {
  const [prazo, setPrazo] = useState(0);
  const [agora, setAgora] = useState(0);
  const restantes = Math.max(0, Math.ceil((prazo - agora) / INTERVALO_MS));
  const esperando = restantes > 0;

  useEffect(() => {
    if (!esperando) {
      return undefined;
    }

    const intervalo = setInterval(() => setAgora(Date.now()), INTERVALO_MS);

    return () => clearInterval(intervalo);
  }, [esperando]);

  function esperar(segundos) {
    const inicio = Date.now();

    setAgora(inicio);
    setPrazo(inicio + segundos * INTERVALO_MS);
  }

  return { restantes, esperar };
}
