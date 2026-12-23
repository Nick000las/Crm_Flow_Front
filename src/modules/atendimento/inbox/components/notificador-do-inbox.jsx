/**
 * @file Mantém o socket do inbox e os avisos ao atendente (notificação do navegador, som e
 * contador) em qualquer tela do app. Não renderiza nada. Dentro do inbox, a própria tela cuida
 * do socket: aqui ele fica desligado para não abrir duas conexões.
 */
import { useLocation } from 'react-router-dom';

import { ROTAS_ATENDIMENTO } from '../../constants';
import { useAvisosDoInbox } from '../hooks/use-avisos-do-inbox';
import { usePodeUsarInbox } from '../hooks/use-inbox';
import { useInboxTempoReal } from '../hooks/use-inbox-tempo-real';

export function NotificadorDoInbox() {
  const { pathname } = useLocation();
  const aoReceberConversa = useAvisosDoInbox();
  const noInbox = pathname.startsWith(ROTAS_ATENDIMENTO.INBOX);

  useInboxTempoReal({
    ativo: usePodeUsarInbox() && !noInbox,
    onConversa: aoReceberConversa,
  });

  return null;
}
