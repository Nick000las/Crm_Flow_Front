/**
 * @file Conversa com o assistente de configuração (Negócio M8.2) de uma tela: disponibilidade,
 * turnos e gravação da proposta. A conversa vive aqui, só em memória, e vai inteira a cada turno.
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  listarAlvosDoAssistente,
  pedirProposta,
  salvarProposta,
} from '../api/assistente-configuracao.api';
import {
  alvoDisponivel,
  avisoQueEsconde,
  comFalaDoCliente,
  CONVERSA_VAZIA,
  conversaCheia,
  conversaRespondida,
  podeUsarAssistente,
  propostaDaConversa,
} from '../lib/assistente-configuracao';
import { crmKeys } from '../query-keys';

/** O que o assistente configura e se dá para conversar agora; só busca para quem pode usá-lo. */
export function useAlvosDoAssistente() {
  const { authApi, user } = useAuth();

  return useQuery({
    queryKey: crmKeys.alvosDoAssistente(),
    queryFn: ({ signal }) => listarAlvosDoAssistente(authApi, { signal }),
    enabled: podeUsarAssistente(user),
  });
}

/**
 * @param {{
 *   alvo: string,
 *   chaveDosDados: readonly unknown[],
 *   onAviso: (texto: string) => void,
 *   onSalvo?: (item: any, proposta: any) => void,
 * }} opcoes `chaveDosDados`: a query da tela, relida depois de gravar. `onSalvo`: o que fazer com o
 *   item gravado, no lugar do aviso padrão (a regra de comissão segue para a prévia)
 */
export function useAssistenteConfiguracao({ alvo, chaveDosDados, onAviso, onSalvo }) {
  const { authApi, user } = useAuth();
  const queryClient = useQueryClient();
  const [conversa, setConversa] = useState(CONVERSA_VAZIA);
  const [texto, setTexto] = useState('');
  const podeUsar = podeUsarAssistente(user);

  // Erro aqui só esconde o campo: a tela não depende do assistente.
  const alvosQuery = useAlvosDoAssistente();
  const propor = useMutation({
    mutationFn: (mensagens) => pedirProposta(authApi, { alvo, mensagens }),
  });
  const salvar = useMutation({
    mutationFn: (proposta) => salvarProposta(authApi, proposta),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chaveDosDados }),
  });
  const ocupado = propor.isPending || salvar.isPending;

  function recomecar() {
    setConversa(CONVERSA_VAZIA);
    setTexto('');
    propor.reset();
    salvar.reset();
  }

  function enviar() {
    if (ocupado || !texto.trim() || conversaCheia(conversa.mensagens)) {
      return;
    }

    salvar.reset();

    propor.mutate(comFalaDoCliente(conversa.mensagens, texto), {
      onSuccess: (resposta, enviadas) => {
        setConversa(conversaRespondida(enviadas, resposta));
        setTexto('');
      },
      onError: (erro) => {
        const aviso = avisoQueEsconde(erro);

        if (aviso) {
          queryClient.setQueryData(crmKeys.alvosDoAssistente(), (atual) => ({
            ...atual,
            disponivel: false,
          }));

          onAviso(aviso);
        }
      },
    });
  }

  /** @param {Record<string, any>} [ajustes] campos que o DONO mudou na prévia */
  function confirmar(ajustes = {}) {
    const proposta = propostaDaConversa(conversa);

    if (ocupado || !proposta) {
      return;
    }

    const ajustada = { ...proposta, dados: { ...proposta.dados, ...ajustes } };

    salvar.mutate(ajustada, {
      onSuccess: (item) => {
        // O que foi dito para um item não vale para o próximo.
        recomecar();

        if (onSalvo) {
          onSalvo(item, proposta);

          return;
        }

        onAviso(proposta.acao === 'alterar' ? 'Regra salva.' : 'Regra criada.');
      },
    });
  }

  return {
    visivel: podeUsar && alvoDisponivel(alvosQuery.data, alvo),
    mensagens: conversa.mensagens,
    proposta: propostaDaConversa(conversa),
    cheia: conversaCheia(conversa.mensagens),
    texto,
    setTexto,
    enviando: propor.isPending,
    salvando: salvar.isPending,
    erroDoTurno: propor.error,
    erroAoSalvar: salvar.error,
    enviar,
    confirmar,
    recomecar,
  };
}
