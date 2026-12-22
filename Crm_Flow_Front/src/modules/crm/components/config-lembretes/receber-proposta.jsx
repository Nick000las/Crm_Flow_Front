/**
 * @file Entrega à tela a proposta que o DONO quis ajustar no roteiro (Negócio M8.4), vinda no estado
 * da navegação. Monte-o só com os dados da tela carregados; não mostra nada.
 */
import { useEffect, useEffectEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * @param {{
 *   alvo: string,
 *   onProposta: (proposta: import('../../api/assistente-configuracao.api').Proposta) => void,
 * }} props `onProposta`: o mesmo que o "Ajustar" da tela faz
 */
export function ReceberProposta({ alvo, onProposta }) {
  const navigate = useNavigate();
  const { pathname, search, hash, state } = useLocation();
  const recebida = state?.propostaDoAssistente;
  const proposta = recebida?.alvo === alvo ? recebida.proposta : null;
  const entregar = useEffectEvent((atual) => {
    // Sai do histórico: recarregar ou voltar não reabre o formulário.
    navigate({ pathname, search, hash }, { replace: true, state: null });
    onProposta(atual);
  });

  useEffect(() => {
    if (proposta) {
      entregar(proposta);
    }
  }, [proposta]);

  return null;
}
