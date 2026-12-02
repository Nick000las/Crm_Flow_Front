/**
 * @file Provider que centraliza a proteção de rascunhos das Configurações do CRM com diálogo de
 * confirmação e aviso de `beforeunload` enquanto houver alterações pendentes.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';

import { RascunhoConfigContext } from '../hooks/use-rascunho-config';

/**
 * Mantém um conjunto de formulários com alterações pendentes em Configurações do CRM
 * e intercepta trocas de subseção, aba ou pipeline com confirmação explícita.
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

  const confirmarDescarte = useCallback((acao) => {
    if (sujosRef.current.size === 0) {
      acao();

      return;
    }

    setAcaoPendente({ executar: acao });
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
            onConfirm={() => {
              sujosRef.current.clear();
              setTemRascunho(false);
              acaoPendente.executar();
            }}
            pendingLabel="Descartando…"
            title="Descartar alterações não salvas?"
          />
        )}
      </ModalPresence>
    </RascunhoConfigContext.Provider>
  );
}
