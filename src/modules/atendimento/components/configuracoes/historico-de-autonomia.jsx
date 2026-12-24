/**
 * @file Bloco recolhido "Últimas mudanças" da aba "O que o bot pode fazer" (S2-A08): quem mudou o nível de uma
 * ação e quando. Só busca ao abrir; se falhar, avisa ali mesmo e o resto da tela segue normal.
 */
import { useState } from 'react';

import { FieldError } from '@/components/field-error';
import { Skeleton } from '@/components/ui/skeleton';

import { useHistoricoDeAutonomia } from '../../hooks/use-autonomia';
import { descreverMudanca } from '../../lib/autonomia';
import { TEXTOS_AUTONOMIA as T } from '../../lib/autonomia-textos';

/** @param {{ itens: { nome: string, titulo?: string }[] }} props  ações, para mostrar o título. */
export function HistoricoDeAutonomia({ itens }) {
  const [aberto, setAberto] = useState(false);
  const historico = useHistoricoDeAutonomia(20, { enabled: aberto });
  const mudancas = historico.data?.itens ?? [];

  return (
    <details
      className="rounded-xl border border-border px-5 py-3"
      onToggle={(event) => setAberto(event.currentTarget.open)}
    >
      <summary className="cursor-pointer text-sm font-medium">{T.historicoTitulo}</summary>
      <div className="mt-3 grid gap-2">
        {historico.isPending && aberto && !historico.error && (
          <div aria-busy="true" role="status">
            <span className="sr-only">{T.historicoCarregando}</span>
            <Skeleton className="h-4 w-3/4" />
          </div>
        )}
        <FieldError message={historico.error ? T.historicoErro : null} />
        {historico.data && mudancas.length === 0 && (
          <p className="flow-aparece text-sm text-muted-foreground">{T.historicoVazio}</p>
        )}
        {mudancas.length > 0 && (
          <ul className="flow-aparece grid gap-1.5 text-sm text-muted-foreground">
            {mudancas.map((mudanca) => (
              <li className="min-w-0 break-words" key={mudanca.id}>
                {descreverMudanca(mudanca, itens)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
