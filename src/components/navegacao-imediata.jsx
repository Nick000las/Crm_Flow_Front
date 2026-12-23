/**
 * @file Separa a resposta ao clique da montagem da tela: o destino vale na hora (menu e esqueleto)
 * e as rotas trocam em seguida, numa renderização que não trava a página.
 */
import { useContext, useDeferredValue } from 'react';
import { UNSAFE_LocationContext as LocationContext } from 'react-router-dom';

import { DestinoContext } from '@/hooks/use-destino';

/** Fica logo dentro do `BrowserRouter`, que precisa de `useTransitions={false}`. */
export function NavegacaoImediata({ children }) {
  const atual = useContext(LocationContext);
  const adiado = useDeferredValue(atual);

  return (
    <DestinoContext value={atual.location}>
      <LocationContext value={adiado}>{children}</LocationContext>
    </DestinoContext>
  );
}
