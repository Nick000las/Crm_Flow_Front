/**
 * @file O arraste do quadro pelo teclado (S2-014): as setas saltam de destino em destino (colunas
 * e as faixas Ganhou e Perdeu), e os avisos para leitor de tela saem em português.
 */
import { alvoNaDirecao } from '../../lib/ganhou-perdeu';

const TECLAS_DE_SETA = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

const contemPonto = (rect, { x, y }) =>
  x >= rect.left && x <= rect.left + rect.width && y >= rect.top && y <= rect.top + rect.height;

const centro = (rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });

/**
 * `coordinateGetter` do `KeyboardSensor`: a seta leva o card ao destino mais próximo na direção, e
 * o destino escolhido vai para `escolher` (a colisão do teclado é ele, não a geometria: a área do
 * arraste limita o card, e o centro dele nem sempre alcança uma faixa baixa).
 *
 * @param {(id: string) => void} escolher
 * @returns {import('@dnd-kit/core').KeyboardCoordinateGetter}
 */
export const coordenadasDoTeclado =
  (escolher) =>
  (event, { context, currentCoordinates }) => {
    const { collisionRect, droppableRects, droppableContainers } = context;

    if (!TECLAS_DE_SETA.has(event.code) || !collisionRect) {
      return undefined;
    }

    event.preventDefault();

    const atual = centro(collisionRect);
    const alvos = droppableContainers.getEnabled().flatMap((container) => {
      const rect = droppableRects.get(container.id);

      // Quem já está sobre um destino salta para outro, não para o centro do mesmo.
      return rect && !contemPonto(rect, atual)
        ? [{ id: String(container.id), centro: centro(rect) }]
        : [];
    });
    const alvo = alvoNaDirecao(
      /** @type {'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'} */ (event.code),
      atual,
      alvos,
    );

    if (!alvo) {
      return undefined;
    }

    escolher(alvo.id);

    return {
      x: currentCoordinates.x + alvo.centro.x - atual.x,
      y: currentCoordinates.y + alvo.centro.y - atual.y,
    };
  };

/**
 * Colisão do arraste pelo teclado (sem ponteiro): o destino que as setas escolheram, ou o que
 * `reserva` achar enquanto nenhuma seta foi apertada.
 *
 * @param {Parameters<import('@dnd-kit/core').CollisionDetection>[0]} args
 * @param {string | null} escolhido
 * @param {import('@dnd-kit/core').CollisionDetection} reserva
 */
export function colisaoDoTeclado(args, escolhido, reserva) {
  const container = args.droppableContainers.find((item) => item.id === escolhido);

  return container
    ? [{ id: container.id, data: { droppableContainer: container, value: 0 } }]
    : reserva(args);
}

const nomeDoAlvo = (over) => over?.data.current?.nome ?? over?.data.current?.coluna?.nome ?? null;
const tituloDoCard = (active) => active.data.current?.card?.titulo ?? 'o negócio';

export const INSTRUCOES_DO_ARRASTE =
  'Para arrastar pelo teclado, foque a alça do negócio e aperte Espaço. As setas escolhem o destino, inclusive Ganhou e Perdeu. Espaço solta e Esc cancela.';

/** Avisos do dnd-kit para leitor de tela, no lugar dos padrões em inglês com ids. */
export const AVISOS_DO_ARRASTE = Object.freeze({
  onDragStart: ({ active }) => `Pegou ${tituloDoCard(active)}.`,
  onDragOver: ({ over }) =>
    nomeDoAlvo(over) ? `Sobre ${nomeDoAlvo(over)}.` : 'Fora de qualquer destino.',
  onDragEnd: ({ active, over }) =>
    nomeDoAlvo(over)
      ? `Soltou ${tituloDoCard(active)} em ${nomeDoAlvo(over)}.`
      : `Soltou ${tituloDoCard(active)} fora de qualquer destino.`,
  onDragCancel: ({ active }) => `Arraste cancelado. ${tituloDoCard(active)} ficou onde estava.`,
});
