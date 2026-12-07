/**
 * @file Evento na linha do tempo da conversa (S1-E03): "Fulano transferiu para Beltrano" com a
 * nota, entre as mensagens.
 */
import { ArrowRightLeft, UserCheck } from 'lucide-react';

import { TIPOS_DE_EVENTO } from '../constants';
import { horaDaMensagem, textoDoEvento } from '../lib/inbox';

/** @param {{ evento: import('../api/inbox.api').EventoDaConversa }} props */
export function EventoDaConversa({ evento }) {
  const Icone = evento.tipo === TIPOS_DE_EVENTO.TRANSFERENCIA ? ArrowRightLeft : UserCheck;

  return (
    <li
      className="mx-auto grid max-w-[90%] justify-items-center gap-0.5 text-center text-xs text-muted-foreground"
      data-evento={evento.tipo}
    >
      <span className="inline-flex items-center gap-1.5">
        <Icone aria-hidden="true" className="size-3.5 shrink-0" />
        <span>
          {textoDoEvento(evento)}
          {evento.nota ? ': ' : ''}
          {evento.nota && <span className="text-foreground">{evento.nota}</span>}
        </span>
        <span className="text-2xs tabular-nums">{horaDaMensagem(evento.criadoEm)}</span>
      </span>
    </li>
  );
}
