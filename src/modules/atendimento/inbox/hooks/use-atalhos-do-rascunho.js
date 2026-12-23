/**
 * @file Atalhos do painel do rascunho (S1-D01-front): `A` aprova, `E` edita e `U` assume. Teclas
 * simples, desligadas durante a digitação, com diálogo ou menu aberto e logo depois do `G` do
 * shell.
 */
import { useEffect, useRef } from 'react';

import { hasOpenOverlay, isEditableTarget } from '@/lib/keyboard-shortcuts';

import { podeDispararAtalhoSimples } from '../lib/atalhos';
import { acaoDaTecla } from '../lib/rascunho';

/** Mesma janela do `G` + tecla do shell (`use-global-shortcuts`). */
const JANELA_DO_G_MS = 900;

/**
 * @param {(acao: string) => boolean} executar  devolve `true` se a ação foi aceita
 */
export function useAtalhosDoRascunho(executar) {
  const ultimo = useRef(executar);

  useEffect(() => {
    ultimo.current = executar;
  });

  useEffect(() => {
    let ultimaG = 0;

    function handleKeyDown(event) {
      const pode = podeDispararAtalhoSimples({
        event,
        alvoEditavel: isEditableTarget(event.target),
        sobreposicaoAberta: hasOpenOverlay(),
      });

      if (!pode) {
        return;
      }

      if (String(event.key).toLowerCase() === 'g') {
        ultimaG = Date.now();

        return;
      }

      const acao = acaoDaTecla(event.key);

      if (!acao || Date.now() - ultimaG < JANELA_DO_G_MS) {
        return;
      }

      if (ultimo.current(acao)) {
        // Sem isto o "e" que abre o editor seria digitado dentro dele.
        event.preventDefault();
      }
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
