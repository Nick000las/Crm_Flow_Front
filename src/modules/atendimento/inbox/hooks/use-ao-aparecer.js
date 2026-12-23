/**
 * @file Chama uma função cada vez que o elemento entra na área visível do contêiner: dispara a
 * próxima página da rolagem infinita (lista para baixo, mensagens para cima).
 */
import { useEffect, useRef } from 'react';

/** Margem para buscar um pouco antes de o usuário chegar à borda. */
const MARGEM = '160px';

/**
 * @param {import('react').RefObject<Element | null>} alvoRef  o elemento observado
 * @param {() => void} aoAparecer
 * @param {{ ativo: boolean, raizRef?: import('react').RefObject<Element | null> }} opcoes
 *   `ativo: false` (sem próxima página ou qualquer busca em curso, `isFetching`) desliga a
 *   observação; ao religar, o elemento ainda visível chama de novo.
 */
export function useAoAparecer(alvoRef, aoAparecer, { ativo, raizRef }) {
  const callback = useRef(aoAparecer);

  useEffect(() => {
    callback.current = aoAparecer;
  }, [aoAparecer]);

  useEffect(() => {
    const alvo = alvoRef.current;

    if (!ativo || !alvo || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) {
          callback.current();
        }
      },
      { root: raizRef?.current ?? null, rootMargin: MARGEM },
    );

    observador.observe(alvo);

    return () => observador.disconnect();
  }, [alvoRef, raizRef, ativo]);
}
