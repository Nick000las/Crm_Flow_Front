/**
 * @file Provider que centraliza a proteção de rascunhos das Configurações do CRM com diálogo de
 * confirmação, aviso de `beforeunload` e bloqueio dos links da página (menu lateral, trilha), do
 * que a casca abre por código (guarda de saída) e do voltar do navegador enquanto houver alterações.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { registrarGuardaDeSaida } from '@/lib/guarda-de-saida';

import { RascunhoConfigContext } from '../hooks/use-rascunho-config';

/** O link que um clique comum vai abrir nesta mesma aba, noutro endereço; senão, `null`. */
function linkQueTiraDaTela(event) {
  const comTecla = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;

  if (event.button !== 0 || comTecla || !(event.target instanceof Element)) {
    return null;
  }

  const link = event.target.closest('a[href]');

  if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) {
    return null;
  }

  const destino = new URL(link.href, window.location.href);
  const { origin, pathname, search } = window.location;
  const outraTela = destino.pathname !== pathname || destino.search !== search;

  return destino.origin === origin && outraTela ? link : null;
}

/**
 * Mantém um conjunto de formulários com alterações pendentes em Configurações do CRM
 * e intercepta trocas de subseção, aba ou pipeline, os links e o voltar do navegador,
 * com confirmação explícita.
 */
export function RascunhoConfigProvider({ children }) {
  const sujosRef = useRef(new Set());
  const [temRascunho, setTemRascunho] = useState(false);
  const [acaoPendente, setAcaoPendente] = useState(null);

  const registrar = useCallback((id, sujo) => {
    const sujos = sujosRef.current;

    if (sujo) {
      sujos.add(id);
    } else {
      sujos.delete(id);
    }

    const proximo = sujos.size > 0;

    setTemRascunho((atual) => (atual === proximo ? atual : proximo));
  }, []);

  const confirmarDescarte = useCallback((acao, textos) => {
    if (sujosRef.current.size === 0) {
      acao();

      return;
    }

    setAcaoPendente({ executar: acao, textos });
  }, []);

  useEffect(() => {
    if (!temRascunho) {
      return undefined;
    }

    function aoSairDaPagina(event) {
      event.preventDefault();
      event.returnValue = '';
    }

    window.addEventListener('beforeunload', aoSairDaPagina);

    return () => window.removeEventListener('beforeunload', aoSairDaPagina);
  }, [temRascunho]);

  // O que a casca abre por código (busca rápida, atalhos, notificações, conta e sair) pergunta antes.
  useEffect(
    () => (temRascunho ? registrarGuardaDeSaida(confirmarDescarte) : undefined),
    [temRascunho, confirmarDescarte],
  );

  // Menu lateral e trilha ficam fora deste provider. Na captura, o clique para aqui antes de chegar
  // ao roteador; confirmado o descarte, é refeito no mesmo link.
  useEffect(() => {
    if (!temRascunho) {
      return undefined;
    }

    function aoClicar(event) {
      const link = sujosRef.current.size > 0 ? linkQueTiraDaTela(event) : null;

      if (link) {
        event.preventDefault();
        event.stopPropagation();
        setAcaoPendente({ executar: () => link.click() });
      }
    }

    document.addEventListener('click', aoClicar, { capture: true });

    return () => document.removeEventListener('click', aoClicar, { capture: true });
  }, [temRascunho]);

  // O `useBlocker` do React Router não existe no `BrowserRouter`. Na captura, este ouvinte recebe o
  // `popstate` antes do roteador: devolve o endereço, e a tela nem percebe, até a pessoa confirmar.
  useEffect(() => {
    if (!temRascunho) {
      return undefined;
    }

    // `idx` é a posição que o React Router grava em cada entrada do histórico.
    const posicao = window.history.state?.idx;
    let devolvendo = false;

    function aoVoltarOuAvancar(event) {
      const passos = event.state?.idx - posicao;

      if (sujosRef.current.size === 0 || Number.isNaN(passos)) {
        return;
      }

      if (passos === 0) {
        if (devolvendo) {
          devolvendo = false;
          event.stopImmediatePropagation();
        }

        return;
      }

      event.stopImmediatePropagation();
      devolvendo = true;
      window.history.go(-passos);
      setAcaoPendente({ executar: () => window.history.go(passos) });
    }

    window.addEventListener('popstate', aoVoltarOuAvancar, { capture: true });

    return () => window.removeEventListener('popstate', aoVoltarOuAvancar, { capture: true });
  }, [temRascunho]);

  const value = useMemo(
    () => ({ temRascunho, confirmarDescarte, registrar }),
    [temRascunho, confirmarDescarte, registrar],
  );

  return (
    <RascunhoConfigContext.Provider value={value}>
      {children}
      <ModalPresence>
        {acaoPendente && (
          <ConfirmationDialog
            cancelLabel="Continuar editando"
            confirmLabel="Descartar alterações"
            description="Você tem alterações não salvas nesta configuração. Se continuar sem salvar, elas serão perdidas."
            onClose={() => setAcaoPendente(null)}
            onConfirm={async () => {
              sujosRef.current.clear();
              setTemRascunho(false);
              await acaoPendente.executar();
            }}
            pendingLabel="Descartando…"
            title="Descartar alterações não salvas?"
            {...acaoPendente.textos}
          />
        )}
      </ModalPresence>
    </RascunhoConfigContext.Provider>
  );
}
