/**
 * @file Contexto que avisa o `PageHeader` de que a página está dentro de outra (uma aba das
 * Configurações): ele vira título de seção, sem sobretítulo nem trilha.
 */
import { createContext } from 'react';

export const PageHeaderEmbutido = createContext(false);
