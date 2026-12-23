/**
 * @file Deixa o conteúdo pedir uma entrada curta quando toma o lugar do esqueleto da tela.
 */
import { createContext, useContext } from 'react';

/** Fora de `ContentTransition` não há o que animar. */
export const RevelarTelaContext = createContext(() => {});

/** @returns {() => void} chame num `useLayoutEffect`, depois de trocar o esqueleto pelo conteúdo */
export const useRevelarTela = () => useContext(RevelarTelaContext);
