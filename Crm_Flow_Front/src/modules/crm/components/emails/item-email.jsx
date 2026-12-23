/**
 * @file Um e-mail na ficha do lead: quem, quando, estado do envio, texto, anexos e as ações
 * (responder o recebido, tentar de novo o que falhou).
 */
import { useEffect, useRef } from 'react';
import { ArrowDownLeft, ArrowUpRight, Reply, RotateCcw } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import {
  assuntoDoEmail,
  ehRecebido,
  ESTADO_EMAIL,
  motivoDaFalha,
  nomeDoRemetente,
  seloDoEstado,
} from '../../lib/emails';
import { textoDoInstante } from '../../lib/pendencias-anonimizacao';
import { ConteudoDoEmail } from './conteudo-do-email';

/**
 * @param {{
 *   email: import('../../api/emails.api').EmailDoLead,
 *   destacado?: boolean,
 *   onResponder?: () => void,
 *   onReenviar?: () => void,
 * }} props sem as ações quando a pessoa não pode enviar
 */
export function ItemEmail({ email, destacado = false, onResponder, onReenviar }) {
  const itemRef = useRef(null);
  const recebido = ehRecebido(email);
  const selo = seloDoEstado(email);
  const falha = motivoDaFalha(email);
  const Seta = recebido ? ArrowDownLeft : ArrowUpRight;

  useEffect(() => {
    if (destacado) {
      itemRef.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [destacado]);

  return (
    <li
      className={cn(
        'grid gap-3 rounded-xl border bg-card px-4 py-3.5',
        destacado ? 'border-primary/50' : 'border-border',
      )}
      ref={itemRef}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div className="grid min-w-0 gap-0.5">
          <h3 className="text-sm font-medium break-words">{assuntoDoEmail(email)}</h3>
          <p className="text-xs break-words text-muted-foreground">
            <Seta
              aria-hidden="true"
              className={cn(
                'mr-1 inline size-3.5 align-[-3px]',
                recebido ? 'text-success' : 'text-info',
              )}
            />
            {recebido
              ? `Recebido de ${nomeDoRemetente(email)}`
              : `Enviado por ${email.autor?.nome ?? 'usuário removido'}${email.destinatario ? ` para ${email.destinatario}` : ''}`}
            {' · '}
            <time className="tabular-nums" dateTime={email.criadoEm}>
              {textoDoInstante(email.criadoEm)}
            </time>
          </p>
          {email.outroRemetente && email.remetente && (
            <p className="text-xs break-words text-warning">
              Veio de outro endereço: {email.remetente}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {email.automatica && (
            <span className="text-xs text-muted-foreground">Resposta automática</span>
          )}
          {selo && <Badge variant={selo.variante}>{selo.rotulo}</Badge>}
        </div>
      </div>

      <ConteudoDoEmail email={email} />

      {falha && <p className="text-xs text-destructive">{falha}</p>}

      {recebido && onResponder && (
        <div>
          <Button onClick={onResponder} size="sm" type="button" variant="outline">
            <Reply aria-hidden="true" />
            Responder<span className="sr-only"> {assuntoDoEmail(email)}</span>
          </Button>
        </div>
      )}
      {email.estado === ESTADO_EMAIL.FALHOU && onReenviar && (
        <div>
          <Button onClick={onReenviar} size="sm" type="button" variant="outline">
            <RotateCcw aria-hidden="true" />
            Tentar de novo<span className="sr-only"> {assuntoDoEmail(email)}</span>
          </Button>
        </div>
      )}
    </li>
  );
}
