/**
 * @file Pessoa do CRM no lançamento: a busca que o CRM já tem (`/crm/leads/search`), e a escolhida
 * vira um selo com "Remover". Quem não é pessoa do CRM vai na contraparte, em texto livre.
 */
import { useId, useState } from 'react';
import { Search, UserRound, X } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { useBuscaPessoas } from '@/modules/kanban/hooks/use-busca-pessoas';
import { contatoDaPessoa } from '@/modules/kanban/lib/vinculo';

const ESPERA_DA_BUSCA_MS = 300;

/**
 * @param {{
 *   pessoa: { id: string, nome: string | null } | null,
 *   onChange: (pessoa: { id: string, nome: string | null } | null) => void,
 *   erro?: string | null,
 *   disabled?: boolean,
 * }} props
 */
export function PessoaDoLancamento({ pessoa, onChange, erro, disabled }) {
  const id = useId();
  const [texto, setTexto] = useState('');
  const [termo, setTermo] = useState('');
  const buscarComAtraso = useDebouncedCallback(setTermo, ESPERA_DA_BUSCA_MS);
  const busca = useBuscaPessoas(pessoa ? '' : termo);
  const pessoas = busca.data?.itens ?? [];
  const procurou = busca.isSuccess && !busca.isPlaceholderData && termo.trim().length >= 2;

  if (pessoa) {
    return (
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">Pessoa do CRM</span>
        <div className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
          <span className="flex min-w-0 items-center gap-2 text-sm">
            <UserRound aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{pessoa.nome ?? 'Pessoa indisponível'}</span>
          </span>
          <Button
            disabled={disabled}
            onClick={() => onChange(null)}
            size="sm"
            type="button"
            variant="ghost"
          >
            <X aria-hidden="true" />
            Remover
          </Button>
        </div>
        <FieldError id={`${id}-erro`} message={erro} />
      </div>
    );
  }

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>Pessoa do CRM (opcional)</Label>
      <Input
        aria-describedby={erro ? `${id}-erro` : undefined}
        disabled={disabled}
        id={id}
        onChange={(event) => {
          setTexto(event.target.value);
          buscarComAtraso(event.target.value);
        }}
        placeholder="Buscar pelo nome, e-mail ou telefone…"
        startIcon={Search}
        type="search"
        value={texto}
      />
      {busca.isFetching && <LoadingState inline label="Buscando pessoas…" />}
      <ApiErrorAlert error={busca.error} />
      {procurou && pessoas.length === 0 && (
        <p className="text-xs text-muted-foreground" role="status">
          Nenhuma pessoa encontrada. Use a contraparte para quem não está no CRM.
        </p>
      )}
      {pessoas.length > 0 && (
        <ul className="max-h-44 overflow-y-auto rounded-lg border border-border bg-card">
          {pessoas.map((item) => (
            <li key={item.id}>
              <Button
                className="h-auto w-full flex-col items-start gap-0.5 px-3 py-2 text-left whitespace-normal"
                onClick={() => {
                  onChange({ id: item.id, nome: item.nome ?? null });
                  setTexto('');
                  setTermo('');
                }}
                type="button"
                variant="ghost"
              >
                <span className="font-medium">{item.nome}</span>
                <span className="text-xs text-muted-foreground">{contatoDaPessoa(item)}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      <FieldError id={`${id}-erro`} message={erro} />
    </div>
  );
}
