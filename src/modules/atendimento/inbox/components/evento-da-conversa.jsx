/**
 * @file Evento na linha do tempo da conversa (S1-E03): "Fulano transferiu para Beltrano" com a
 * nota, entre as mensagens; o transbordo para a equipe (S1-D04) com o termo que o disparou.
 */
import { ArrowRightLeft, Hand, ShieldAlert, Shuffle, UserCheck } from 'lucide-react';

import { GATILHOS_DE_TRANSBORDO, TIPOS_DE_EVENTO } from '../constants';
import { detalheDoEvento, horaDaMensagem, textoDoEvento } from '../lib/inbox';

const CLASSE_DO_ICONE = 'size-3.5 shrink-0';

/** @param {{ evento: import('../api/inbox.api').EventoDaConversa }} props */
function IconeDoEvento({ evento }) {
  if (evento.tipo === TIPOS_DE_EVENTO.TRANSFERENCIA) {
    return <ArrowRightLeft aria-hidden="true" className={CLASSE_DO_ICONE} />;
  }

  if (
    evento.tipo === TIPOS_DE_EVENTO.ROTEAMENTO ||
    evento.tipo === TIPOS_DE_EVENTO.REENCAMINHAMENTO
  ) {
    return <Shuffle aria-hidden="true" className={CLASSE_DO_ICONE} />;
  }

  if (evento.tipo !== TIPOS_DE_EVENTO.TRANSBORDO) {
    return <UserCheck aria-hidden="true" className={CLASSE_DO_ICONE} />;
  }

  return evento.transbordo?.gatilho === GATILHOS_DE_TRANSBORDO.PALAVRA_DE_RISCO ? (
    <ShieldAlert aria-hidden="true" className={CLASSE_DO_ICONE} />
  ) : (
    <Hand aria-hidden="true" className={CLASSE_DO_ICONE} />
  );
}

/**
 * @param {{ evento: import('../api/inbox.api').EventoDaConversa, itemAnimado?: string }} props
 *   `itemAnimado`: a chave do item na `ListaAnimada`.
 */
export function EventoDaConversa({ evento, itemAnimado }) {
  const detalhe = detalheDoEvento(evento);

  return (
    <li
      className="mx-auto grid max-w-[90%] justify-items-center gap-0.5 text-center text-xs text-muted-foreground"
      data-item-animado={itemAnimado}
      data-evento={evento.tipo}
    >
      <span className="inline-flex items-center gap-1.5">
        <IconeDoEvento evento={evento} />
        <span>
          {textoDoEvento(evento)}
          {detalhe ? ': ' : ''}
          {detalhe && <span className="text-foreground">{detalhe}</span>}
        </span>
        <span className="shrink-0 text-2xs whitespace-nowrap tabular-nums">
          {horaDaMensagem(evento.criadoEm)}
        </span>
      </span>
    </li>
  );
}
