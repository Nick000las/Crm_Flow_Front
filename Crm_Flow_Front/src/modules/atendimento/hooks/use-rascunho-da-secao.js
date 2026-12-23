/**
 * @file Registro dos rascunhos de uma tela das Configurações. Cada formulário avisa se tem mudança e
 * como salvar e descartar; a página mostra uma barra só ("Alterações não salvas") para todos.
 */
import { createContext, useContext, useEffect, useId, useRef } from 'react';

/** `{ registrar(id, rascunho), remover(id) }`; `null` fora das Configurações. */
export const RascunhosDaTela = createContext(null);

/**
 * @param {{
 *   sujo: boolean,
 *   salvar: () => void,
 *   descartar: () => void,
 *   salvando?: boolean,
 *   podeSalvar?: boolean,
 * }} rascunho `podeSalvar: false` trava o Salvar da barra enquanto o erro está na tela.
 */
export function useRascunhoDaSecao({
  sujo,
  salvar,
  descartar,
  salvando = false,
  podeSalvar = true,
}) {
  const id = useId();
  const tela = useContext(RascunhosDaTela);
  const acoes = useRef(null);

  // As ações mudam a cada render; a barra lê sempre a última, sem registrar de novo.
  useEffect(() => {
    acoes.current = { salvar, descartar };
  });

  useEffect(() => {
    tela?.registrar(id, { sujo, salvando, podeSalvar, acoes });
  }, [tela, id, sujo, salvando, podeSalvar]);

  useEffect(() => () => tela?.remover(id), [tela, id]);
}
