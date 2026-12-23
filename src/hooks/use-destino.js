/**
 * @file Endereço para onde a pessoa acabou de ir, antes de a tela terminar de montar. O
 * `useLocation` só muda junto com a tela; este muda no clique.
 */
import { createContext, useContext } from 'react';

export const DestinoContext = createContext(null);

/** @returns {{ pathname: string, search: string }} */
export const useDestino = () => useContext(DestinoContext);
