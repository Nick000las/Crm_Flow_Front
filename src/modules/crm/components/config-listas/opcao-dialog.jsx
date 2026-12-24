/**
 * @file Criar ou editar uma opção de lista. As etapas de funil se editam só no editor do funil.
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
import { semChave } from '@/lib/objetos';
import { getFieldError } from '@/services/api';

import { useAtualizarOpcao, useCriarOpcao } from '../../hooks/use-listas';
import { payloadDaOpcao, validarOpcao, valoresDaOpcao } from '../../lib/listas';

const CAMPOS_DO_SERVIDOR = ['label', 'color'];
// Valor do seletor de cor quando a opção não tem cor (ele não aceita vazio).
const COR_INICIAL_DO_SELETOR = '#6b7280';

export function CampoCor({ value, onChange, controle }) {
  return (
    <div className="flex items-center gap-2">
      <Input
        aria-label="Escolher cor"
        className="size-9 shrink-0 cursor-pointer p-0.5"
        onChange={(event) => onChange(event.target.value)}
        type="color"
        value={value || COR_INICIAL_DO_SELETOR}
      />
      <Input
        {...controle}
        className="uppercase placeholder:normal-case"
        maxLength={7}
        onChange={(event) => onChange(event.target.value.trim())}
        placeholder="Sem cor"
        value={value}
      />
      <Button disabled={!value} onClick={() => onChange('')} type="button" variant="ghost">
        Sem cor
      </Button>
    </div>
  );
}

/** Montado só com o dialog aberto: cada abertura parte da opção atual. */
function FormOpcao({ tipo, opcao, onSalvo }) {
  const editando = Boolean(opcao);
  const [valores, setValores] = useState(() => valoresDaOpcao(tipo, opcao));
  const [errosCliente, setErrosCliente] = useState({});
  const criar = useCriarOpcao();
  const atualizar = useAtualizarOpcao();
  const mutacao = editando ? atualizar : criar;

  const erroDe = (campo) =>
    errosCliente[campo] ?? (mutacao.error ? getFieldError(mutacao.error, campo) : null);
  const erroSemCampo =
    mutacao.error && !CAMPOS_DO_SERVIDOR.some((campo) => getFieldError(mutacao.error, campo));

  function alterar(campo, valor) {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setErrosCliente((atuais) => semChave(atuais, campo));

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    const erros = validarOpcao(tipo, valores);

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);

      return;
    }

    const corpo = payloadDaOpcao(tipo, valores, opcao);

    if (!corpo) {
      onSalvo(null);

      return;
    }

    if (editando) {
      atualizar.mutate({ tipo, id: opcao.id, parcial: corpo }, { onSuccess: onSalvo });
    } else {
      criar.mutate({ tipo, corpo }, { onSuccess: onSalvo });
    }
  }

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <CampoForm erro={erroDe('label')} id="opcao-label" label="Nome" obrigatorio>
        {(controle) => (
          <Input
            {...controle}
            autoFocus

            onChange={(event) => alterar('label', event.target.value)}
            value={valores.label}
          />
        )}
      </CampoForm>

      {editando && (
        <p className="-mt-2 text-xs text-muted-foreground">
          Renomear não altera os leads que já usam esta opção.
        </p>
      )}

      <CampoForm erro={erroDe('color')} id="opcao-cor" label="Cor">
        {(controle) => (
          <CampoCor
            controle={controle}
            onChange={(cor) => alterar('color', cor)}
            value={valores.color}
          />
        )}
      </CampoForm>

      <Surge gap={4} visivel={Boolean(erroSemCampo)}>
        <ApiErrorAlert error={mutacao.error} id="opcao-erro" title="Não foi possível salvar" />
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
          {editando ? 'Salvar alterações' : 'Criar opção'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * Criar ou editar uma opção de lista.
 *
 * @param {{
 *   tipo: string,
 *   rotuloDaLista: string,
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   opcao?: import('../../lib/listas').OpcaoConfigurada | null,
 *   onSalvo: (salva: import('../../lib/listas').OpcaoConfigurada | null) => void,
 * }} props `onSalvo(null)` = nada mudou
 */
export function OpcaoDialog({ tipo, rotuloDaLista, open, onOpenChange, opcao, onSalvo }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{opcao ? 'Editar opção' : 'Nova opção'}</DialogTitle>
          <DialogDescription>
            {rotuloDaLista} — aparece nos seletores do lead e nos filtros.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <FormOpcao
            key={opcao?.id ?? 'nova'}
            onSalvo={(salva) => {
              onOpenChange(false);
              onSalvo(salva);
            }}
            opcao={opcao}
            tipo={tipo}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
