/**
 * @file Tela de abertura institucional exibida durante a restauração inicial da sessão (tenant
 * ou painel master), com marca Matiz, barra de progresso indeterminada e respeito a
 * `prefers-reduced-motion`.
 */
import { MatizLogo } from '@/components/matiz-brand';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

/**
 * Carregamento inicial de sessão em tela cheia.
 *
 * @param {{
 *   label?: string,
 *   variant?: 'tenant' | 'admin',
 *   className?: string,
 * }} props
 */
export function AppSplashLoader({
  label = 'Preparando seu ambiente…',
  variant = 'tenant',
  className,
}) {
  const isAdmin = variant === 'admin';

  return (
    <main
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        'relative grid min-h-svh place-items-center overflow-hidden bg-background px-6 text-foreground',
        className,
      )}
    >
      <div className="flow-splash-enter relative flex flex-col items-center gap-5 text-center">
        <div className="flex flex-col items-center gap-2.5">
          <MatizLogo layout="stacked" className="h-24" alt="Matiz" />
          {isAdmin && (
            <Badge variant="outline" className="bg-card text-[10px] tracking-[0.14em] uppercase">
              master
            </Badge>
          )}
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <div
            aria-hidden="true"
            className="h-1 w-44 overflow-hidden rounded-full bg-muted/90 ring-1 ring-border/50"
          >
            <div className="flow-loading-bar-indicator h-full w-2/5 rounded-full bg-primary" />
          </div>
          <p className="text-xs font-medium tracking-tight text-muted-foreground">{label}</p>
        </div>
      </div>
    </main>
  );
}
