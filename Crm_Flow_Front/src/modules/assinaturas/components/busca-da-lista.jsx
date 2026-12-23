/**
 * @file Campo de busca das listas das assinaturas, com espera entre as teclas.
 */
import { useState } from 'react';
import { Search } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';

const ESPERA_DA_BUSCA_MS = 350;

/**
 * O campo é livre enquanto se digita; o que vem de fora (voltar, link) o substitui.
 *
 * @param {{ valor: string, rotulo: string, onBuscar: (texto: string) => void } & Record<string, unknown>} props
 */
export function BuscaDaLista({ valor, rotulo, onBuscar, ...input }) {
  const [texto, setTexto] = useState(valor);
  const [daUrl, setDaUrl] = useState(valor);
  const buscar = useDebouncedCallback(onBuscar, ESPERA_DA_BUSCA_MS);

  if (valor !== daUrl) {
    setDaUrl(valor);

    if (valor !== texto.trim()) {
      setTexto(valor);
    }
  }

  return (
    <div className="relative min-w-56 flex-1">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        aria-label={rotulo}
        {...input}
        className="pl-9"
        maxLength={200}
        onChange={(event) => {
          setTexto(event.target.value);
          buscar(event.target.value.trim());
        }}
        onKeyDown={(event) => {
          // A busca já anda sozinha: dentro de um formulário, Enter não pode enviá-lo.
          if (event.key === 'Enter') {
            event.preventDefault();
          }
        }}
        placeholder={rotulo}
        type="search"
        value={texto}
      />
    </div>
  );
}
