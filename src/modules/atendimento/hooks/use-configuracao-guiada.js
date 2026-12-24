/**
 * @file Hook da configuração guiada do bot (S2-G10): junta os dados reais já lidos pelos hooks das
 * telas (canais, instruções, rotinas, testes, chave do bot), guarda os pulos em `localStorage` e
 * liga o bot (geral e números ativos, pela lista que o back devolve ao ligar) com a conferência da configuração como trava. O back aplica
 * a mesma trava ao ligar (409 `BOT_NAO_PODE_LIGAR`): a recusa relê a conferência e os testes para
 * a tela mostrar o que bloqueia.
 */
import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { lerPreferencia, salvarPreferencia } from '@/lib/preferencia-local';

import { definirBotDoCanal, definirBotGeral } from '../api/bot.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import {
  alternarPulo,
  chaveLocalDaConfiguracao,
  estadoDosPassos,
  lerEstadoLocal,
  numerosParaLigar,
  ouroReprovadoNaUltimaExecucao,
  PASSOS,
  recusaDeLigar,
  rotinasParaAtivar,
} from '../lib/configuracao-guiada';
import { motivoDoBloqueio } from '../lib/uso-ia';
import { atendimentoKeys } from '../query-keys';
import { useConfiguracaoBot } from './use-bot';
import { useCanais } from './use-canais';
import { useInstrucoes } from './use-instrucoes';
import { useRotinas } from './use-rotinas';
import { useConferenciaDaConfiguracao, useSituacaoDosTestes } from './use-testes-do-bot';
import { useUsoIa } from './use-uso-ia';

/**
 * @param {string | null} passoAtual passo aberto; a conferência só é lida no passo de ligar
 */
export function useConfiguracaoGuiada(passoAtual) {
  const { authApi, user } = useAuth();
  const queryClient = useQueryClient();
  const ehDono = podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user);
  const chave = chaveLocalDaConfiguracao(user?.tenantId, user?.id);
  const [local, setLocal] = useState(() => lerEstadoLocal(lerPreferencia(chave)));

  const canais = useCanais();
  const instrucoes = useInstrucoes();
  const rotinas = useRotinas();
  const testes = useSituacaoDosTestes();
  const bot = useConfiguracaoBot();
  const usoIa = useUsoIa(null);
  const conferencia = useConferenciaDaConfiguracao(passoAtual === PASSOS.LIGAR);

  const consultas = [canais, instrucoes, rotinas, testes, bot];
  const passos = useMemo(
    () =>
      estadoDosPassos(
        {
          canais: canais.data,
          instrucoes: instrucoes.data,
          rotinas: rotinas.data,
          situacaoDosTestes: testes.data,
          bot: bot.data,
        },
        local,
      ),
    [canais.data, instrucoes.data, rotinas.data, testes.data, bot.data, local],
  );

  const gravarLocal = useCallback(
    (proximo) => {
      setLocal(proximo);
      salvarPreferencia(chave, proximo);
    },
    [chave],
  );

  const ligar = useMutation({
    mutationFn: async () => {
      // A lista vem da resposta: a da tela pode ser de antes de conectar o número.
      const configuracao = await definirBotGeral(authApi, true);
      let atual = configuracao;

      for (const numero of numerosParaLigar(configuracao)) {
        atual = await definirBotDoCanal(authApi, numero.id, true);
      }

      return atual;
    },
    onError: (erro) => {
      if (recusaDeLigar(erro)) {
        queryClient.invalidateQueries({ queryKey: atendimentoKeys.conferenciaDaConfiguracao() });
        queryClient.invalidateQueries({ queryKey: atendimentoKeys.testesDoBot() });
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: atendimentoKeys.botConfiguracao() }),
  });
  const ouroReprovado = useMemo(() => ouroReprovadoNaUltimaExecucao(testes.data), [testes.data]);

  return {
    ehDono,
    passos,
    local,
    conferencia,
    ouroReprovado,
    ligar,
    // Se a leitura do uso falhar, não bloqueia: quem recusa é o back.
    iaParada: usoIa.data ? motivoDoBloqueio(usoIa.data) : null,
    paraAtivar: rotinasParaAtivar(rotinas.data),
    carregando: [...consultas, usoIa].some(
      (consulta) => consulta.isPending && consulta.fetchStatus !== 'idle',
    ),
    erro: consultas.find((consulta) => consulta.error)?.error ?? null,
    pularPasso: (passo, pulado) => gravarLocal(alternarPulo(local, passo, pulado)),
    marcarTeste: (testei) => gravarLocal({ ...local, testeiNoSimulador: testei }),
  };
}
