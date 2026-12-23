/**
 * @file Avisa o conteúdo de uma aba que ela já anima a própria entrada, para não somar outra.
 */
import { createContext } from 'react';

export const EntradaDaAbaContext = createContext(false);
