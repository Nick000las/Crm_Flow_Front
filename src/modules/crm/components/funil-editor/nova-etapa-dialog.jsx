/**
 * @file Inserir uma etapa aberta entre duas outras (ou no começo). Ganho e perdido já existem no
 * funil e ficam sempre no fim, então a etapa nova nunca entra depois deles.
 */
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

import { useCriarEtapa } from '../../hooks/use-pipelines';
import { corpoDaEtapaNova, ordemComEtapaNova, validarEtapa } from '../../lib/etapas-funil';
import { CamposDaEtapa } from './campos-da-etapa';
import { useFormEtapa } from './use-form-etapa';

/** Montado só com o diálogo aberto: cada abertura começa vazia. */
function FormNovaEtapa({ pipeline, depoisDe, comDias, onCriada }) {
  const criar = useCriarEtapa(pipeline.id);
  const { valores, alterar, erroDe, erroSemCampo, setErrosCliente } = useFormEtapa(null, criar);

  function handleSubmit(event) {
    event.preventDefault();

    const erros = validarEtapa(valores, { comDias });

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);

      return;
    }

    criar.mutate(
      {
        corpo: corpoDaEtapaNova(valores, { comDias }),
        ordem: (novoId) => ordemComEtapaNova(pipeline.status, novoId, depoisDe),
      },
      { onSuccess: (nova) => onCriada(nova.label ?? valores.label.trim()) },
    );
  }

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <CamposDaEtapa
        comDias={comDias}
        criando
        erroDe={erroDe}
        idBase="nova-etapa"
        onAlterar={alterar}
        valores={valores}
      />

      <Surge visivel={Boolean(erroSemCampo)}>
        <ApiErrorAlert error={criar.error} id="nova-etapa-erro" title="Não foi possível criar" />
      </Surge>

      <DialogFooter>
        <DialogClose render={<Button disabled={criar.isPending} type="button" variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button
          aria-busy={criar.isPending}
          disabled={criar.isPending}
          loading={criar.isPending}
          loadingText="Adicionando…"
          type="submit"
        >
          Adicionar etapa
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   depoisDe: number | undefined,
 *   comDias: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   onCriada: (nome: string) => void,
 * }} props `depoisDe`: índice na zona móvel (`-1` = no começo); `undefined` = fechado
 */
export function NovaEtapaDialog({ pipeline, depoisDe, comDias, onOpenChange, onCriada }) {
  const aberto = depoisDe !== undefined;

  return (
    <Dialog onOpenChange={onOpenChange} open={aberto}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nova etapa</DialogTitle>
          <DialogDescription>
            A etapa entra no funil {pipeline.nome}, antes de Ganho e Perdido.
          </DialogDescription>
        </DialogHeader>
        {aberto && (
          <FormNovaEtapa
            comDias={comDias}
            depoisDe={depoisDe}
            onCriada={(nome) => {
              onOpenChange(false);
              onCriada(nome);
            }}
            pipeline={pipeline}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
