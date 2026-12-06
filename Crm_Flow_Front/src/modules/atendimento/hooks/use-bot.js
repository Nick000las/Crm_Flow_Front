/**
 * @file Hooks TanStack Query da chave do bot no Atendimento: leitura e ligar/desligar (geral e por canal) com atualização otimista.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { definirBotDoCanal, definirBotGeral, obterConfiguracaoBot } from '../api/bot.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { aplicarChaveDoCanal, aplicarChaveGeral } from '../lib/bot';
import { atendimentoKeys } from '../query-keys';

/**
 * Configuração do bot. Só DONO e com a flag `atendimento.ia`; fora disso a busca
 * não sai (o componente mostra a mensagem de papel, sem ficar carregando).
 */
export function useConfiguracaoBot() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: atendimentoKeys.botConfiguracao(),
    queryFn: ({ signal }) => obterConfiguracaoBot(authApi, { signal }),
    enabled: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
  });
}

/**
 * A tela muda na hora. Se o back recusar, volta ao estado anterior. Ao terminar
 * (com ou sem erro), relê a configuração para mostrar o que está gravado.
 *
 * @param {(variaveis: any) => Promise<unknown>} gravar
 * @param {(atual: any, variaveis: any) => any} aplicar
 */
function useAlterarBot(gravar, aplicar) {
  const queryClient = useQueryClient();
  const chave = atendimentoKeys.botConfiguracao();

  return useMutation({
    mutationFn: gravar,
    onMutate: async (variaveis) => {
      await queryClient.cancelQueries({ queryKey: chave });

      const anterior = queryClient.getQueryData(chave);

      queryClient.setQueryData(chave, (atual) => aplicar(atual, variaveis));

      return { anterior };
    },
    onError: (_erro, _variaveis, contexto) => {
      queryClient.setQueryData(chave, contexto?.anterior);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: chave }),
  });
}

/** `mutate({ ligado })`. */
export function useDefinirBotGeral() {
  const { authApi } = useAuth();

  return useAlterarBot(
    ({ ligado }) => definirBotGeral(authApi, ligado),
    (atual, { ligado }) => aplicarChaveGeral(atual, ligado),
  );
}

/** `mutate({ canalId, ligado })`. */
export function useDefinirBotDoCanal() {
  const { authApi } = useAuth();

  return useAlterarBot(
    ({ canalId, ligado }) => definirBotDoCanal(authApi, canalId, ligado),
    (atual, { canalId, ligado }) => aplicarChaveDoCanal(atual, canalId, ligado),
  );
}
