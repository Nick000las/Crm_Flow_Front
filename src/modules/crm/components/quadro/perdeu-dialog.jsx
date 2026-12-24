/**
 * @file Lista de motivos da perda (S2-014): abre ao soltar um card em "Perdeu" (ou ao tocar em
 * "Perdeu" no painel do negócio). Um clique escolhe o motivo, outro confirma. O foco abre no
 * primeiro motivo e volta ao card ao cancelar.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Surge } from '@/components/motion/surge';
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
import { Radio } from '@/components/ui/radio';
import { toApiError } from '@/services/api';

import { opcoesDoSeletor } from '../../lib/opcoes';

/** Montado só com o diálogo aberto: cada abertura começa sem motivo escolhido. */
function FormPerdeu({ campoMotivo, onConfirmar }) {
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);
  const opcoes = opcoesDoSeletor(campoMotivo, '');

  async function handleSubmit(event) {
    event.preventDefault();

    if (!motivo) {
      return;
    }

    setEnviando(true);
    setErro(null);

    try {
      await onConfirmar(motivo);
    } catch (error) {
      setErro(toApiError(error));
      setEnviando(false);
    }
  }

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <fieldset className="grid gap-1.5" disabled={enviando}>
        <legend className="mb-1.5 text-sm font-medium">{campoMotivo.label}</legend>
        {opcoes.map((opcao) => (
          <Label
            className="cursor-pointer rounded-lg border border-border bg-card px-3 py-2.5 font-normal has-checked:border-primary has-checked:ring-1 has-checked:ring-primary hover:bg-muted/50 motion-reduce:transition-none"
            key={opcao.valor}
          >
            <Radio
              checked={motivo === opcao.valor}
              name="perdeu-motivo"
              onChange={() => {
                setMotivo(opcao.valor);
                setErro(null);
              }}
              value={opcao.valor}
            />
            {opcao.rotulo}
          </Label>
        ))}
      </fieldset>

      <Surge visivel={Boolean(erro)}>
        <ApiErrorAlert error={erro} id="perdeu-erro" title="Não foi possível marcar como perdido" />
      </Surge>

      <DialogFooter>
        <DialogClose render={<Button disabled={enviando} type="button" variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button
          aria-busy={enviando}
          disabled={enviando || !motivo}
          loading={enviando}
          loadingText="Salvando…"
          type="submit"
        >
          Confirmar
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   aberto: boolean,
 *   titulo: string,
 *   etapa: string,
 *   campoMotivo: { label: string, opcoes?: string[] | null } | null,
 *   onConfirmar: (motivo: string) => Promise<unknown>,
 *   onFechar: () => void,
 * }} props `etapa`: o nome da etapa de perda que recebe o negócio; `onConfirmar` rejeita com o
 *   erro para ele aparecer no diálogo (a lista fica, e o motivo escolhido também)
 */
export function PerdeuDialog({ aberto, titulo, etapa, campoMotivo, onConfirmar, onFechar }) {
  return (
    <Dialog onOpenChange={(proximo) => !proximo && onFechar()} open={aberto}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Por que perdeu?</DialogTitle>
          <DialogDescription>
            {`"${titulo}" vai para ${etapa}. Escolha o motivo e confirme.`}
          </DialogDescription>
        </DialogHeader>
        {aberto && campoMotivo && (
          <FormPerdeu campoMotivo={campoMotivo} onConfirmar={onConfirmar} />
        )}
      </DialogContent>
    </Dialog>
  );
}
