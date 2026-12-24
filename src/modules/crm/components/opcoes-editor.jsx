/**
 * @file Lista editável das opções de um campo de seleção: uma linha por opção, com adicionar e
 * remover. Sempre sobra ao menos uma linha.
 */
import { useLayoutEffect, useRef } from 'react';
import { Plus, X } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { useChavesDaLista } from '@/components/motion/use-chaves-da-lista';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { isComposingKeyEvent } from '@/lib/keyboard-shortcuts';

/**
 * Lista editável das opções de um campo de seleção: uma linha por opção,
 * com adicionar e remover. Sempre sobra ao menos uma linha.
 *
 * @param {{
 *   opcoes: string[],
 *   onChange: (opcoes: string[]) => void,
 *   erro?: string | null,
 *   erroId: string,
 * }} props
 */
export function OpcoesEditor({ opcoes, onChange, erro, erroId }) {
  const listRef = useRef(null);
  const pendingFocus = useRef(null);
  const { chaves, remover: removerChave } = useChavesDaLista(opcoes.length);

  // A linha que está fechando continua na tela, `inert`, e não conta.
  const inputDaLinha = (indice) =>
    [...(listRef.current?.querySelectorAll('input') ?? [])].filter(
      (input) => !input.closest('[inert]'),
    )[indice];

  useLayoutEffect(() => {
    if (pendingFocus.current !== null) {
      inputDaLinha(pendingFocus.current)?.focus();
      pendingFocus.current = null;
    }
  });

  function focusOption(index) {
    const input = inputDaLinha(index);

    if (input) {
      input.focus();
    } else {
      pendingFocus.current = index;
    }
  }

  const alterar = (indice, texto) =>
    onChange(opcoes.map((opcao, atual) => (atual === indice ? texto : opcao)));
  const remover = (indice) => {
    const restantes = opcoes.filter((_, atual) => atual !== indice);

    // Na última linha só o texto é limpo: ela fica.
    if (restantes.length === 0) {
      onChange(['']);
      focusOption(0);

      return;
    }

    removerChave(indice);
    onChange(restantes);
    // Só depois do render: agora o índice ainda aponta para a linha que vai sair.
    pendingFocus.current = Math.min(indice, restantes.length - 1);
  };

  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={erro ? erroId : undefined}>
      <legend className="mb-1.5 text-sm font-medium">
        Opções
        <span className="text-destructive" aria-hidden="true">
          *
        </span>
        <span className="sr-only">(obrigatório)</span>
      </legend>

      <div ref={listRef}>
        <ListaQueAbre as="ol" className="-mb-1.5" ordem={chaves}>
          {opcoes.map((opcao, indice) => (
            <ItemRecolhivel as="li" data-item-animado={chaves[indice]} key={chaves[indice]}>
              <div className="flex items-center gap-1.5 pb-1.5">
                <span className="w-5 text-right text-2xs text-muted-foreground tabular-nums">
                  {indice + 1}
                </span>
                <Input
                  aria-invalid={erro ? true : undefined}
                  aria-label={`Opção ${indice + 1}`}

                  onChange={(event) => alterar(indice, event.target.value)}
                  onKeyDown={(event) => {
                    // Enter na última opção já abre a próxima.
                    if (
                      event.key === 'Enter' &&
                      !isComposingKeyEvent(event) &&
                      !event.repeat &&
                      !event.ctrlKey &&
                      !event.metaKey &&
                      !event.altKey
                    ) {
                      event.preventDefault();

                      if (indice === opcoes.length - 1 && opcao.trim()) {
                        onChange([...opcoes, '']);
                        focusOption(indice + 1);
                      }
                    }
                  }}
                  value={opcao}
                />
                <Button
                  aria-label={`Remover opção ${indice + 1}`}
                  onClick={() => remover(indice)}
                  size="icon"
                  type="button"
                  variant="ghost"
                >
                  <X aria-hidden="true" />
                </Button>
              </div>
            </ItemRecolhivel>
          ))}
        </ListaQueAbre>
      </div>

      <Button
        className="w-fit"
        onClick={() => {
          onChange([...opcoes, '']);
          focusOption(opcoes.length);
        }}
        size="sm"
        type="button"
        variant="outline"
      >
        <Plus aria-hidden="true" />
        Adicionar opção
      </Button>

      <Surge gap={2} visivel={Boolean(erro)}>
        <FieldError id={erroId} message={erro} />
      </Surge>
    </fieldset>
  );
}
