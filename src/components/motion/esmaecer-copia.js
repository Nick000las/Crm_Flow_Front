/**
 * @file Saída de quem é retirado da tela na hora por código de fora do React: esmaece uma cópia, que
 * não recebe clique nem foco, enquanto o original já saiu.
 */
import { DURACAO_SAIDA, movimentoReduzido } from './animacao-tokens';

/**
 * Chame logo antes de o original ser removido.
 *
 * @param {string} seletor
 */
export function esmaecerCopia(seletor) {
  if (movimentoReduzido()) {
    return;
  }

  for (const original of document.querySelectorAll(seletor)) {
    const copia = original.cloneNode(true);

    copia.inert = true;
    copia.setAttribute('aria-hidden', 'true');
    copia.style.pointerEvents = 'none';
    copia.style.animation = 'none';
    document.body.append(copia);

    const saida = copia.animate?.([{ opacity: 1 }, { opacity: 0 }], DURACAO_SAIDA * 1000);

    if (saida) {
      saida.onfinish = () => copia.remove();
      saida.oncancel = () => copia.remove();
    } else {
      copia.remove();
    }
  }
}
