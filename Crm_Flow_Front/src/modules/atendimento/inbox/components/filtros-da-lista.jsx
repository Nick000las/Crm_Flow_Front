/**
 * @file Chips dos filtros da lista do inbox (INB-03): Minhas, Sem dono, Com bot, Aguardando humano,
 * Aguardando aprovação (fila do S1-D03) e Encerradas, cada um com a contagem do back
 * (`/atendimento/conversas/contagens`). O filtro vive na URL; um aviso do socket atualiza a contagem pela query.
 */
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { FILTROS_DA_LISTA } from '../constants';
import { useFiltroDaLista } from '../hooks/use-filtro-da-lista';
import { useContagensDasConversas } from '../hooks/use-inbox';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';
import { FiltroPorEtiqueta } from './filtro-por-etiqueta';
import { FiltroPorFila } from './filtro-por-fila';

const ATIVO = 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15';
const numero = new Intl.NumberFormat('pt-BR');

/** Chip, o texto e a chave da contagem em `GET /atendimento/conversas/contagens`. */
const CHIPS = Object.freeze([
  { filtro: FILTROS_DA_LISTA.MINHAS, rotulo: T.filtros.minhas, contagem: 'minhas' },
  { filtro: FILTROS_DA_LISTA.SEM_DONO, rotulo: T.filtros.semDono, contagem: 'semDono' },
  { filtro: FILTROS_DA_LISTA.COM_BOT, rotulo: T.filtros.comBot, contagem: 'comBot' },
  {
    filtro: FILTROS_DA_LISTA.AGUARDANDO_HUMANO,
    rotulo: T.filtros.aguardandoHumano,
    contagem: 'aguardandoHumano',
  },
  {
    filtro: FILTROS_DA_LISTA.AGUARDANDO_APROVACAO,
    rotulo: T.filtros.aguardandoAprovacao,
    contagem: 'aguardandoAprovacao',
  },
  // S2-G05: pendentes e adiadas não têm contagem no back (sem `contagem`, o chip não mostra número).
  { filtro: FILTROS_DA_LISTA.PENDENTES, rotulo: T.filtros.pendentes, contagem: null },
  { filtro: FILTROS_DA_LISTA.ADIADAS, rotulo: T.filtros.adiadas, contagem: null },
  { filtro: FILTROS_DA_LISTA.ENCERRADAS, rotulo: T.filtros.encerradas, contagem: 'encerradas' },
]);

/** Enquanto a contagem não chega, o chip mostra um traço (não um zero falso). */
const SEM_CONTAGEM = '–';

export function FiltrosDaLista() {
  const [filtro, mudar] = useFiltroDaLista();
  const { data: contagens } = useContagensDasConversas();

  return (
    <>
      <div
        aria-label={T.filtros.titulo}
        className="flex flex-wrap gap-1.5 border-b border-border px-3 py-2"
        role="group"
      >
        {CHIPS.map(({ filtro: chave, rotulo, contagem }) => {
          const ativo = filtro === chave;
          const valor = contagem ? contagens?.[contagem] : undefined;

          return (
            <Button
              key={chave}
              aria-pressed={ativo}
              className={cn('h-8 rounded-full px-3 font-normal', ativo && ATIVO)}
              onClick={() => mudar(chave)}
              size="sm"
              type="button"
              variant="outline"
            >
              {rotulo}
              {contagem && (
                <span className="text-muted-foreground tabular-nums" data-contagem={contagem}>
                  {typeof valor === 'number' ? numero.format(valor) : SEM_CONTAGEM}
                </span>
              )}
            </Button>
          );
        })}
      </div>
      <FiltroPorFila />
      <FiltroPorEtiqueta />
    </>
  );
}
