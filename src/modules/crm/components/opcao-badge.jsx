/**
 * @file Selo de opção: borda de 1px, canto reto, texto sempre grafite. A cor da opção
 * (Configurações › Listas) aparece só no marcador — a tabela continua sóbria e o texto nunca
 * depende da cor para ser lido. Cor clara demais ganha contorno (contraste de elemento gráfico,
 * WCAG 1.4.11).
 */
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { marcadorPrecisaContorno } from '@/lib/contraste';
import { cn } from '@/lib/utils';

/**
 * Sem cor própria, só `ganho` e `perdido` ganham tom: carregam significado.
 * O resto fica no cinza da interface.
 */
const TOM_POR_CATEGORIA = Object.freeze({
  ganho: 'text-success',
  perdido: 'text-destructive',
});

/**
 * Selo de opção: borda de 1px, canto reto, texto sempre grafite. A cor da
 * opção (Configurações › Listas) aparece só no marcador — a tabela continua
 * sóbria e o texto nunca depende da cor para ser lido. Cor clara demais
 * ganha contorno (contraste de elemento gráfico, WCAG 1.4.11).
 *
 * @param {{ opcao: import('../lib/opcoes').Opcao, className?: string, cortar?: boolean }} props `cortar`: numa
 *   coluna de tabela, o nome comprido termina em "…" e aparece inteiro na dica
 */
export function OpcaoBadge({ opcao, className, cortar = false }) {
  const tom = opcao.color ? null : TOM_POR_CATEGORIA[opcao.category];
  const temMarcador = Boolean(opcao.color || tom);

  return (
    <Badge
      className={cn(
        'max-w-full gap-1.5 border-border px-1.5 text-2xs font-normal',
        // No toque o `TextoCortado` quebra a linha: o selo cresce junto.
        cortar && 'pointer-coarse:h-auto pointer-coarse:min-h-5',
        tom ?? 'text-foreground',
        className,
      )}
      variant="outline"
    >
      {temMarcador && (
        <span
          aria-hidden="true"
          className={cn(
            'size-1.5 shrink-0',
            tom && 'bg-current',
            marcadorPrecisaContorno(opcao.color) && 'outline outline-1 outline-foreground/40',
          )}
          style={opcao.color ? { backgroundColor: opcao.color } : undefined}
        />
      )}
      {cortar ? <TextoCortado className="truncate">{opcao.label}</TextoCortado> : opcao.label}
      {!opcao.ativo && (
        <span className="text-3xs tracking-wide text-muted-foreground uppercase">
          <span className="sr-only">, opção </span>inativa
        </span>
      )}
    </Badge>
  );
}
