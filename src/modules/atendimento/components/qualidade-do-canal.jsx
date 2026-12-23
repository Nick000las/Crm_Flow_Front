/**
 * @file Célula da qualidade do número na tabela de canais (S3-D04): a qualidade da Meta, a pausa
 * dos envios automáticos, verificar agora e a retomada manual do DONO com confirmação.
 */
import { useState } from 'react';
import { PauseCircle, RefreshCw } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { useRetomarEnviosAutomaticos, useVerificarQualidade } from '../hooks/use-canais';
import {
  estaPausado,
  QUALIDADES,
  retomadoAMao,
  rotuloDaQualidade,
  rotuloDoEvento,
  rotuloDoLimite,
  TEXTOS_QUALIDADE as T,
  varianteDaQualidade,
} from '../lib/qualidade-do-numero';

/** Selo com explicação (sempre texto, nunca só cor). */
function SeloComAjuda({ variant, ajuda, children, ...props }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<Badge tabIndex={0} variant={variant} {...props} />}>
        {children}
      </TooltipTrigger>
      <TooltipContent className="max-w-72">{ajuda}</TooltipContent>
    </Tooltip>
  );
}

/**
 * @param {{
 *   canal: import('../api/canais.api').Canal,
 *   estado: import('../api/canais.api').QualidadeDoCanal | undefined,
 *   podeRetomar: boolean,
 *   onAviso: (texto: string) => void,
 * }} props
 */
export function QualidadeDoCanal({ canal, estado, podeRetomar, onAviso }) {
  const verificar = useVerificarQualidade();
  const retomar = useRetomarEnviosAutomaticos();
  const [confirmando, setConfirmando] = useState(false);
  const qualidade = estado?.qualidade ?? QUALIDADES.DESCONHECIDA;
  const pausado = estaPausado(estado);
  const limite = rotuloDoLimite(estado?.limite);
  const ultimoEvento = rotuloDoEvento(estado?.ultimoEvento);

  function verificarAgora() {
    onAviso('');
    verificar.mutate(canal.id, { onSuccess: () => onAviso(T.verificado) });
  }

  async function confirmarRetomada() {
    await retomar.mutateAsync(canal.id);
    onAviso(T.retomado);
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5" data-qualidade-do-canal={canal.id}>
      {qualidade === QUALIDADES.DESCONHECIDA ? (
        <SeloComAjuda ajuda={T.semDado} variant="outline">
          {rotuloDaQualidade(qualidade)}
        </SeloComAjuda>
      ) : (
        <Badge variant={varianteDaQualidade(qualidade)}>{rotuloDaQualidade(qualidade)}</Badge>
      )}

      {pausado && (
        <SeloComAjuda
          ajuda={T.ajudaPausas[estado.pausa]}
          variant={estado.pausa === 'total' ? 'destructive' : 'warning'}
        >
          <PauseCircle aria-hidden="true" className="size-3" />
          {T.pausas[estado.pausa]}
        </SeloComAjuda>
      )}

      {estado?.errosAltos && <Badge variant="outline">{T.errosAltos}</Badge>}

      {retomadoAMao(estado) && (
        <SeloComAjuda ajuda={T.ajudaRetomadoAMao} variant="secondary">
          {T.retomadoAMao}
        </SeloComAjuda>
      )}

      <Button
        aria-label={`${T.verificar}: ${canal.nome}`}
        disabled={verificar.isPending}
        onClick={verificarAgora}
        size="icon-sm"
        title={T.verificar}
        type="button"
        variant="ghost"
      >
        <RefreshCw aria-hidden="true" className={verificar.isPending ? 'animate-spin' : ''} />
      </Button>

      {pausado && podeRetomar && (
        <Button onClick={() => setConfirmando(true)} size="sm" type="button" variant="outline">
          {T.retomar}
        </Button>
      )}

      {limite && <p className="w-full text-xs text-muted-foreground">{T.limite(limite)}</p>}

      {ultimoEvento && (
        <p className="w-full text-xs text-muted-foreground">{T.ultimoEvento(ultimoEvento)}</p>
      )}

      {verificar.error && (
        <p className="w-full text-xs text-destructive" role="alert">
          {verificar.error.message || T.erro}
        </p>
      )}

      <ModalPresence>
        {confirmando && (
          <ConfirmationDialog
            confirmLabel={T.confirmarRetomarAcao}
            description={T.confirmarRetomarDescricao}
            onClose={() => setConfirmando(false)}
            onConfirm={confirmarRetomada}
            pendingLabel={T.retomando}
            title={T.confirmarRetomarTitulo(canal.nome)}
          />
        )}
      </ModalPresence>
    </div>
  );
}
