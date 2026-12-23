/**
 * @file Atalhos de teclado da tela da agenda (S2-B03): T hoje, J próximo, K anterior, D dia, W
 * semana e N novo agendamento. Valem com o foco fora de campos de texto e sem janela aberta; as
 * teclas que o shell já usa (`[`, `?`, `/`, ⌘K, G + letra) ficam com ele.
 */
import { useEffect, useRef } from 'react';

import { hasOpenOverlay, isComposingKeyEvent, isEditableTarget } from '@/lib/keyboard-shortcuts';

import { acaoDoAtalho } from '../lib/atalhos-da-agenda';

/**
 * @param {Partial<Record<'hoje' | 'proximo' | 'anterior' | 'dia' | 'semana' | 'novo', () => void>>} acoes
 */
export function useAtalhosDaAgenda(acoes) {
  const ultimas = useRef(acoes);

  useEffect(() => {
    ultimas.current = acoes;
  });

  useEffect(() => {
    function aoTeclar(evento) {
      if (
        evento.defaultPrevented ||
        evento.repeat ||
        isComposingKeyEvent(evento) ||
        isEditableTarget(evento.target) ||
        hasOpenOverlay()
      ) {
        return;
      }

      const acao = acaoDoAtalho(evento);
      const executar = acao ? ultimas.current[acao] : null;

      if (executar) {
        evento.preventDefault();
        executar();
      }
    }

    window.addEventListener('keydown', aoTeclar);

    return () => window.removeEventListener('keydown', aoTeclar);
  }, []);
}
