/**
 * @file Listas de cadastro: o item que entra abre espaço, o que sai o fecha e o que muda de lugar
 * desliza. O estado vazio e a lista também trocam de lugar abrindo e fechando.
 */
import { useContext } from 'react';

import { ListaAnimada } from './lista-animada';
import { OrdemContext } from './ordem-context';
import { ListaRecolhivel, Recolhivel } from './recolhivel';

/**
 * Cada item é um `ItemRecolhivel as="li"` com `key` estável e `data-item-animado` igual ao valor em
 * `ordem`. O espaço entre os itens vai dentro deles (`pb-2`, com `-mb-2` na lista), nunca em `gap`.
 *
 * @param {{ ordem: string[], as?: 'ul' | 'ol' | 'div', deslizar?: boolean, className?: string }} props
 *   `deslizar`: sem ele, vale o do `ListaOrdenavel` em volta (quem arrastou já viu os itens se moverem)
 */
export function ListaQueAbre({ ordem, deslizar, children, ...props }) {
  const doContexto = useContext(OrdemContext);

  return (
    <ListaAnimada {...props} deslizar={deslizar ?? doContexto} entrar={false} ordem={ordem}>
      <ListaRecolhivel ids={ordem}>{children}</ListaRecolhivel>
    </ListaAnimada>
  );
}

/**
 * Fica montado nos dois estados; quem sai mantém o conteúdo que tinha enquanto fecha.
 *
 * @param {{ vazio: boolean, aviso: import('react').ReactNode, children: import('react').ReactNode }} props
 *   `aviso`: o que aparece sem itens; `children`: a lista
 */
export function VazioOuLista({ vazio, aviso, children }) {
  return (
    <div className="min-w-0">
      <Recolhivel aberto={vazio} className="flow-root">
        {aviso}
      </Recolhivel>
      <Recolhivel aberto={!vazio} className="flow-root">
        {children}
      </Recolhivel>
    </div>
  );
}
