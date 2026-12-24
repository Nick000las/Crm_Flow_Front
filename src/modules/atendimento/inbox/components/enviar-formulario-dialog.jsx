/**
 * @file Diálogo "Enviar anamnese" (S2-E02, CRM-08): escolher o formulário ativo do CRM e mandar
 * o link pessoal ao cliente pelo canal da conversa. Tudo por teclado: o seletor é nativo do
 * `ui/`, o erro é anunciado pelo `ApiErrorAlert`.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Recolhivel } from '@/components/motion/recolhivel';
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

import { useEnviarFormulario, useFormulariosAtivos } from '../hooks/use-formularios';
import { formularioPadrao } from '../lib/formularios';
import { TEXTOS_FORMULARIOS as T } from '../lib/formularios-textos';

/**
 * Conteúdo do diálogo. Montado a cada abertura: começa com o formulário sugerido.
 *
 * @param {{ conversaId: string, onEnviada: () => void }} props
 */
function FormEnviarFormulario({ conversaId, onEnviada }) {
  const id = useId();
  const formularios = useFormulariosAtivos(true);
  const enviar = useEnviarFormulario(conversaId);
  const lista = formularios.data ?? [];
  const [escolhido, setEscolhido] = useState('');
  const [reaproveitado, setReaproveitado] = useState(false);
  const selecionado = escolhido || formularioPadrao(lista) || '';

  function aoEscolher(evento) {
    setEscolhido(evento.target.value);
    setReaproveitado(false);
  }

  function aoEnviar(evento) {
    evento.preventDefault();

    if (!selecionado || enviar.isPending) {
      return;
    }

    enviar.mutate(selecionado, {
      onSuccess: (resposta) => {
        if (resposta?.reaproveitado) {
          setReaproveitado(true);

          return;
        }

        onEnviada();
      },
    });
  }

  return (
    <Form className="flex flex-col gap-4" onSubmit={aoEnviar}>
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-formulario`}>{T.escolha}</Label>
        <NativeSelect
          aria-describedby={`${id}-ajuda`}
          disabled={formularios.isPending || lista.length === 0}
          id={`${id}-formulario`}
          onChange={aoEscolher}
          required
          value={selecionado}
        >
          {formularios.isPending && <option value="">{T.carregando}</option>}
          {lista.map((formulario) => (
            <option key={formulario.id} value={formulario.id}>
              {formulario.nome}
            </option>
          ))}
        </NativeSelect>
        <p className="text-xs text-muted-foreground" id={`${id}-ajuda`}>
          {lista.length === 0 && !formularios.isPending ? T.motivoSemFormularios : T.escolhaAjuda}
        </p>
      </div>

      <ApiErrorAlert error={formularios.error} title={T.erroLista} />
      <ApiErrorAlert error={enviar.error} title={T.erroEnviar} />

      <Recolhivel aberto={reaproveitado} className="-mt-4">
        <div className="pt-4">
          <p className="text-sm text-muted-foreground" role="status">
            {T.reaproveitado}
          </p>
        </div>
      </Recolhivel>

      <DialogFooter>
        <DialogClose
          render={<Button disabled={enviar.isPending} type="button" variant="outline" />}
        >
          {T.cancelar}
        </DialogClose>
        <Button
          disabled={!selecionado || enviar.isPending || lista.length === 0}
          loading={enviar.isPending}
          loadingText={T.enviando}
          type="submit"
        >
          {T.confirmar}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{ open: boolean, onOpenChange: (open: boolean) => void, conversaId: string }} props
 */
export function EnviarFormularioDialog({ open, onOpenChange, conversaId }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{T.titulo}</DialogTitle>
          <DialogDescription>{T.descricao}</DialogDescription>
        </DialogHeader>
        <FormEnviarFormulario conversaId={conversaId} onEnviada={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
