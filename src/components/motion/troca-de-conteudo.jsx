/**
 * @file Dá entrada ao conteúdo quando ele troca de passo, seção ou período, sem remontar os filhos: foco
 * e campos digitados ficam como estão.
 */
import { useLayoutEffect, useRef } from 'react';

import { DESLOCAMENTO_PX, movimentoReduzido, OPCOES_WAAPI } from './animacao-tokens';

/**
 * A primeira montagem não anima: quem cuida dela é a tela.
 *
 * @param {{ chave: string | number, deslocar?: boolean, className?: string }} props
 *   `deslocar={false}`: só opacidade, para grades e quadros
 */
export function TrocaDeConteudo({ chave, deslocar = true, children, ...props }) {
  const caixa = useRef(null);
  const anterior = useRef(chave);

  // Antes da pintura, para o conteúdo novo não piscar inteiro antes de esmaecer.
  useLayoutEffect(() => {
    if (anterior.current === chave) {
      return undefined;
    }

    anterior.current = chave;

    if (movimentoReduzido()) {
      return undefined;
    }

    const inicio = deslocar
      ? { opacity: 0, transform: `translateY(${DESLOCAMENTO_PX}px)` }
      : { opacity: 0 };

    const fim = deslocar ? { opacity: 1, transform: 'none' } : { opacity: 1 };
    const animacao = caixa.current?.animate?.([inicio, fim], OPCOES_WAAPI);

    return () => animacao?.cancel();
  }, [chave, deslocar]);

  return (
    <div {...props} ref={caixa}>
      {children}
    </div>
  );
}
