/**
 * @file O que espera uma data nesta assinatura (M9.2): teste, troca, pausa e cancelamento, com o botão
 * de desfazer cada um.
 */
import { CalendarClock } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

import { CANCELADA, PAUSADA, rotuloDoCiclo, textoDosAddons, textoDoValor } from '../lib/ciclo';

const volta = (voltaEm) => (voltaEm ? `Volta em ${formatarDia(voltaEm)}.` : 'Sem data de volta.');

/** @returns {{ chave: string, texto: string, detalhe?: string | null, botao?: string }[]} */
function avisosDe({ situacao, trialAte, troca, pausa, cancelamento, canceladaEm }) {
  const pausada = situacao === PAUSADA;

  return [
    trialAte && {
      chave: 'trial',
      texto: `Em teste até ${formatarDia(trialAte)}.`,
      detalhe: cancelamento ? null : 'A primeira cobrança é no dia seguinte.',
    },
    troca && {
      chave: 'troca',
      texto: `Troca em ${formatarDia(troca.em)}: ${troca.plano.nome}, ciclo ${rotuloDoCiclo(troca.ciclo).toLowerCase()}, ${textoDoValor(troca)}.`,
      detalhe: `Add-ons: ${textoDosAddons(troca.addons)}`,
      botao: 'Desfazer troca',
    },
    pausa && {
      chave: 'pausa',
      texto: pausada
        ? `Pausada. ${volta(pausa.voltaEm)}`
        : `Pausa em ${formatarDia(pausa.em)}. ${volta(pausa.voltaEm)}`,
      botao: pausada ? 'Retomar agora' : 'Desfazer pausa',
    },
    cancelamento && {
      chave: 'cancelamento',
      texto:
        situacao === CANCELADA
          ? `Cancelada em ${formatarDia(canceladaEm)}.`
          : `Cancela em ${formatarDia(cancelamento.em)}.`,
      detalhe: `Motivo: ${cancelamento.motivo}`,
      botao: situacao === CANCELADA ? undefined : 'Desfazer cancelamento',
    },
  ].filter(Boolean);
}

/**
 * @param {{ assinatura: any, podeDesfazer: boolean, desfazendo: string | null,
 *   onDesfazer: (acao: 'troca' | 'pausa' | 'cancelamento') => void }} props `desfazendo`: a ação em curso
 */
export function AvisosDaAssinatura({ assinatura, podeDesfazer, desfazendo, onDesfazer }) {
  const avisos = avisosDe(assinatura);

  if (avisos.length === 0) {
    return null;
  }

  return (
    <ul className="grid gap-2">
      {avisos.map(({ chave, texto, detalhe, botao }) => (
        <li
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm"
          key={chave}
        >
          <div className="flex min-w-0 flex-1 basis-60 items-start gap-2">
            <CalendarClock
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            />
            <div className="min-w-0">
              <p className="font-medium break-words">{texto}</p>
              {detalhe && <p className="break-words text-muted-foreground">{detalhe}</p>}
            </div>
          </div>
          {podeDesfazer && botao && (
            <Button
              disabled={Boolean(desfazendo)}
              loading={desfazendo === chave}
              loadingText="Desfazendo…"
              onClick={() => onDesfazer(chave)}
              size="sm"
              type="button"
              variant="outline"
            >
              {botao}
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
