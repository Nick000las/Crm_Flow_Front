/**
 * @file Contexto e hooks para rastrear alterações não salvas nas subseções de Configurações do CRM
 * e pedir confirmação antes de descartar rascunhos ao trocar de seção, aba ou pipeline.
 */
import { createContext, useContext, useEffect, useId } from 'react';

const NOOP_CONTEXT = Object.freeze({
  temRascunho: false,
  confirmarDescarte: (acao) => acao(),
  registrar: () => {},
});

export const RascunhoConfigContext = createContext(NOOP_CONTEXT);

/** Expõe o estado e a confirmação de descarte de rascunhos das Configurações do CRM. */
export function useRascunhoConfig() {
  return useContext(RascunhoConfigContext);
}

/**
 * Registra no provider de Configurações do CRM se o formulário montado tem alterações
 * não salvas. Limpa automaticamente o registro ao desmontar.
 *
 * @param {boolean} sujo
 */
export function useRegistrarRascunhoConfig(sujo) {
  const id = useId();
  const { registrar } = useContext(RascunhoConfigContext);

  useEffect(() => {
    registrar(id, Boolean(sujo));

    return () => registrar(id, false);
  }, [id, sujo, registrar]);
}
