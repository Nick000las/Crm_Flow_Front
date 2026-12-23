/**
 * @file A borda direita do menu lateral como separador: arrastar ou setas mudam a largura, duplo
 * clique (ou Enter) volta ao padrão e arrastar bem abaixo do mínimo recolhe.
 */
import {
  LARGURA_MENU,
  LARGURA_QUE_RECOLHE,
  larguraPorTecla,
  limitarLargura,
} from '../lib/largura-menu';

/**
 * @param {{
 *   largura: number,
 *   onMudar: (largura: number) => void,
 *   onSoltar: (largura: number) => void,
 *   onRecolher: () => void,
 *   onArrastando: (arrastando: boolean) => void,
 * }} props  `onMudar` a cada movimento; `onSoltar` quando a largura deve ser lembrada
 */
export function RedimensionarMenu({ largura, onMudar, onSoltar, onRecolher, onArrastando }) {
  function arrastar(evento) {
    if (evento.button !== 0) {
      return;
    }

    evento.preventDefault();

    const borda = evento.currentTarget;
    const esquerda = borda.parentElement.getBoundingClientRect().left;
    const inicial = largura;
    let atual = largura;

    const parar = () => {
      borda.removeEventListener('pointermove', mover);
      borda.removeEventListener('pointerup', soltar);
      borda.removeEventListener('pointercancel', soltar);
      onArrastando(false);
    };
    const soltar = () => {
      parar();

      if (atual !== inicial) {
        onSoltar(atual);
      }
    };
    const mover = (movimento) => {
      const pedida = movimento.clientX - esquerda;

      if (pedida < LARGURA_QUE_RECOLHE) {
        parar();
        // Expandir de novo volta à largura de antes do arraste.
        onMudar(inicial);
        onRecolher();

        return;
      }

      atual = limitarLargura(pedida);
      onMudar(atual);
    };

    borda.setPointerCapture(evento.pointerId);
    borda.addEventListener('pointermove', mover);
    borda.addEventListener('pointerup', soltar);
    borda.addEventListener('pointercancel', soltar);
    onArrastando(true);
  }

  function aplicar(nova) {
    onMudar(nova);
    onSoltar(nova);
  }

  return (
    <div
      aria-label="Redimensionar menu"
      aria-orientation="vertical"
      aria-valuemax={LARGURA_MENU.MAXIMA}
      aria-valuemin={LARGURA_MENU.MINIMA}
      aria-valuenow={largura}
      className="absolute inset-y-0 right-0 z-10 w-1.5 cursor-col-resize touch-none outline-none transition-colors hover:bg-sidebar-ring/40 focus-visible:bg-sidebar-ring"
      onDoubleClick={() => aplicar(LARGURA_MENU.PADRAO)}
      onKeyDown={(evento) => {
        const nova = larguraPorTecla(evento.key, largura);

        if (nova !== null) {
          evento.preventDefault();
          aplicar(nova);
        }
      }}
      onPointerDown={arrastar}
      role="separator"
      tabIndex={0}
      title="Arraste para redimensionar; duplo clique volta ao padrão"
    />
  );
}
