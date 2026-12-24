/**
 * @file Uma parte do corpo de um diálogo que abre e fecha: carregando e pronto, ou um passo e o outro.
 * A janela cresce e encolhe junto.
 */
import { Recolhivel } from '@/components/motion/recolhivel';

/**
 * O recorte da animação vai até a borda da janela (`p-5` do `DialogContent`), para não cortar o
 * `DialogFooter`. Ponha as partes que se alternam dentro de um mesmo elemento.
 *
 * @param {{ aberto: boolean, children: import('react').ReactNode }} props
 */
export function TrechoDoDialogo({ aberto, children }) {
  return (
    <Recolhivel aberto={aberto} className="-mx-5 -mb-5">
      <div className="px-5 pb-5">{children}</div>
    </Recolhivel>
  );
}
