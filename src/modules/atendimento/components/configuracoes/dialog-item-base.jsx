/**
 * @file Diálogo de criação e edição de um item da base de conhecimento (pergunta frequente ou
 * dado fixo), com validação por campo e erro do back no campo.
 */
import { useEffect, useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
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

import { useCriarItemDaBase, useEditarItemDaBase } from '../../hooks/use-conhecimento';
import { corpoDoItem, erroDaBase, validarItem, valoresDoItem } from '../../lib/conhecimento';
import { TEXTOS_BASE as T } from '../../lib/conhecimento-textos';

/** Montado só com o dialog aberto: o rascunho nasce do item e morre ao fechar. */
function FormItem({ tipo, item, inicial, onSalvo, onSalvandoChange }) {
  const editando = Boolean(item);
  const prefixo = useId();
  const [valores, setValores] = useState(() => valoresDoItem(tipo, item ?? inicial));
  const [errosCliente, setErrosCliente] = useState({});
  const criar = useCriarItemDaBase();
  const editar = useEditarItemDaBase();
  const mutacao = editando ? editar : criar;
  const { porCampo, geral } = erroDaBase(tipo, mutacao.error);

  useEffect(() => {
    onSalvandoChange(mutacao.isPending);

    return () => onSalvandoChange(false);
  }, [mutacao.isPending, onSalvandoChange]);

  const erroDe = (campo) => errosCliente[campo] ?? porCampo[campo];

  function alterar(campo, valor) {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setErrosCliente((atuais) => semChave(atuais, campo));

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    const erros = validarItem(tipo, valores);

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);

      return;
    }

    const corpo = corpoDoItem(tipo, valores);

    if (editando) {
      editar.mutate(
        { tipo: tipo.tipo, id: item.id, corpo },
        { onSuccess: () => onSalvo(T.atualizado) },
      );
    } else {
      criar.mutate({ tipo: tipo.tipo, corpo }, { onSuccess: () => onSalvo(T.criado) });
    }
  }

  const campos = [
    { chave: 'campo1', rotulo: tipo.textos.campo1, limite: tipo.limite1, longo: false },
    { chave: 'campo2', rotulo: tipo.textos.campo2, limite: tipo.limite2, longo: true },
  ];

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      {geral && <ApiErrorAlert error={geral} />}

      {campos.map(({ chave, rotulo, limite, longo }, indice) => {
        const id = `${prefixo}-${chave}`;
        const erro = erroDe(chave);
        const Controle = longo ? Textarea : Input;

        return (
          <div className="grid gap-1.5" key={chave}>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={id}>{rotulo}</Label>
              <span className="text-xs text-muted-foreground tabular-nums">
                {valores[chave].length}/{limite}
              </span>
            </div>
            <Controle
              aria-describedby={erro ? `${id}-erro` : undefined}
              aria-invalid={erro ? true : undefined}
              autoFocus={indice === 0}
              className={longo ? 'field-sizing-fixed h-32 resize-none' : undefined}
              id={id}
              maxLength={limite}
              onChange={(e) => alterar(chave, e.target.value)}
              value={valores[chave]}
            />
            <FieldError id={`${id}-erro`} message={erro} />
          </div>
        );
      })}

      {tipo.temAtivo && (
        <div className="surface-subtle flex items-center justify-between gap-3 p-3.5">
          <div className="grid gap-0.5">
            <Label htmlFor={`${prefixo}-ativo`}>{T.ativoRotulo}</Label>
            <p className="text-xs text-muted-foreground" id={`${prefixo}-ativo-ajuda`}>
              {T.ativoAjuda}
            </p>
          </div>
          <Switch
            aria-describedby={`${prefixo}-ativo-ajuda`}
            checked={valores.ativo}
            id={`${prefixo}-ativo`}
            onCheckedChange={(marcado) => alterar('ativo', Boolean(marcado))}
          />
        </div>
      )}

      <DialogFooter>
        <DialogClose
          render={<Button disabled={mutacao.isPending} type="button" variant="outline" />}
        >
          {T.cancelar}
        </DialogClose>
        <Button loading={mutacao.isPending} loadingText={T.salvando} type="submit">
          {T.salvar}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   tipo: import('../../lib/conhecimento').TipoDaBase,
 *   item?: object | null,
 *   inicial?: { pergunta?: string, resposta?: string },
 *   abertura: number,
 *   onSalvo: (aviso: string) => void,
 * }} props
 */
export function DialogItemBase({ open, onOpenChange, tipo, item, inicial, abertura, onSalvo }) {
  const [salvando, setSalvando] = useState(false);

  return (
    <Dialog
      onOpenChange={(next) => {
        if (!salvando) {
          onOpenChange(next);
        }
      }}
      open={open}
    >
      <DialogContent className="sm:max-w-lg" showCloseButton={!salvando}>
        <DialogHeader>
          <DialogTitle>{item ? tipo.textos.tituloEditar : tipo.textos.tituloNovo}</DialogTitle>
          <DialogDescription>{tipo.textos.descricao}</DialogDescription>
        </DialogHeader>
        {open && (
          <FormItem
            inicial={inicial}
            item={item}
            key={`${item?.id ?? 'novo'}-${abertura}`}
            onSalvandoChange={setSalvando}
            onSalvo={(aviso) => {
              onOpenChange(false);
              onSalvo(aviso);
            }}
            tipo={tipo}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
