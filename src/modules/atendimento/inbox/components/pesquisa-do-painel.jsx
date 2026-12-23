/**
 * @file Bloco "Satisfação" no painel da conversa (S2-F04): a nota de 1 a 5 que o cliente deu ao
 * atendimento ou a situação da pesquisa (esperando, sem nota, não enviada). Só na conversa
 * resolvida e só quando houve pesquisa; sem pesquisa, o bloco não aparece.
 */
import { useId } from 'react';
import { Star } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Skeleton } from '@/components/ui/skeleton';

import { usePesquisaDaConversa } from '../../hooks/use-pesquisa-de-satisfacao';
import { linhaDaPesquisa } from '../../lib/pesquisa-de-satisfacao';
import { TEXTOS_PESQUISA } from '../../lib/pesquisa-de-satisfacao-textos';

const T = TEXTOS_PESQUISA.painel;
const NOTA_MAXIMA = 5;

/** @param {{ conversa: { id: string, status: string } }} props */
export function PesquisaDoPainel({ conversa }) {
  const tituloId = useId();
  const resolvida = conversa.status === 'resolvida';
  const { data, isPending, error } = usePesquisaDaConversa(conversa.id, { enabled: resolvida });
  const linha = linhaDaPesquisa(data);

  if (!resolvida || (!isPending && !error && !linha)) {
    return null;
  }

  return (
    <section
      aria-labelledby={tituloId}
      className="grid min-w-0 gap-2"
      data-painel-bloco="satisfacao"
    >
      <h3
        className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
        id={tituloId}
      >
        <Star aria-hidden="true" className="size-3.5" />
        {T.titulo}
      </h3>
      <TrocaDeConteudo chave={String(isPending)}>
        {error ? (
          <ApiErrorAlert error={error} title={T.erro} />
        ) : isPending ? (
          <div aria-busy="true" role="status">
            <span className="sr-only">{T.carregando}</span>
            <Skeleton className="h-10" />
          </div>
        ) : (
          <div className="surface-subtle flex min-w-0 items-center gap-2 p-3" data-pesquisa-nota="">
            {linha.nota !== null && (
              <span aria-hidden="true" className="flex gap-0.5">
                {Array.from({ length: NOTA_MAXIMA }, (_, indice) => (
                  <Star
                    className={
                      indice < linha.nota
                        ? 'size-3.5 fill-current text-primary'
                        : 'size-3.5 text-muted-foreground'
                    }
                    key={indice}
                  />
                ))}
              </span>
            )}
            <p className="text-sm wrap-anywhere">{linha.texto}</p>
          </div>
        )}
      </TrocaDeConteudo>
    </section>
  );
}
