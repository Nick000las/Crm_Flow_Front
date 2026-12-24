/**
 * @file Responder uma pergunta sem resposta com um documento (S3-F08).
 */
import { useId, useState } from 'react';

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

import { useCriarDocumentoDaLacuna } from '../../hooks/use-lacunas';
import { TEXTOS_LACUNAS } from '../../lib/lacunas-textos';

const T = TEXTOS_LACUNAS.documento;
const TITULO_MAXIMO = 120;
const TEXTO_MAXIMO = 20_000;

function FormDoDocumento({ item, mutacao, onCriado }) {
  const prefixo = useId();
  const [titulo, setTitulo] = useState(() => String(item.pergunta ?? '').slice(0, TITULO_MAXIMO));
  const [texto, setTexto] = useState('');
  const [validoAte, setValidoAte] = useState('');
  const [erros, setErros] = useState({});

  async function aoEnviar(evento) {
    evento.preventDefault();

    const faltas = {
      ...(!titulo.trim() && { titulo: T.faltaTitulo }),
      ...(!texto.trim() && { texto: T.faltaTexto }),
    };

    setErros(faltas);

    if (Object.keys(faltas).length > 0) {
      return;
    }

    try {
      const resultado = await mutacao.mutateAsync({
        id: item.id,
        corpo: { titulo: titulo.trim(), texto: texto.trim(), validoAte: validoAte || null },
      });

      onCriado(resultado?.documento?.estado === 'erro' ? T.falhou : T.criado);
    } catch {
      // O erro aparece no alerta do diálogo (`mutacao.error`).
    }
  }

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={aoEnviar}>
      {mutacao.error && <ApiErrorAlert error={mutacao.error} title={T.erro} />}
      <div className="grid gap-1.5">
        <Label htmlFor={`${prefixo}-titulo`}>{T.campoTitulo}</Label>
        <Input
          aria-describedby={erros.titulo ? `${prefixo}-titulo-erro` : undefined}
          aria-invalid={erros.titulo ? true : undefined}
          id={`${prefixo}-titulo`}
          maxLength={TITULO_MAXIMO}
          onChange={(evento) => setTitulo(evento.target.value)}
          value={titulo}
        />
        <FieldError id={`${prefixo}-titulo-erro`} message={erros.titulo} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`${prefixo}-texto`}>{T.campoTexto}</Label>
        <Textarea
          aria-describedby={erros.texto ? `${prefixo}-texto-erro` : undefined}
          aria-invalid={erros.texto ? true : undefined}
          autoFocus
          className="field-sizing-fixed h-40 resize-none"
          id={`${prefixo}-texto`}
          maxLength={TEXTO_MAXIMO}
          onChange={(evento) => setTexto(evento.target.value)}
          value={texto}
        />
        <FieldError id={`${prefixo}-texto-erro`} message={erros.texto} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`${prefixo}-validade`}>{T.campoValidade}</Label>
        <Input
          id={`${prefixo}-validade`}
          onChange={(evento) => setValidoAte(evento.target.value)}
          type="date"
          value={validoAte}
        />
      </div>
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
 *   item: import('../../api/lacunas.api').LacunaDaBase | null,
 *   onFechar: () => void,
 *   onAviso: (texto: string) => void,
 * }} props  Aberto enquanto houver `item`.
 */
export function DialogDocumentoDaLacuna({ item, onFechar, onAviso }) {
  const mutacao = useCriarDocumentoDaLacuna();

  function fechar() {
    mutacao.reset();
    onFechar();
  }

  return (
    <Dialog
      onOpenChange={(aberto) => {
        if (!aberto && !mutacao.isPending) {
          fechar();
        }
      }}
      open={Boolean(item)}
    >
      <DialogContent className="sm:max-w-lg" showCloseButton={!mutacao.isPending}>
        <DialogHeader>
          <DialogTitle>{T.titulo}</DialogTitle>
          <DialogDescription>{T.descricao}</DialogDescription>
        </DialogHeader>
        {item && (
          <FormDoDocumento
            item={item}
            key={item.id}
            mutacao={mutacao}
            onCriado={(aviso) => {
              fechar();
              onAviso(aviso);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
