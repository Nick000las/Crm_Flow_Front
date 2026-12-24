/**
 * @file Diálogo de criar ou editar uma fila do atendimento (S3-C01): nome e quem recebe as
 * conversas dela (DONOs e OPERADORes ativos, vindos do painel). Erros do back (nome repetido,
 * pessoa inválida) aparecem no diálogo, que só fecha quando grava.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useAtualizarFila, useCriarFila } from '../../hooks/use-equipes';
import { alternarMembro } from '../../lib/equipes';
import { TEXTOS_EQUIPES as T } from '../../lib/equipes-textos';

/**
 * O formulário, montado a cada abertura com os valores da fila (ou vazio).
 *
 * @param {{
 *   fila: import('../../api/equipes.api').FilaDoPainel | null,
 *   atendentes: import('../../api/equipes.api').AtendenteDoPainel[],
 *   limiteDoNome: number,
 *   onSalva: () => void,
 * }} props
 */
function FormDaFila({ fila, atendentes, limiteDoNome, onSalva }) {
  const id = useId();
  const [nome, setNome] = useState(fila?.nome ?? '');
  const [membros, setMembros] = useState(fila?.membros ?? []);
  const [tentou, setTentou] = useState(false);
  const criar = useCriarFila();
  const atualizar = useAtualizarFila();
  const gravar = fila ? atualizar : criar;
  const limpo = nome.trim();
  const erroDoNome = !limpo
    ? T.nomeObrigatorio
    : limpo.length > limiteDoNome
      ? T.nomeLongo(limiteDoNome)
      : null;

  function enviar(evento) {
    evento.preventDefault();
    setTentou(true);

    if (erroDoNome || gravar.isPending) {
      return;
    }

    const corpo = { nome: limpo, membros };

    if (fila) {
      atualizar.mutate({ filaId: fila.id, ...corpo }, { onSuccess: onSalva });
    } else {
      criar.mutate(corpo, { onSuccess: onSalva });
    }
  }

  return (
    <Form className="flex flex-col gap-4" onSubmit={enviar}>
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-nome`}>{T.nomeDaFila}</Label>
        <Input
          aria-describedby={tentou && erroDoNome ? `${id}-nome-erro` : undefined}
          aria-invalid={tentou && erroDoNome ? true : undefined}
          autoFocus
          id={`${id}-nome`}
          maxLength={limiteDoNome}
          onChange={(evento) => setNome(evento.target.value)}
          value={nome}
        />
        <FieldError id={`${id}-nome-erro`} message={tentou ? erroDoNome : null} />
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">{T.pessoasDaFila}</legend>
        <ul className="grid max-h-60 gap-2 overflow-y-auto">
          {atendentes.map((atendente) => {
            const campo = `${id}-membro-${atendente.usuarioId}`;

            return (
              <li key={atendente.usuarioId} className="flex items-center gap-2">
                <Checkbox
                  checked={membros.includes(atendente.usuarioId)}
                  id={campo}
                  onCheckedChange={() =>
                    setMembros((atual) => alternarMembro(atual, atendente.usuarioId))
                  }
                />
                <Label className="font-normal" htmlFor={campo}>
                  {atendente.nome}
                </Label>
              </li>
            );
          })}
        </ul>
        <Recolhivel aberto={membros.length === 0}>
          <p className="text-xs text-muted-foreground">{T.semMembros}</p>
        </Recolhivel>
      </fieldset>

      <ApiErrorAlert error={gravar.error} title={T.erroSalvar} />

      <DialogFooter>
        <DialogClose
          render={<Button disabled={gravar.isPending} type="button" variant="outline" />}
        >
          {T.cancelar}
        </DialogClose>
        <Button loading={gravar.isPending} loadingText={T.salvando} type="submit">
          {T.salvarFila}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   fila: import('../../api/equipes.api').FilaDoPainel | null,
 *   atendentes: import('../../api/equipes.api').AtendenteDoPainel[],
 *   limiteDoNome: number,
 *   onSalva: () => void,
 * }} props
 */
export function FilaDialog({ open, onOpenChange, fila, atendentes, limiteDoNome, onSalva }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{fila ? T.editarFila : T.novaFila}</DialogTitle>
          <DialogDescription>{T.filasDescricao}</DialogDescription>
        </DialogHeader>
        {open && (
          <FormDaFila
            atendentes={atendentes}
            fila={fila}
            limiteDoNome={limiteDoNome}
            onSalva={() => {
              onSalva();
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
