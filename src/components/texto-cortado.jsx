/**
 * @file Texto que pode não caber no espaço (`truncate`/`line-clamp`): só quando ele é cortado de
 * verdade, o mouse ou o foco do teclado mostram o texto completo numa dica. No toque, onde não há
 * hover, o texto quebra a linha.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

/** Quem recebe o foco no lugar do texto quando ele está dentro de um link, botão ou opção. */
const FOCAVEL =
  'a[href], button, [tabindex]:not([tabindex="-1"]), [role="option"], [role="menuitem"]';

/** Quem já mostra uma dica própria: nada de balão sobre balão. */
const JA_TEM_DICA = '[title], [data-slot="tooltip-trigger"]';

const NO_TOQUE =
  'pointer-coarse:line-clamp-none pointer-coarse:overflow-visible pointer-coarse:whitespace-normal pointer-coarse:wrap-anywhere';

/** O conteúdo passa da caixa, na largura ou (com `line-clamp`) na altura? */
function estaCortado(elemento) {
  if (elemento.scrollWidth > elemento.clientWidth + 1) {
    return true;
  }

  const linhas = window.getComputedStyle(elemento).webkitLineClamp;

  return linhas !== 'none' && elemento.scrollHeight > elemento.clientHeight + 1;
}

/**
 * @param {{
 *   as?: import('react').ElementType,
 *   quebrarNoToque?: boolean,
 *   className?: string,
 *   ref?: import('react').Ref<HTMLElement>,
 *   children?: import('react').ReactNode,
 * } & Record<string, unknown>} props  `className` traz o corte (`truncate` ou `line-clamp-*`).
 *   Use `quebrarNoToque={false}` em caixas de altura fixa, onde o toque já abre o detalhe.
 */
export function TextoCortado({
  as: Elemento = 'span',
  quebrarNoToque = true,
  className,
  ref,
  children,
  ...props
}) {
  const [no, setNo] = useState(null);
  const [cortado, setCortado] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState('');
  const [focoProprio, setFocoProprio] = useState(false);
  const refDeFora = useRef(ref);

  useEffect(() => {
    refDeFora.current = ref;
  }, [ref]);

  const guardar = useCallback((elemento) => {
    setNo(elemento);

    if (typeof refDeFora.current === 'function') {
      refDeFora.current(elemento);
    } else if (refDeFora.current) {
      refDeFora.current.current = elemento;
    }
  }, []);

  useEffect(() => {
    // Sem `ResizeObserver` (testes em jsdom) não há medida de layout: o texto fica sem dica.
    if (!no || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const dono = no.parentElement?.closest(FOCAVEL);
    const medir = () => {
      const temOutraDica = Boolean(no.parentElement?.closest(JA_TEM_DICA));
      const agora = !temOutraDica && estaCortado(no);

      setCortado(agora);
      setTexto(agora ? no.textContent : '');
      setFocoProprio(agora && !dono);
    };
    const tamanho = new ResizeObserver(medir);
    const conteudo = new MutationObserver(medir);
    const focar = () => setAberto(dono.matches(':focus-visible'));
    const desfocar = () => setAberto(false);

    tamanho.observe(no);
    conteudo.observe(no, { characterData: true, childList: true, subtree: true });
    dono?.addEventListener('focus', focar);
    dono?.addEventListener('blur', desfocar);

    return () => {
      tamanho.disconnect();
      conteudo.disconnect();
      dono?.removeEventListener('focus', focar);
      dono?.removeEventListener('blur', desfocar);
    };
  }, [no]);

  // Arrastar um cartão fecha a dica: ela não pode ficar sobre o alvo de soltar.
  useEffect(() => {
    if (!aberto) {
      return undefined;
    }

    const fechar = () => setAberto(false);

    document.addEventListener('dragstart', fechar);

    return () => document.removeEventListener('dragstart', fechar);
  }, [aberto]);

  return (
    <Tooltip disableHoverablePopup onOpenChange={setAberto} open={aberto && cortado}>
      <TooltipTrigger
        closeOnClick
        ref={guardar}
        render={
          <Elemento
            {...props}
            // Acima do `::after` de link esticado, que engoliria o mouse.
            className={cn(
              'min-w-0',
              cortado && 'relative z-[1]',
              className,
              quebrarNoToque && NO_TOQUE,
            )}
            data-cortado={cortado || undefined}
            tabIndex={focoProprio ? 0 : props.tabIndex}
          />
        }
      >
        {children}
      </TooltipTrigger>
      {cortado && (
        <TooltipContent className="block max-w-sm wrap-anywhere whitespace-pre-line">
          {texto}
        </TooltipContent>
      )}
    </Tooltip>
  );
}
