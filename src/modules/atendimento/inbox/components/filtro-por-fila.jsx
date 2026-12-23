/**
 * @file Filtro da lista do inbox por fila de atendimento (S3-C06): um seletor, só quando a empresa
 * tem mais de uma fila (ou a URL já pede uma). O estado fica na URL (`?fila=`).
 */
import { useId } from 'react';

import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';

import { useFilas } from '../../hooks/use-equipes';
import { useFiltroPorFila } from '../hooks/use-filtro-por-fila';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';

export function FiltroPorFila() {
  const id = useId();
  const [fila, mudar] = useFiltroPorFila();
  const { data: filas = [] } = useFilas();

  // Uma fila só não tem o que filtrar.
  if (filas.length < 2 && !fila) {
    return null;
  }

  return (
    <div
      className="flow-aparece flex items-center gap-2 border-t border-border px-3 py-2"
      data-filtro-fila=""
    >
      <Label className="meta-label text-muted-foreground" htmlFor={id}>
        {T.filtros.fila}
      </Label>
      <NativeSelect
        className="min-w-0 flex-1"
        id={id}
        onChange={(evento) => mudar(evento.target.value)}
        value={fila ?? ''}
      >
        <option value="">{T.filtros.todasAsFilas}</option>
        {filas.map((item) => (
          <option key={item.id} value={item.id}>
            {item.nome}
          </option>
        ))}
        {fila && !filas.some((item) => item.id === fila) && (
          <option value={fila}>{T.filtros.filaRemovida}</option>
        )}
      </NativeSelect>
    </div>
  );
}
