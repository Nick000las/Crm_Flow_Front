/**
 * @file Carregamento limitado à área que consulta dados; nunca cobre a aplicação.
 */
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

/** Carregamento limitado à área que consulta dados; nunca cobre a aplicação. */
export function LoadingState({
  label = 'Carregando…',
  inline = false,
  somenteLeitor = false,
  className,
}) {
  // Junto de um esqueleto: ele já mostra a espera, e um spinner em cima empurraria o conteúdo.
  if (somenteLeitor) {
    return (
      <span role="status" aria-busy="true" className="sr-only">
        {label}
      </span>
    );
  }

  if (inline) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        className={cn('inline-flex items-center gap-2 text-xs text-muted-foreground', className)}
      >
        <Spinner className="size-3.5 text-primary" />
        <span>{label}</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        'flex min-h-24 flex-col items-center justify-center gap-2.5 px-4 py-6 text-center',
        className,
      )}
    >
      <span className="grid size-8 place-items-center rounded-full bg-primary/10 text-primary">
        <Spinner className="size-4 text-primary" />
      </span>
      <span className="text-xs font-medium tracking-tight text-muted-foreground">{label}</span>
    </div>
  );
}
