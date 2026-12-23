/**
 * @file Lista que desliza os itens que mudaram de lugar e dá entrada aos que chegaram, sem biblioteca:
 * mede só quando a ordem muda e só anima o que está visível.
 */
import { Component, createRef } from 'react';

import { DESLOCAMENTO_PX, movimentoReduzido, OPCOES_WAAPI } from './animacao-tokens';
import { planejarLista } from './plano-da-lista';

const mesmaOrdem = (a, b) => a.length === b.length && a.every((id, indice) => id === b[indice]);

const naJanela = (caixa) => caixa.bottom > 0 && caixa.top < window.innerHeight;

/**
 * Cada item leva `data-item-animado={id}`, com o mesmo valor usado em `ordem`. É classe porque só
 * `getSnapshotBeforeUpdate` mede as posições logo antes de o React mexer na tela.
 *
 * Não use em lista do `@dnd-kit`, que já move os itens com `transform`.
 *
 * @extends {Component<{
 *   as?: string,
 *   ordem: string[],
 *   deslizar?: boolean,
 *   entrar?: 'todos' | 'fim' | false,
 *   subir?: boolean,
 * }>} `subir={false}`: a entrada é só opacidade (itens arrastáveis). `entrar={false}`: os itens já têm
 *   a sua entrada (`ItemPresente`)
 */
export class ListaAnimada extends Component {
  raiz = createRef();

  /** Animações em curso, para uma nova troca partir de onde o item está. */
  emCurso = new Map();

  getSnapshotBeforeUpdate(anterior) {
    if (mesmaOrdem(anterior.ordem, this.props.ordem) || movimentoReduzido()) {
      return null;
    }

    const posicoes = new Map();

    if (this.props.deslizar !== false) {
      for (const [id, item] of this.itens()) {
        posicoes.set(id, item.getBoundingClientRect());
      }
    }

    return posicoes;
  }

  componentDidUpdate(anterior, _estado, posicoes) {
    if (!posicoes) {
      return;
    }

    const { ordem, entrar = 'todos', subir = true } = this.props;
    const plano = planejarLista(anterior.ordem, ordem, { entrar });

    this.cancelar();

    if (plano.bloco) {
      this.animar(this.raiz.current, [{ opacity: 0 }, { opacity: 1 }]);

      return;
    }

    const itens = this.itens();
    const deslizes = [];

    // Lê todas as posições antes de animar, para o navegador calcular o layout uma vez só.
    for (const id of plano.ficam) {
      const antes = posicoes.get(id);
      const item = itens.get(id);

      if (!antes || !item) {
        continue;
      }

      const depois = item.getBoundingClientRect();
      const x = antes.left - depois.left;
      const y = antes.top - depois.top;

      if ((x || y) && (naJanela(antes) || naJanela(depois))) {
        deslizes.push([item, [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }]]);
      }
    }

    for (const [item, quadros] of deslizes) {
      this.animar(item, quadros);
    }

    for (const id of plano.entram) {
      this.animar(itens.get(id), [
        subir ? { opacity: 0, transform: `translateY(${DESLOCAMENTO_PX}px)` } : { opacity: 0 },
        subir ? { opacity: 1, transform: 'none' } : { opacity: 1 },
      ]);
    }
  }

  componentWillUnmount() {
    this.cancelar();
  }

  itens() {
    const itens = new Map();

    for (const item of this.raiz.current?.querySelectorAll('[data-item-animado]') ?? []) {
      // Quem está saindo continua na tela por um instante e não conta.
      if (!item.closest('[inert]')) {
        itens.set(item.dataset.itemAnimado, item);
      }
    }

    return itens;
  }

  animar(elemento, quadros) {
    const animacao = elemento?.animate?.(quadros, OPCOES_WAAPI);

    if (!animacao) {
      return;
    }

    this.emCurso.set(elemento, animacao);

    animacao.onfinish = () => {
      if (this.emCurso.get(elemento) === animacao) {
        this.emCurso.delete(elemento);
      }
    };
  }

  cancelar() {
    this.emCurso.forEach((animacao) => animacao.cancel());
    this.emCurso.clear();
  }

  render() {
    const { as: Elemento = 'ul', children, ...props } = this.props;

    for (const interna of ['ordem', 'deslizar', 'entrar', 'subir']) {
      delete props[interna];
    }

    return (
      <Elemento {...props} ref={this.raiz}>
        {children}
      </Elemento>
    );
  }
}
