/** @file Selo do prazo de primeira resposta na linha da conversa (S3-C04). */
import { useEffect, useState } from 'react';

import { Badge } from '@/components/ui/badge';

import { estadoDoSla, ESTADOS_DO_SLA } from '../../lib/sla';
import { TEXTOS_SLA as T } from '../../lib/sla-textos';

const RELOGIO_MS = 30_000;

/** @param {{ sla: { pertoEm: string | null, prazoEm: string } | null | undefined }} props */
export function SeloDoSla({ sla }) {
  const [agora, setAgora] = useState(() => Date.now());
  const temPrazo = Boolean(sla);

  // O selo muda com o relógio, sem nada novo chegar do servidor.
  useEffect(() => {
    if (!temPrazo) {
      return undefined;
    }

    const relogio = setInterval(() => setAgora(Date.now()), RELOGIO_MS);

    return () => clearInterval(relogio);
  }, [temPrazo]);

  const estado = estadoDoSla(sla, agora);

  if (!estado) {
    return null;
  }

  return (
    <Badge
      className="shrink-0"
      data-sla={estado}
      variant={estado === ESTADOS_DO_SLA.ESTOURADO ? 'destructive' : 'warning'}
    >
      {T.selo[estado]}
    </Badge>
  );
}
