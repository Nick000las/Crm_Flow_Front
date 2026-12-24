/**
 * @file `TableBody` em que a linha nova esmaece, a removida some esmaecendo e as outras deslizam para
 * o lugar. A altura de uma `<tr>` não anima, então quem sai é uma cópia sobre a tabela.
 */
import { Component, useContext } from 'react';

import { DURACAO_SAIDA, movimentoReduzido } from '@/components/motion/animacao-tokens';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { OrdemContext } from '@/components/motion/ordem-context';
import { MAXIMO_DE_TROCAS } from '@/components/motion/plano-da-lista';
import { TableBody } from '@/components/ui/table';

function esmaecerLinha(linha) {
  const caixa = linha.getBoundingClientRect();
  const tabela = linha.closest('table').cloneNode(false);
  const corpo = linha.parentElement.cloneNode(false);
  const copia = linha.cloneNode(true);

  // Solta da tabela, cada célula perderia a largura da coluna.
  [...linha.cells].forEach((celula, indice) => {
    copia.cells[indice].style.width = `${celula.getBoundingClientRect().width}px`;
  });

  copia.style.animation = 'none';
  corpo.append(copia);
  tabela.append(corpo);
  tabela.inert = true;
  tabela.setAttribute('aria-hidden', 'true');

  Object.assign(tabela.style, {
    position: 'fixed',
    top: `${caixa.top}px`,
    left: `${caixa.left}px`,
    width: `${caixa.width}px`,
    pointerEvents: 'none',
  });

  document.body.append(tabela);

  const saida = tabela.animate?.([{ opacity: 1 }, { opacity: 0 }], DURACAO_SAIDA * 1000);

  if (saida) {
    saida.onfinish = () => tabela.remove();
    saida.oncancel = () => tabela.remove();
  } else {
    tabela.remove();
  }
}

/** `getSnapshotBeforeUpdate` é o último instante em que a linha removida ainda está na tela. */
class SaidaDasLinhas extends Component {
  getSnapshotBeforeUpdate(anterior) {
    const atuais = new Set(this.props.ordem);
    const sairam = anterior.ordem.filter((id) => !atuais.has(id));

    if (sairam.length === 0 || sairam.length > MAXIMO_DE_TROCAS || movimentoReduzido()) {
      return null;
    }

    for (const id of sairam) {
      const linha = document.querySelector(
        `[data-corpo="${this.props.id}"] > [data-item-animado="${CSS.escape(id)}"]`,
      );

      if (linha) {
        esmaecerLinha(linha);
      }
    }

    return null;
  }

  // O React exige os dois juntos.
  componentDidUpdate() {}

  render() {
    return this.props.children;
  }
}

/**
 * Cada `TableRow` leva `data-item-animado` igual ao valor em `ordem`.
 *
 * @param {{ id: string, ordem: string[], children: import('react').ReactNode }} props `id`: único na
 *   tela
 */
export function CorpoDaTabela({ id, ordem, children }) {
  const deslizar = useContext(OrdemContext);

  return (
    <SaidaDasLinhas id={id} ordem={ordem}>
      <ListaAnimada as={TableBody} data-corpo={id} deslizar={deslizar} ordem={ordem} subir={false}>
        {children}
      </ListaAnimada>
    </SaidaDasLinhas>
  );
}
