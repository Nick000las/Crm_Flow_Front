/**
 * @file Registrar ou editar uma atividade. Os tipos vêm da lista `tipo_atividade`
 * (Configurações › Listas); sem acesso a ela, o dialog explica em vez do form.
 */
import { useState } from 'react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { CampoForm } from '@/components/campo-form';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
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
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { semChave } from '@/lib/objetos';
import { cn } from '@/lib/utils';
import { getFieldError, isAccessError } from '@/services/api';

import { LIMITES_ATIVIDADE } from '../../constants';
import { useCriarAtividade, useEditarAtividade } from '../../hooks/use-atividades';
import {
  atalhosDeData,
  opcoesDeTipo,
  payloadDaAtividade,
  tipoDaTarefa,
  validarAtividade,
  valoresDaAtividade,
} from '../../lib/atividades';

const CAMPOS_DO_SERVIDOR = ['tipo', 'titulo', 'notas', 'agendadaPara'];
const INPUT_CLASS = 'w-full';

/** Montado só com o dialog aberto: cada abertura parte da atividade atual. */
function FormAtividade({ leadId, atividade, iniciais, tarefa, tipos, onSalvo }) {
  const editando = Boolean(atividade);
  const [digitados, setDigitados] = useState(() => valoresDaAtividade(atividade, iniciais));
  const [atalhos] = useState(() => atalhosDeData(new Date()));
  const [errosCliente, setErrosCliente] = useState({});
  const criar = useCriarAtividade(leadId);
  const editar = useEditarAtividade(leadId);
  const mutacao = editando ? editar : criar;
  // Os tipos podem chegar depois de aberto: até alguém escolher, vale o de tarefa.
  const valores =
    tarefa && !digitados.tipo ? { ...digitados, tipo: tipoDaTarefa(tipos) } : digitados;

  const erroDe = (campo) =>
    errosCliente[campo] ?? (mutacao.error ? getFieldError(mutacao.error, campo) : null);
  const erroSemCampo =
    mutacao.error && !CAMPOS_DO_SERVIDOR.some((campo) => getFieldError(mutacao.error, campo));

  function alterar(campo, valor) {
    setDigitados((atuais) => ({ ...atuais, [campo]: valor }));
    setErrosCliente((atuais) => semChave(atuais, campo));

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    const erros = validarAtividade(valores);

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);

      return;
    }

    const corpo = payloadDaAtividade(valores, atividade);

    if (!corpo) {
      onSalvo(null);

      return;
    }

    if (editando) {
      editar.mutate(
        { id: atividade.id, parcial: corpo },
        { onSuccess: () => onSalvo('Atividade atualizada.') },
      );

      return;
    }

    const registrada = tarefa ? 'Tarefa criada.' : 'Atividade registrada.';
    const aviso = corpo.concluida ? 'Atividade registrada como concluída.' : registrada;

    criar.mutate(corpo, { onSuccess: () => onSalvo(aviso) });
  }

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <CampoForm erro={erroDe('tipo')} id="atividade-tipo" label="Tipo" obrigatorio>
        {(controle) => (
          <SelectSimples
            {...controle}
            onChange={(tipo) => alterar('tipo', tipo)}
            opcoes={opcoesDeTipo(tipos, atividade?.tipo)}
            value={valores.tipo}
          />
        )}
      </CampoForm>

      <CampoForm erro={erroDe('titulo')} id="atividade-titulo" label="Título" obrigatorio>
        {(controle) => (
          <Input
            {...controle}
            autoFocus
            className={INPUT_CLASS}
            maxLength={LIMITES_ATIVIDADE.TITULO}
            onChange={(event) => alterar('titulo', event.target.value)}
            placeholder="Ex.: Ligar para apresentar a proposta"
            value={valores.titulo}
          />
        )}
      </CampoForm>

      <CampoForm erro={erroDe('notas')} id="atividade-notas" label="Notas">
        {(controle) => (
          <Textarea
            {...controle}
            className="min-h-24"
            maxLength={LIMITES_ATIVIDADE.NOTAS}
            onChange={(event) => alterar('notas', event.target.value)}
            value={valores.notas}
          />
        )}
      </CampoForm>

      <div>
        {!editando && !tarefa && (
          <div className="flex items-center gap-2">
            <Switch
              checked={valores.jaAconteceu}
              id="atividade-ja-aconteceu"
              onCheckedChange={(ligado) => alterar('jaAconteceu', ligado)}
            />
            <Label htmlFor="atividade-ja-aconteceu">
              Já aconteceu (registra como concluída agora)
            </Label>
          </div>
        )}

        <Recolhivel aberto={!valores.jaAconteceu}>
          <div className={cn('grid gap-2', !editando && !tarefa && 'pt-4')}>
            <CampoForm erro={erroDe('agendadaPara')} id="atividade-agenda" label="Agendada para">
              {(controle) => (
                <Input
                  {...controle}
                  className={`${INPUT_CLASS} tabular-nums`}
                  onChange={(event) => alterar('agendadaPara', event.target.value)}
                  type="datetime-local"
                  value={valores.agendadaPara}
                />
              )}
            </CampoForm>
            {!editando && (
              <div aria-label="Atalhos de data" className="flex flex-wrap gap-1.5" role="group">
                {atalhos.map(({ rotulo, valor }) => {
                  const escolhido = valores.agendadaPara === valor;

                  return (
                    <Button
                      aria-pressed={escolhido}
                      key={rotulo}
                      onClick={() => alterar('agendadaPara', escolhido ? '' : valor)}
                      size="xs"
                      type="button"
                      variant={escolhido ? 'secondary' : 'outline'}
                    >
                      {rotulo}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>
        </Recolhivel>
      </div>

      <Surge visivel={Boolean(erroSemCampo)}>
        <ApiErrorAlert error={mutacao.error} id="atividade-erro" title="Não foi possível salvar" />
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
          {editando ? 'Salvar alterações' : tarefa ? 'Criar tarefa' : 'Registrar'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * Registrar ou editar uma atividade. Os tipos vêm da lista `tipo_atividade`
 * (Configurações › Listas); sem acesso a ela, o dialog explica em vez do form.
 *
 * @param {{
 *   leadId: string,
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   atividade?: import('../../api/atividades.api').Atividade | null,
 *   iniciais?: { tipo?: string, titulo?: string, jaAconteceu?: boolean },
 *   tarefa?: boolean,
 *   tipos: import('../../lib/opcoes').Opcao[] | undefined,
 *   erroDosTipos: unknown,
 *   onSalvo: (aviso: string | null) => void,
 * }} props `onSalvo(null)` = nada mudou; `iniciais`, o que já foi digitado; `tarefa`, algo a fazer,
 *   com o tipo já escolhido e sem "Já aconteceu"
 */
export function AtividadeDialog({
  leadId,
  open,
  onOpenChange,
  atividade,
  iniciais,
  tarefa = false,
  tipos,
  erroDosTipos,
  onSalvo,
}) {
  const tituloDaCriacao = tarefa ? 'Criar tarefa' : 'Registrar atividade';

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{atividade ? 'Editar atividade' : tituloDaCriacao}</DialogTitle>
          <DialogDescription>
            {tarefa
              ? 'O próximo passo com este lead.'
              : 'Ligação, reunião, tarefa: o que foi ou vai ser feito com este lead.'}
          </DialogDescription>
        </DialogHeader>
        {open &&
          (isAccessError(erroDosTipos) ? (
            <AcessoIndisponivel error={erroDosTipos} />
          ) : erroDosTipos ? (
            <ApiErrorAlert
              error={erroDosTipos}
              id="atividade-tipos-erro"
              title="Não foi possível carregar os tipos"
            />
          ) : (
            <FormAtividade
              atividade={atividade}
              iniciais={iniciais}
              key={atividade?.id ?? 'nova'}
              leadId={leadId}
              onSalvo={(aviso) => {
                onOpenChange(false);
                onSalvo(aviso);
              }}
              tarefa={tarefa}
              tipos={tipos}
            />
          ))}
      </DialogContent>
    </Dialog>
  );
}
