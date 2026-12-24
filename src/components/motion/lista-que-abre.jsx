/**
 * @file Listas de cadastro: o item que entra abre espaço, o que sai o fecha e o que muda de lugar
 * desliza. O estado vazio e a lista também trocam de lugar abrindo e fechando.
 */
import { ListaAnimada } from './lista-animada';
import { ListaRecolhivel, Recolhivel } from './recolhivel';

/**
 * Cada item é um `ItemRecolhivel as="li"` com `key` estável e `data-item-animado` igual ao valor em
 * `ordem`. O espaço entre os itens vai dentro deles (`pb-2`, com `-mb-2` na lista), nunca em `gap`.
 *
 * @param {{ ordem: string[], as?: 'ul' | 'ol', className?: string }} props
 */
export function ListaQueAbre({ ordem, children, ...props }) {
  return (
    <ListaAnimada {...props} entrar={false} ordem={ordem}>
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
