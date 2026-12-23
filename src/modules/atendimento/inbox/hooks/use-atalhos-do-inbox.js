/**
 * @file Liga os atalhos de teclado da caixa de entrada (S1-E09) enquanto a tela está montada:
 * J/K trocam de conversa, P abre o painel da pessoa, ⌘E foca o campo de resposta e ⌘/ abre a lista de atalhos. O ⌘↵ já é do
 * `Form`.
 */
import { useEffect, useRef } from 'react';

import { hasOpenOverlay, isEditableTarget, isMacPlatform } from '@/lib/keyboard-shortcuts';

import { PARAMETRO_DA_CONVERSA } from '../constants';
import {
  conversaVizinha,
  podeDispararAtalhoSimples,
  temModificadorPrincipal,
} from '../lib/atalhos';

/** Mesma janela do `G` + tecla do shell (`use-global-shortcuts`). */
const JANELA_DO_G_MS = 900;

/**
 * A conversa aberta é lida da URL na hora da tecla: logo após um J, o render da tela ainda pode
 * não ter acontecido, e o J seguinte precisa enxergar a navegação que acabou de acontecer.
 */
function conversaAbertaNaUrl() {
  return new URLSearchParams(window.location.search).get(PARAMETRO_DA_CONVERSA);
}

/**
 * @param {{
 *   raizRef: import('react').RefObject<Element | null>,
 *   conversaIds: string[],
 *   temMais: boolean,
 *   carregarMais: () => void,
 *   abrirConversa: (id: string) => void,
 *   abrirAjuda: () => void,
 *   alternarPainel?: (() => void) | null,
 * }} opcoes  `raizRef` contém o campo de resposta (`textarea[data-campo-de-resposta]`).
 */
export function useAtalhosDoInbox(opcoes) {
  const ultimo = useRef(opcoes);

  useEffect(() => {
    ultimo.current = opcoes;
  });

  useEffect(() => {
    let ultimaG = 0;

    function focarResposta() {
      const campo = ultimo.current.raizRef.current?.querySelector(
        'textarea[data-campo-de-resposta]',
      );

      if (!campo || campo.disabled) {
        return false;
      }

      campo.focus();
      campo.setSelectionRange(campo.value.length, campo.value.length);

      return true;
    }

    function navegar(direcao) {
      const { conversaIds, temMais, carregarMais, abrirConversa } = ultimo.current;
      const atual = conversaAbertaNaUrl();
      const alvo = conversaVizinha(conversaIds, atual, direcao);

      if (alvo === null) {
        return;
      }

      if (alvo === atual) {
        // No fim da lista carregada, J pede a próxima página e a conversa aparece no próximo J.
        if (direcao === 1 && temMais) {
          carregarMais();
        }

        return;
      }

      abrirConversa(alvo);
    }

    function handleKeyDown(event) {
      if (event.defaultPrevented || event.repeat) {
        return;
      }

      const mac = isMacPlatform();
      const tecla = String(event.key ?? '').toLowerCase();

      if (temModificadorPrincipal(event, mac)) {
        // Com diálogo, ficha ou menu aberto (Transferir, Vincular pessoa, imagem, ficha do lead),
        // ⌘E e ⌘/ ficam com quem está por cima: não puxam o foco para o campo de trás.
        if (hasOpenOverlay()) {
          return;
        }

        if (tecla === 'e' && focarResposta()) {
          event.preventDefault();
        }

        if (event.key === '/') {
          event.preventDefault();
          ultimo.current.abrirAjuda();
        }

        return;
      }

      const pode = podeDispararAtalhoSimples({
        event,
        alvoEditavel: isEditableTarget(event.target),
        sobreposicaoAberta: hasOpenOverlay(),
      });

      if (!pode) {
        return;
      }

      if (tecla === 'g') {
        ultimaG = Date.now();

        return;
      }

      // `P` abre e fecha o painel da pessoa (S2-E03), com uma conversa aberta.
      if (tecla === 'p' && ultimo.current.alternarPainel) {
        event.preventDefault();
        ultimo.current.alternarPainel();

        return;
      }

      if (tecla !== 'j' && tecla !== 'k') {
        return;
      }

      // `G` + `K` é o atalho do shell para o Kanban: não troca de conversa junto.
      if (Date.now() - ultimaG < JANELA_DO_G_MS) {
        return;
      }

      navegar(tecla === 'j' ? 1 : -1);
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
