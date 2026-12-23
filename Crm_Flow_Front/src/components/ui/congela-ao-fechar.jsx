/**
 * @file Mantém o conteúdo de um modal como estava enquanto ele sai da tela. Sem isso, o que
 * depende de `open` ou do item selecionado some antes da animação e a janela encolhe ao fechar.
 */
import { createContext, memo, useContext } from 'react';

/** `true` enquanto o modal está fechando (ou fechado). */
export const ModalFechandoContext = createContext(false);

/** Só vale dentro do conteúdo: o gatilho fica fora e continua atualizando com o modal fechado. */
const ConteudoFechandoContext = createContext(false);

const Retido = memo(
  function Retido({ children }) {
    return children;
  },
  (_, proximo) => proximo.fechando,
);

/** `fechando` explícito é para modais fora do Base UI, como o `NativeDialog`. */
export function CongelaAoFechar({ children, fechando: informado }) {
  const doModal = useContext(ModalFechandoContext);
  const fechando = informado ?? doModal;

  return (
    <ConteudoFechandoContext.Provider value={fechando}>
      <Retido fechando={fechando}>{children}</Retido>
    </ConteudoFechandoContext.Provider>
  );
}

/**
 * Para peças que mudam pelo estado de quem está dentro do modal, como o botão que volta de
 * "Salvando…" quando a gravação termina e o modal já está saindo.
 */
export function CongelaNoFechamento({ children }) {
  const fechando = useContext(ConteudoFechandoContext);

  return <Retido fechando={fechando}>{children}</Retido>;
}

/**
 * `render` do popup de menus e popovers, que podem abrir sem `open` controlado: o item clicado
 * não muda o rótulo enquanto o popup sai.
 */
export function popupCongelado(props, state) {
  return (
    <div {...props}>
      <CongelaAoFechar fechando={!state.open}>{props.children}</CongelaAoFechar>
    </div>
  );
}
