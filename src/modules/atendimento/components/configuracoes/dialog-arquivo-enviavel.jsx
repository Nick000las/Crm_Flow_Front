/**
 * @file Diálogo do arquivo da biblioteca (S2-D01): novo (nome, "quando enviar" e etiquetas do
 * arquivo escolhido) e edição (sem trocar o conteúdo). Validação por campo e erro do back.
 */
import { useEffect, useId, useState } from 'react';
import { FileText } from 'lucide-react';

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
import { Textarea } from '@/components/ui/textarea';
import { semChave } from '@/lib/objetos';

import {
  useEditarArquivoEnviavel,
  useEnviarArquivoEnviavel,
} from '../../hooks/use-arquivos-enviaveis';
import { formatarTamanho } from '../../inbox/lib/anexo';
import {
  corpoDaEdicao,
  limitesEfetivos,
  mensagemDoErroDoEnvio,
  validarFormulario,
  valoresIniciais,
} from '../../lib/arquivos-enviaveis';
import { TEXTOS_ARQUIVOS as T } from '../../lib/arquivos-enviaveis-textos';

/** Montado só com o diálogo aberto: o rascunho nasce do arquivo ou do item e morre ao fechar. */
function FormArquivo({ arquivo, item, limites, onSalvo, onSalvandoChange }) {
  const editando = Boolean(item);
  const prefixo = useId();
  const [valores, setValores] = useState(() => valoresIniciais({ arquivo, item }));
  const [erros, setErros] = useState({});
  const enviar = useEnviarArquivoEnviavel();
  const editar = useEditarArquivoEnviavel();
  const mutacao = editando ? editar : enviar;
  const { quandoMaximo } = limitesEfetivos(limites);
  const mensagemDoBack = mutacao.error ? mensagemDoErroDoEnvio(mutacao.error) : null;

  useEffect(() => {
    onSalvandoChange(mutacao.isPending);

    return () => onSalvandoChange(false);
  }, [mutacao.isPending, onSalvandoChange]);

  function alterar(campo, valor) {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setErros((atuais) => semChave(atuais, campo));

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  function handleSubmit(evento) {
    evento.preventDefault();

    const invalidos = validarFormulario(valores, limites);

    if (Object.keys(invalidos).length > 0) {
      setErros(invalidos);

      return;
    }

    const corpo = corpoDaEdicao(valores);

    if (editando) {
      editar.mutate({ id: item.id, corpo }, { onSuccess: () => onSalvo(T.avisos.atualizado) });
    } else {
      enviar.mutate({ arquivo, ...corpo }, { onSuccess: () => onSalvo(T.avisos.enviado) });
    }
  }

  const campo = (chave, rotulo, ajuda, controle) => {
    const id = `${prefixo}-${chave}`;
    const erro = erros[chave];

    return (
      <div className="grid gap-1.5">
        <Label htmlFor={id}>{rotulo}</Label>
        {controle({
          id,
          'aria-describedby': erro ? `${id}-erro` : `${id}-ajuda`,
          'aria-invalid': erro ? true : undefined,
        })}
        <p className="text-xs text-muted-foreground" id={`${id}-ajuda`}>
          {ajuda}
        </p>
        <FieldError id={`${id}-erro`} message={erro} />
      </div>
    );
  };

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      {mensagemDoBack && (
        <ApiErrorAlert
          error={mutacao.error}
          title={mensagemDoBack === mutacao.error.message ? undefined : mensagemDoBack}
        />
      )}

      {!editando && (
        <div className="surface-subtle flex items-center gap-3 p-3">
          <FileText aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{T.dialog.arquivo}</p>
            <p className="text-sm font-medium break-all text-foreground">{arquivo.name}</p>
            <p className="text-xs text-muted-foreground">{formatarTamanho(arquivo.size)}</p>
          </div>
        </div>
      )}

      {campo('nome', T.dialog.nome, T.dialog.nomeAjuda, (props) => (
        <Input
          {...props}
          autoComplete="off"
          autoFocus
          maxLength={120}
          onChange={(e) => alterar('nome', e.target.value)}
          value={valores.nome}
        />
      ))}

      {campo('quandoEnviar', T.dialog.quando, T.dialog.quandoAjuda, (props) => (
        <Textarea
          {...props}
          className="field-sizing-fixed h-20 resize-none"
          maxLength={quandoMaximo}
          onChange={(e) => alterar('quandoEnviar', e.target.value)}
          placeholder={T.dialog.quandoPlaceholder}
          value={valores.quandoEnviar}
        />
      ))}

      {campo('tags', T.dialog.tags, T.dialog.tagsAjuda, (props) => (
        <Input
          {...props}
          autoComplete="off"
          onChange={(e) => alterar('tags', e.target.value)}
          value={valores.tags}
        />
      ))}

      <DialogFooter>
        <DialogClose
          render={<Button disabled={mutacao.isPending} type="button" variant="outline" />}
        >
          {T.cancelar}
        </DialogClose>
        <Button
          loading={mutacao.isPending}
          loadingText={editando ? T.salvando : T.enviando}
          type="submit"
        >
          {editando ? T.salvar : T.novo}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   arquivo?: File | null,
 *   item?: import('../../api/arquivos-enviaveis.api').ArquivoEnviavel | null,
 *   limites?: object,
 *   abertura: number,
 *   onSalvo: (aviso: string) => void,
 * }} props  Sem `item`, é o envio do `arquivo` escolhido.
 */
export function DialogArquivoEnviavel({
  open,
  onOpenChange,
  arquivo = null,
  item = null,
  limites,
  abertura,
  onSalvo,
}) {
  const [salvando, setSalvando] = useState(false);
  const editando = Boolean(item);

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
          <DialogTitle>{editando ? T.dialog.tituloEditar : T.dialog.tituloNovo}</DialogTitle>
          <DialogDescription>
            {editando ? T.dialog.descricaoEditar : T.dialog.descricaoNovo}
          </DialogDescription>
        </DialogHeader>
        {open && (arquivo || item) && (
          <FormArquivo
            arquivo={arquivo}
            item={item}
            key={`${item?.id ?? arquivo?.name}-${abertura}`}
            limites={limites}
            onSalvandoChange={setSalvando}
            onSalvo={(aviso) => {
              onOpenChange(false);
              onSalvo(aviso);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
