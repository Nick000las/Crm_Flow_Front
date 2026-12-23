/**
 * @file Envio de um documento (PDF, DOCX ou TXT) para a Base de conhecimento, com validade
 * opcional (S3-F07).
 */
import { useId, useRef, useState } from 'react';
import { Upload } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useEnviarDocumento } from '../../hooks/use-documentos';
import {
  ARQUIVOS_ACEITOS,
  problemaNoArquivo,
  TEXTOS_DOCUMENTOS as T,
} from '../../lib/documentos-da-base';

/** @param {{ maximoBytes?: number, onAviso: (texto: string) => void }} props */
export function FormularioEnviarDocumento({ maximoBytes, onAviso }) {
  const prefixo = useId();
  const campoArquivo = useRef(null);
  const [arquivo, setArquivo] = useState(null);
  const [validoAte, setValidoAte] = useState('');
  const [problema, setProblema] = useState(null);
  const enviar = useEnviarDocumento();

  async function aoEnviar(evento) {
    evento.preventDefault();

    const erro = problemaNoArquivo(arquivo, maximoBytes);

    if (erro) {
      setProblema(erro);

      return;
    }

    try {
      const documento = await enviar.mutateAsync({ arquivo, validoAte });

      setArquivo(null);
      setValidoAte('');
      campoArquivo.current.value = '';
      onAviso(documento?.estado === 'erro' ? T.enviadoComErro : T.enviado);
    } catch {
      // O erro aparece no alerta do formulário (`enviar.error`).
    }
  }

  return (
    <Form className="grid gap-3 border-b border-border px-5 py-4" noValidate onSubmit={aoEnviar}>
      {enviar.error && <ApiErrorAlert error={enviar.error} title={T.erroEnviar} />}
      <div className="flex flex-wrap items-start gap-3">
        <div className="grid min-w-0 flex-1 basis-56 gap-1.5">
          <Label htmlFor={`${prefixo}-arquivo`}>{T.arquivo}</Label>
          <Input
            accept={ARQUIVOS_ACEITOS}
            aria-describedby={problema ? `${prefixo}-erro` : undefined}
            aria-invalid={problema ? true : undefined}
            id={`${prefixo}-arquivo`}
            onChange={(evento) => {
              setArquivo(evento.target.files?.[0] ?? null);
              setProblema(null);
              enviar.reset();
            }}
            ref={campoArquivo}
            type="file"
          />
          <FieldError id={`${prefixo}-erro`} message={problema} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${prefixo}-validade`}>{T.validade}</Label>
          <Input
            id={`${prefixo}-validade`}
            onChange={(evento) => setValidoAte(evento.target.value)}
            type="date"
            value={validoAte}
          />
        </div>
        <Button
          className="sm:mt-5"
          loading={enviar.isPending}
          loadingText={T.enviando}
          type="submit"
        >
          <Upload aria-hidden="true" data-icon="inline-start" />
          {T.enviar}
        </Button>
      </div>
    </Form>
  );
}
