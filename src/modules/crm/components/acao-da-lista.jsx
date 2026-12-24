/**
 * @file O botão de criar acima de uma lista. Com a lista vazia ele some: quem o mostra é o estado vazio.
 */
import { ItemPresente, PresencaDeItens } from '@/components/motion/presenca';

/**
 * @param {{ carregando: boolean, vazia: boolean, children: import('react').ReactNode }} props
 */
export function AcaoDaLista({ carregando, vazia, children }) {
  return (
    <div className="relative">
      {/* A troca de `key` evita a saída quando a carga termina vazia: haveria dois botões iguais. */}
      <PresencaDeItens key={String(carregando)}>
        {children && (carregando || !vazia) && (
          <ItemPresente deslocar={false} key="acao">
            {children}
          </ItemPresente>
        )}
      </PresencaDeItens>
    </div>
  );
}
