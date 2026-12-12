/**
 * @file Selo da Pontuação da conversa (S2-E06): o rótulo da faixa e o número (a cor nunca é a única
 * pista), a tendência com texto para leitor de tela e, quando há explicação, um balão "Por que esta
 * nota?" com os sinais que mais pesaram e a frase de privacidade. É só informação. Não confundir
 * com o Lead score manual (`SeloScore`).
 */
import { ArrowDownRight, ArrowRight, ArrowUpRight, Info } from 'lucide-react';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

import { formatarInstante } from '../lib/formatadores';
import {
  classeDoMarcador,
  descreverTendencia,
  linhasDaExplicacao,
  textoDoSelo,
} from '../lib/pontuacao';
import { TEXTOS_PONTUACAO as T } from '../lib/pontuacao-textos';

const ICONE_DA_TENDENCIA = Object.freeze({
  subiu: ArrowUpRight,
  caiu: ArrowDownRight,
  estavel: ArrowRight,
});

const CLASSE_DO_SELO =
  'inline-flex h-5 max-w-full items-center gap-1.5 rounded-4xl border border-border bg-card px-1.5 text-2xs font-normal whitespace-nowrap text-foreground';

/** @param {{ pontuacao: { score: number, faixa?: object | null, tendencia?: string | null } }} props */
function ConteudoDoSelo({ pontuacao }) {
  const tendencia = descreverTendencia(pontuacao.tendencia);
  const Icone = tendencia ? ICONE_DA_TENDENCIA[tendencia.chave] : null;

  return (
    <>
      <span className="sr-only">{T.titulo}: </span>
      <span
        aria-hidden="true"
        className={cn('size-1.5 shrink-0', classeDoMarcador(pontuacao.faixa?.cor))}
        data-cor={pontuacao.faixa?.cor ?? 'cinza'}
      />
      <span className="tabular-nums">{textoDoSelo(pontuacao)}</span>
      {Icone && (
        <>
          <Icone aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
          <span className="sr-only">. {tendencia.texto}</span>
        </>
      )}
    </>
  );
}

/** O balão "Por que esta nota?". @param {{ pontuacao: import('../api/pontuacao.api').PontuacaoDoLead }} props */
function PorQueEstaNota({ pontuacao }) {
  const linhas = linhasDaExplicacao(pontuacao.explicacao);
  const tendencia = descreverTendencia(pontuacao.tendencia);
  const calculadoEm = formatarInstante(pontuacao.calculadoEm);

  return (
    <div className="grid gap-2" data-pontuacao-explicacao="">
      <p className="text-sm font-medium">{T.porQueTitulo}</p>
      {linhas.length === 0 ? (
        <p className="text-xs text-muted-foreground">{T.semExplicacao}</p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">{T.explicacaoIntro}</p>
          <ul className="grid gap-1">
            {linhas.map((linha) => (
              <li key={linha.chave} className="flex items-start justify-between gap-3 text-xs">
                <span className="min-w-0 break-words">{linha.rotulo}</span>
                <span
                  className={cn(
                    'shrink-0 font-medium tabular-nums',
                    linha.positivo ? 'text-success' : 'text-destructive',
                  )}
                >
                  <span className="sr-only">{T.pontos(linha.pontos)}</span>
                  <span aria-hidden="true">{linha.pontos}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {tendencia && <p className="text-xs text-muted-foreground">{tendencia.texto}.</p>}
      <p className="border-t border-border pt-2 text-2xs text-muted-foreground">{T.lgpd}</p>
      {calculadoEm && (
        <p className="text-2xs text-muted-foreground">{T.calculadoEm(calculadoEm)}</p>
      )}
    </div>
  );
}

/**
 * Selo da pontuação. Com `explicacao` na pontuação, o selo vira um botão que abre "Por que esta
 * nota?"; só com nota e faixa (colunas de lista), é um selo simples.
 *
 * @param {{
 *   pontuacao: Pick<import('../api/pontuacao.api').PontuacaoDoLead, 'score' | 'faixa'> &
 *     Partial<import('../api/pontuacao.api').PontuacaoDoLead>,
 *   className?: string,
 * }} props
 */
export function SeloPontuacao({ pontuacao, className }) {
  if (!pontuacao || typeof pontuacao.score !== 'number') {
    return null;
  }

  if (!Array.isArray(pontuacao.explicacao)) {
    return (
      <span className={cn(CLASSE_DO_SELO, className)} data-selo-pontuacao="">
        <ConteudoDoSelo pontuacao={pontuacao} />
      </span>
    );
  }

  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          CLASSE_DO_SELO,
          'cursor-pointer outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50',
          className,
        )}
        data-selo-pontuacao=""
        title={T.porQue}
        type="button"
      >
        <ConteudoDoSelo pontuacao={pontuacao} />
        <Info aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
        <span className="sr-only">. {T.porQue}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 max-w-[calc(100vw-1.5rem)]">
        <PorQueEstaNota pontuacao={/** @type {any} */ (pontuacao)} />
      </PopoverContent>
    </Popover>
  );
}
