/**
 * @file Anima a altura quando um conteúdo dá lugar a outro (carregando e pronto, aba, resultado):
 * a janela cresce ou encolhe junto. Os filhos não remontam e a entrada deles fica com quem chama.
 */
import { Component, createRef } from 'react';

import { movimentoReduzido, OPCOES_WAAPI } from '@/components/motion/animacao-tokens';
import { cn } from '@/lib/utils';

const RECORTE = Object.freeze({ overflow: 'clip', overflowClipMargin: '4px' });
const SEM_RECORTE = Object.freeze({ height: '', overflow: '', overflowClipMargin: '' });

/**
 * Só anima quando `chave` muda. Fica no mesmo lugar da árvore nos dois estados.
 *
 * @extends {Component<{ chave: string | number, sangra?: boolean, className?: string }>}
 *   `sangra`: dentro de `DialogContent`, para o rodapé de borda a borda não ser recortado
 */
export class AlturaNaTroca extends Component {
  caixa = createRef();

  quadro = 0;

  animacao = null;

  getSnapshotBeforeUpdate(anterior) {
    if (anterior.chave === this.props.chave || movimentoReduzido()) {
      return null;
    }

    return this.caixa.current?.offsetHeight ?? null;
  }

  componentDidUpdate(_anterior, _estado, antes) {
    const caixa = this.caixa.current;

    if (antes === null || !caixa?.animate) {
      return;
    }

    this.parar();
    Object.assign(caixa.style, RECORTE, { height: `${antes}px` });

    // Um quadro depois: o painel que sai (aba do Base UI) já terá sumido ao medir.
    this.quadro = requestAnimationFrame(() => {
      caixa.style.height = '';

      const depois = caixa.offsetHeight;

      if (depois === antes) {
        Object.assign(caixa.style, SEM_RECORTE);

        return;
      }

      this.animacao = caixa.animate(
        [{ height: `${antes}px` }, { height: `${depois}px` }],
        OPCOES_WAAPI,
      );

      this.animacao.onfinish = () => Object.assign(caixa.style, SEM_RECORTE);
    });
  }

  componentWillUnmount() {
    this.parar();
  }

  parar() {
    cancelAnimationFrame(this.quadro);
    this.animacao?.cancel();
  }

  render() {
    const { sangra = false, className, children } = this.props;

    return (
      <div className={cn('min-w-0', sangra && '-mx-5 -mb-5')} ref={this.caixa}>
        <div className={cn(sangra && 'px-5 pb-5', className)}>{children}</div>
      </div>
    );
  }
}
