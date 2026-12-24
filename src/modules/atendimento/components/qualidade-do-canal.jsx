/**
 * @file Célula da qualidade do número na tabela de canais (S3-D04): a qualidade da Meta, a pausa
 * dos envios automáticos, verificar agora e a retomada manual do DONO com confirmação.
 */
import { useState } from 'react';
import { PauseCircle, RefreshCw } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { FieldError } from '@/components/field-error';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Presenca } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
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

      <Presenca visivel={pausado} deslocar={false}>
        {pausado && (
          <SeloComAjuda
            ajuda={T.ajudaPausas[estado.pausa]}
            variant={estado.pausa === 'total' ? 'destructive' : 'warning'}
          >
            <PauseCircle aria-hidden="true" className="size-3" />
            {T.pausas[estado.pausa]}
          </SeloComAjuda>
        )}
      </Presenca>

      <Presenca visivel={Boolean(estado?.errosAltos)} deslocar={false}>
        <Badge variant="outline">{T.errosAltos}</Badge>
      </Presenca>

      <Presenca visivel={Boolean(retomadoAMao(estado))} deslocar={false}>
        <SeloComAjuda ajuda={T.ajudaRetomadoAMao} variant="secondary">
          {T.retomadoAMao}
        </SeloComAjuda>
      </Presenca>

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

      <Presenca visivel={Boolean(pausado && podeRetomar)} deslocar={false}>
        <Button onClick={() => setConfirmando(true)} size="sm" type="button" variant="outline">
          {T.retomar}
        </Button>
      </Presenca>

      <Recolhivel aberto={Boolean(limite)} className="w-full">
        {limite && <p className="text-xs text-muted-foreground">{T.limite(limite)}</p>}
      </Recolhivel>

      <Recolhivel aberto={Boolean(ultimoEvento)} className="w-full">
        {ultimoEvento && (
          <p className="text-xs text-muted-foreground">{T.ultimoEvento(ultimoEvento)}</p>
        )}
      </Recolhivel>

      <FieldError
        className="w-full"
        message={verificar.error ? verificar.error.message || T.erro : null}
      />

      <ModalPresence>
        {confirmando && (
          <ConfirmationDialog
            confirmLabel={T.confirmarRetomarAcao}
            confirmVariant="default"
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
