/**
 * @file Diálogo de transferência da conversa (S1-E03): escolher a pessoa e, se quiser, deixar uma
 * nota de até 500 caracteres. Quem perde a corrida (409) vê a mensagem do back e a tela relê.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';

import { destinoNoLimite, rotuloDoDestino } from '../../lib/equipes';
import { TEXTOS_DESTINO } from '../../lib/equipes-textos';
import { NOTA_DA_TRANSFERENCIA_MAXIMO } from '../constants';
import { useDestinos, useTransferir } from '../hooks/use-inbox';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';

/**
 * Conteúdo do diálogo. Montado a cada abertura: começa sem pessoa e sem nota.
 *
 * @param {{ conversaId: string, responsavelId: string | null, onTransferida: () => void }} props
 */
function FormTransferir({ conversaId, responsavelId, onTransferida }) {
  const id = useId();
  const [destino, setDestino] = useState('');
  const [nota, setNota] = useState('');
  const destinos = useDestinos(true);
  const transferir = useTransferir(conversaId);
  const opcoes = (destinos.data?.itens ?? []).filter((item) => item.id !== responsavelId);
  // S3-C03: com o roteamento ligado, a presença e a carga de cada um; no limite, só um aviso.
  const roteamentoAtivo = destinos.data?.roteamentoAtivo === true;
  const escolhido = opcoes.find((item) => item.id === destino);
  const semDestinos = Boolean(destinos.data) && opcoes.length === 0;
  const avisoDeLimite =
    roteamentoAtivo && destinoNoLimite(escolhido)
      ? TEXTOS_DESTINO.noLimite(escolhido.nome, escolhido.abertas, escolhido.limite)
      : null;

  function enviar(evento) {
    evento.preventDefault();

    if (!destino || transferir.isPending) {
      return;
    }

    transferir.mutate(
      { paraUsuarioId: destino, ...(nota.trim() && { nota: nota.trim() }) },
      { onSuccess: onTransferida },
    );
  }

  return (
    <Form className="flex flex-col gap-4" onSubmit={enviar}>
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-destino`}>{T.transferirPara}</Label>
        <NativeSelect
          aria-describedby={semDestinos ? `${id}-ajuda` : undefined}
          autoFocus
          id={`${id}-destino`}
          onChange={(evento) => setDestino(evento.target.value)}
          required
          value={destino}
        >
          <option value="">{destinos.isPending ? T.carregandoUsuarios : T.escolhaUsuario}</option>
          {opcoes.map((item) => (
            <option key={item.id} value={item.id}>
              {rotuloDoDestino(item, roteamentoAtivo, TEXTOS_DESTINO)}
            </option>
          ))}
        </NativeSelect>
        {semDestinos && (
          <p className="flow-aparece text-xs text-muted-foreground" id={`${id}-ajuda`}>
            {T.semDestinos}
          </p>
        )}
      </div>

      <Recolhivel aberto={Boolean(avisoDeLimite)} className="-mt-4">
        <div className="pt-4">
          <Alert data-aviso-limite="" variant="warning">
            <p className="text-foreground">{avisoDeLimite}</p>
          </Alert>
        </div>
      </Recolhivel>

      <ApiErrorAlert error={destinos.error} title={T.erroDestinos} />

      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-nota`}>{T.nota}</Label>
        <Textarea
          aria-describedby={`${id}-contador`}
          id={`${id}-nota`}
          maxLength={NOTA_DA_TRANSFERENCIA_MAXIMO}
          onChange={(evento) => setNota(evento.target.value)}
          placeholder={T.placeholderNota}
          rows={3}
          value={nota}
        />
        <p className="text-right text-2xs text-muted-foreground tabular-nums" id={`${id}-contador`}>
          {T.notaContador(nota.length, NOTA_DA_TRANSFERENCIA_MAXIMO)}
        </p>
      </div>

      <ApiErrorAlert error={transferir.error} title={T.erroTransferir} />

      <DialogFooter>
        <DialogClose
          render={<Button disabled={transferir.isPending} type="button" variant="outline" />}
        >
          {T.cancelar}
        </DialogClose>
        <Button
          disabled={!destino || transferir.isPending}
          loading={transferir.isPending}
          loadingText={T.transferindo}
          type="submit"
        >
          {T.confirmarTransferencia}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   conversaId: string,
 *   responsavelId: string | null,
 * }} props
 */
export function TransferirDialog({ open, onOpenChange, conversaId, responsavelId }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{T.transferirTitulo}</DialogTitle>
          <DialogDescription>{T.transferirDescricao}</DialogDescription>
        </DialogHeader>
        <FormTransferir
          conversaId={conversaId}
          onTransferida={() => onOpenChange(false)}
          responsavelId={responsavelId}
        />
      </DialogContent>
    </Dialog>
  );
}
