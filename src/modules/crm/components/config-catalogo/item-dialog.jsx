/**
 * @file Criar ou editar um item do catálogo: nome, descrição, preço em reais e "a partir de".
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CampoForm } from '@/components/campo-form';
import { Surge } from '@/components/motion/surge';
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
import { Textarea } from '@/components/ui/textarea';
import { centavosDeReais, reaisDeCentavos } from '@/lib/dinheiro';
import { semChave } from '@/lib/objetos';
import { getFieldError } from '@/services/api';

import { useAtualizarItem, useCriarItem } from '../../hooks/use-catalogo';
import {
  LIMITE_DESCRICAO,
  LIMITE_NOME,
  payloadDoItem,
  validarItem,
  valoresDoItem,
} from '../../lib/catalogo';

const CAMPOS_DO_SERVIDOR = ['nome', 'descricao', 'preco'];

/** Montado só com o dialog aberto: cada abertura parte do item atual. */
function FormItem({ item, onSalvo }) {
  const editando = Boolean(item);
  const [valores, setValores] = useState(() => valoresDoItem(item));
  const [errosCliente, setErrosCliente] = useState({});
  const criar = useCriarItem();
  const atualizar = useAtualizarItem();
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

  // Ao sair do campo, "150" vira "150,00" (só se for um valor válido).
  function formatarPreco() {
    const preco = centavosDeReais(valores.preco);

    if ('valor' in preco) {
      alterar('preco', reaisDeCentavos(preco.valor));
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    const erros = validarItem(valores);

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);

      return;
    }

    const corpo = payloadDoItem(valores, item);

    if (!corpo) {
      onSalvo(null);

      return;
    }

    if (editando) {
      atualizar.mutate({ id: item.id, parcial: corpo }, { onSuccess: onSalvo });
    } else {
      criar.mutate(corpo, { onSuccess: onSalvo });
    }
  }

  const semPreco = !valores.preco.trim();

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <CampoForm erro={erroDe('nome')} id="item-nome" label="Nome" obrigatorio>
        {(controle) => (
          <Input
            {...controle}
            autoFocus
            maxLength={LIMITE_NOME}
            onChange={(event) => alterar('nome', event.target.value)}
            value={valores.nome}
          />
        )}
      </CampoForm>

      <CampoForm erro={erroDe('descricao')} id="item-descricao" label="Descrição">
        {(controle) => (
          <Textarea
            {...controle}
            maxLength={LIMITE_DESCRICAO}
            onChange={(event) => alterar('descricao', event.target.value)}
            value={valores.descricao}
          />
        )}
      </CampoForm>

      <CampoForm
        ajuda="Em reais. Vazio = sob consulta (o Assistente não informa valor)."
        erro={erroDe('preco')}
        id="item-preco"
        label="Preço (R$)"
      >
        {(controle) => (
          <Input
            {...controle}
            className="w-40 tabular-nums"
            inputMode="decimal"
            onBlur={formatarPreco}
            onChange={(event) => alterar('preco', event.target.value)}
            placeholder="0,00"
            value={valores.preco}
          />
        )}
      </CampoForm>

      <div className="flex items-center gap-2">
        <Checkbox
          checked={valores.aPartirDe && !semPreco}
          disabled={semPreco}
          id="item-a-partir-de"
          onCheckedChange={(marcado) => alterar('aPartirDe', Boolean(marcado))}
        />
        <Label htmlFor="item-a-partir-de">Preço "a partir de"</Label>
      </div>

      <Surge gap={4} visivel={Boolean(erroSemCampo)}>
        <ApiErrorAlert error={mutacao.error} id="item-erro" title="Não foi possível salvar" />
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
          loading={mutacao.isPending}
          loadingText="Salvando…"
          type="submit"
        >
          {editando ? 'Salvar alterações' : 'Criar item'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   item?: import('../../lib/catalogo').ItemDoCatalogo | null,
 *   onSalvo: (salvo: import('../../lib/catalogo').ItemDoCatalogo | null) => void,
 * }} props `onSalvo(null)` = nada mudou
 */
export function ItemDialog({ open, onOpenChange, item, onSalvo }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{item ? 'Editar item' : 'Novo item'}</DialogTitle>
          <DialogDescription>Produto ou serviço que o Assistente pode citar.</DialogDescription>
        </DialogHeader>
        {open && (
          <FormItem
            item={item}
            key={item?.id ?? 'novo'}
            onSalvo={(salvo) => {
              onOpenChange(false);
              onSalvo(salvo);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
