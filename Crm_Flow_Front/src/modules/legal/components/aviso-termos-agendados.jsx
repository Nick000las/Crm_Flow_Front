/**
 * @file Aviso discreto no app quando há versão de documento legal publicada com vigência futura
 * (`agendados` de `GET /legal/pendencias`), com link para ler o texto antes da data.
 */
import { useState } from 'react';
import { CalendarClock, X } from 'lucide-react';

import { DocumentoLegalDialog } from '@/components/documento-legal-dialog';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { formatarDataLegal, rotuloDoDocumento } from '@/lib/legal';

import { caminhoDoDocumentoLegal } from '../api/legal.api';
import { usePendenciasLegais } from '../hooks/use-pendencias-legais';

export function AvisoTermosAgendados() {
  const { authApi } = useAuth();
  const { data } = usePendenciasLegais();
  const [fechado, setFechado] = useState(false);
  const [lendo, setLendo] = useState(null);

  const agendados = Array.isArray(data?.agendados)
    ? data.agendados.filter((item) => typeof item?.documentoId === 'string')
    : [];

  if (fechado || agendados.length === 0) {
    return null;
  }

  return (
    <div
      className="mb-4 flex items-start gap-3 rounded-lg border border-info/25 bg-info/10 px-3 py-2 text-sm"
      role="status"
    >
      <CalendarClock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-info" />
      <ul className="grid min-w-0 flex-1 gap-1">
        {agendados.map((item) => (
          <li className="flex flex-wrap items-center gap-x-2" key={item.documentoId}>
            <span>
              Nova versão de {rotuloDoDocumento(item.tipo)} a partir de{' '}
              {formatarDataLegal(item.vigenteDesde)}.
            </span>
            <Button
              className="h-auto p-0"
              onClick={() => setLendo(item)}
              size="sm"
              type="button"
              variant="link"
            >
              Ler
            </Button>
          </li>
        ))}
      </ul>
      <Button
        aria-label="Fechar aviso de novos termos"
        className="shrink-0"
        onClick={() => setFechado(true)}
        size="icon-sm"
        type="button"
        variant="ghost"
      >
        <X aria-hidden="true" />
      </Button>

      <DocumentoLegalDialog
        api={authApi}
        onClose={() => setLendo(null)}
        path={lendo ? caminhoDoDocumentoLegal(lendo.documentoId) : null}
        rotulo={lendo ? rotuloDoDocumento(lendo.tipo) : undefined}
      />
    </div>
  );
}
