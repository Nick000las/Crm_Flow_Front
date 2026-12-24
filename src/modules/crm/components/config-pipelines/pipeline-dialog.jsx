/**
 * @file Renomear um funil. Criar é com `NovoFunilDialog` (por modelo).
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CampoForm } from '@/components/campo-form';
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
import { Input } from '@/components/ui/input';
import { focusFirstInvalidField } from '@/lib/form-validation';
import { getFieldError } from '@/services/api';

import { useAtualizarPipeline } from '../../hooks/use-pipelines';

const CAMPOS_DO_SERVIDOR = ['nome'];
const NOME_OBRIGATORIO = 'Informe o nome do funil';

/** Montado só com o dialog aberto: cada abertura parte do nome atual. */
function FormPipeline({ pipeline, onSalvo }) {
  const [nome, setNome] = useState(pipeline.nome);
  const [erroNome, setErroNome] = useState(null);
  const mutacao = useAtualizarPipeline();

  const erroDe = (campo) => (mutacao.error ? getFieldError(mutacao.error, campo) : null);
  const erroSemCampo = mutacao.error && !CAMPOS_DO_SERVIDOR.some(erroDe);

  function handleSubmit(event) {
    event.preventDefault();

    const limpo = nome.trim();

    if (!limpo) {
      setErroNome(NOME_OBRIGATORIO);
      focusFirstInvalidField(event.currentTarget, ['pipeline-nome']);

      return;
    }

    mutacao.mutate(
      { id: pipeline.id, parcial: { nome: limpo } },
      { onSuccess: () => onSalvo(limpo) },
    );
  }

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <CampoForm erro={erroNome ?? erroDe('nome')} id="pipeline-nome" label="Nome" obrigatorio>
        {(controle) => (
          <Input
            {...controle}
            autoFocus
            onChange={(event) => {
              setNome(event.target.value);
              setErroNome(null);
              mutacao.reset();
            }}
            value={nome}
          />
        )}
      </CampoForm>

      <Surge gap={4} visivel={Boolean(erroSemCampo)}>
        <ApiErrorAlert error={mutacao.error} id="pipeline-erro" title="Não foi possível salvar" />
      </Surge>

      <DialogFooter>
        <DialogClose
          render={<Button disabled={mutacao.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button
          aria-busy={mutacao.isPending}
          disabled={mutacao.isPending}
          type="submit"
          loading={mutacao.isPending}
          loadingText="Salvando…"
        >
          Salvar nome
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * Renomear um funil. Criar é com `NovoFunilDialog` (por modelo).
 *
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   onSalvo: (nome: string) => void,
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 * }} props
 */
export function PipelineDialog({ open, onOpenChange, onSalvo, pipeline }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Renomear funil</DialogTitle>
          <DialogDescription>O nome aparece nos negócios e no quadro.</DialogDescription>
        </DialogHeader>
        {open && (
          <FormPipeline
            onSalvo={(nome) => {
              onOpenChange(false);
              onSalvo(nome);
            }}
            pipeline={pipeline}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
