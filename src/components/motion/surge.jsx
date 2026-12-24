/**
 * @file Um bloco que surge e some no meio de um formulário, abrindo e fechando o espaço: erro, aviso
 * ou campo que depende de outro. O diálogo cresce e encolhe junto.
 */
import { Recolhivel } from '@/components/motion/recolhivel';
import { cn } from '@/lib/utils';

// O `gap` do pai apareceria de uma vez: a margem o anula e o espaço passa para dentro do que abre.
const ESPACOS = Object.freeze({
  0: ['', ''],
  1: ['-mt-1', 'pt-1'],
  1.5: ['-mt-1.5', 'pt-1.5'],
  2: ['-mt-2', 'pt-2'],
  3: ['-mt-3', 'pt-3'],
  4: ['-mt-4', 'pt-4'],
  5: ['-mt-5', 'pt-5'],
  6: ['-mt-6', 'pt-6'],
});

const ESPACOS_NO_INICIO = Object.freeze({
  2: ['-mb-2', 'pb-2'],
  3: ['-mb-3', 'pb-3'],
  4: ['-mb-4', 'pb-4'],
  5: ['-mb-5', 'pb-5'],
});

/**
 * O pai precisa ser `flex flex-col gap-N`, não `grid`: a trilha da grade não fica menor que zero, e o
 * `gap` dela apareceria de uma vez. Fica sempre montado: `{x && <Surge>…}` corta a saída. Enquanto fecha, o conteúdo fica como estava.
 *
 * @param {{
 *   visivel: boolean,
 *   gap?: 0 | 1 | 1.5 | 2 | 3 | 4 | 5 | 6,
 *   primeiro?: boolean,
 *   className?: string,
 *   children: import('react').ReactNode,
 * }} props `gap`: o mesmo do pai (`gap-4` é 4); `primeiro`: nada antes dele no pai; `className` vai no
 *   bloco de dentro
 */
export function Surge({ visivel, gap = 4, primeiro = false, className, children }) {
  const [margem, espaco] = (primeiro ? ESPACOS_NO_INICIO : ESPACOS)[gap];

  return (
    <Recolhivel aberto={visivel} className={cn('min-w-0', margem)}>
      <div className={cn(espaco, className)}>{children}</div>
    </Recolhivel>
  );
}
