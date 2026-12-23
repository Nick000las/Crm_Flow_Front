/**
 * @file Selo semântico de estado operacional de um canal WhatsApp (`ativo`, `inativo`, `erro`).
 */
import { TriangleAlert } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { ESTADOS_CANAL } from '../constants';
import { rotuloDoEstado } from '../lib/canais';
import { TEXTOS_CANAIS } from '../lib/canais-textos';

/** Estado do canal: sempre texto (nunca só cor); erro ganha ícone e explicação. */
export function SeloEstadoCanal({ estado }) {
  const rotulo = rotuloDoEstado(estado);

  if (estado === ESTADOS_CANAL.ERRO) {
    return (
      <Tooltip>
        <TooltipTrigger render={<Badge tabIndex={0} variant="destructive" />}>
          <TriangleAlert aria-hidden="true" className="size-3" />
          {rotulo}
        </TooltipTrigger>
        <TooltipContent>{TEXTOS_CANAIS.ajudaEstadoErro}</TooltipContent>
      </Tooltip>
    );
  }

  return <Badge variant={estado === ESTADOS_CANAL.ATIVO ? 'success' : 'secondary'}>{rotulo}</Badge>;
}
