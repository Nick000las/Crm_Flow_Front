/**
 * @file Ícone acessível do Assistente (`autor.papel === 'BOT'`) exibido ao lado do autor no
 * histórico e nas atividades do CRM.
 */
import { Bot } from 'lucide-react';

import { cn } from '@/lib/utils';

import { ehAssistente } from '../lib/autoria';

/**
 * Ícone do Assistente ao lado do nome do autor (histórico, atividades).
 * Só aparece com `autor.papel === 'BOT'` (`ehAssistente`), nunca pelo
 * nome. O nome continua no texto; o leitor de tela ouve "(automático)".
 *
 * @param {{ autor: { papel?: string } | null | undefined, className?: string }} props
 */
export function MarcaAssistente({ autor, className }) {
  if (!ehAssistente(autor)) {
    return null;
  }

  return (
    <>
      <Bot
        aria-hidden="true"
        className={cn('inline size-3.5 shrink-0 align-[-3px] text-muted-foreground', className)}
      />
      <span className="sr-only">(automático) </span>
    </>
  );
}
