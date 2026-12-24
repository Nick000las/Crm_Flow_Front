/**
 * @file Seleção múltipla de entrada livre (caso de `tags`): Enter adiciona, ✕ remove, Backspace
 * no campo vazio remove a última. `sugestoes` vira um `<datalist>` — o navegador autocompleta
 * sem prender a texto conhecido.
 */
import { useState } from 'react';
import { X } from 'lucide-react';

import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { ItemPresente, PresencaDeItens } from '@/components/motion/presenca';
import { Input } from '@/components/ui/input';
import { isComposingKeyEvent } from '@/lib/keyboard-shortcuts';
import { cn } from '@/lib/utils';

const TECLAS_ADICIONAR = new Set(['Enter', ',']);

/**
 * Seleção múltipla de entrada livre (caso de `tags`): Enter adiciona, ✕
 * remove, Backspace no campo vazio remove a última. `sugestoes` vira um
 * `<datalist>` — o navegador autocompleta sem prender a texto conhecido.
 *
 * @param {{
 *   value: string[],
 *   onChange: (tags: string[]) => void,
 *   id: string,
 *   sugestoes?: string[],
 * } & Record<string, unknown>} props demais props vão para o `Input`
 */
export function TagsInput({ value, onChange, id, sugestoes = [], ...controle }) {
  const [texto, setTexto] = useState('');
  const listaId = `${id}-sugestoes`;
  const disponiveis = sugestoes.filter((sugestao) => !value.includes(sugestao));

  function adicionar() {
    const tag = texto.trim();

    setTexto('');

    if (tag && !value.includes(tag)) {
      onChange([...value, tag]);
    }
  }

  function handleKeyDown(event) {
    if (
      isComposingKeyEvent(event) ||
      event.repeat ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    ) {
      return;
    }

    if (TECLAS_ADICIONAR.has(event.key)) {
      event.preventDefault();
      adicionar();
    } else if (event.key === 'Backspace' && texto === '' && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    // Sem `gap`: a lista fica montada vazia, para a última etiqueta conseguir sair.
    <div>
      <Input
        {...controle}

        id={id}
        list={disponiveis.length > 0 ? listaId : undefined}
        onBlur={adicionar}
        onChange={(event) => setTexto(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={controle.disabled ? undefined : 'Digite e tecle Enter'}
        value={texto}
      />
      <AlturaNaTroca chave={value.length} className="flow-root">
        <ul
          aria-label={value.length > 0 ? 'Itens adicionados' : undefined}
          className={cn('relative flex flex-wrap gap-1', value.length > 0 && 'mt-2')}
        >
          <PresencaDeItens>
            {value.map((tag) => (
              <ItemPresente
                as="li"
                className="inline-flex items-center gap-1 rounded-md border border-border px-1.5 py-0.5 text-xs"
                deslocar={false}
                key={tag}
              >
                {tag}
                {!controle.disabled && (
                  <button
                    aria-label={`Remover ${tag}`}
                    className="text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                    onClick={() => onChange(value.filter((atual) => atual !== tag))}
                    type="button"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                )}
              </ItemPresente>
            ))}
          </PresencaDeItens>
        </ul>
      </AlturaNaTroca>
      {disponiveis.length > 0 && (
        <datalist id={listaId}>
          {disponiveis.map((sugestao) => (
            <option key={sugestao} value={sugestao} />
          ))}
        </datalist>
      )}
    </div>
  );
}
