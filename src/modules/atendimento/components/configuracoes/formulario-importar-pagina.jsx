/**
 * @file Formulário "Importar página" da Base de conhecimento (S2-C02): campo de URL com aviso do
 * que acontece com o texto, progresso e erros que ensinam o que fazer.
 */
import { useId, useState } from 'react';
import { CircleAlert, Download, Info } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useImportarPagina } from '../../hooks/use-paginas-importadas';
import { avisoDaImportacao, erroDaImportacao, validarEndereco } from '../../lib/paginas-importadas';
import { TEXTOS_PAGINAS as T } from '../../lib/paginas-importadas-textos';

/**
 * @param {{ noLimite: boolean, onAviso: (texto: string) => void }} props
 */
export function FormularioImportarPagina({ noLimite, onAviso }) {
  const prefixo = useId();
  const [endereco, setEndereco] = useState('');
  const [erroLocal, setErroLocal] = useState('');
  const importar = useImportarPagina();
  const erroDoBack = erroDaImportacao(importar.error);
  const idCampo = `${prefixo}-endereco`;

  function alterar(valor) {
    setEndereco(valor);
    setErroLocal('');

    if (importar.error) {
      importar.reset();
    }
  }

  async function enviar(event) {
    event.preventDefault();

    const conferido = validarEndereco(endereco);

    if (!conferido.ok) {
      setErroLocal(conferido.erro);

      return;
    }

    try {
      const resultado = await importar.mutateAsync(conferido.url);

      setEndereco('');
      onAviso(avisoDaImportacao(resultado));
    } catch {
      // O erro aparece no alerta abaixo (`importar.error`); nada a fazer aqui.
    }
  }

  return (
    <div className="grid gap-4 border-b border-border px-5 py-4">
      <Alert icon={Info} variant="info">
        <p className="text-sm font-medium">{T.avisoTitulo}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-foreground/80">{T.avisoPublico}</p>
        <p className="mt-1 text-xs leading-relaxed text-foreground/80">{T.avisoVira}</p>
      </Alert>

      <Form className="grid gap-3" noValidate onSubmit={enviar}>
        <div className="grid gap-1.5">
          <Label htmlFor={idCampo}>{T.campoRotulo}</Label>
          <div className="flex flex-wrap items-start gap-2">
            <div className="grid min-w-0 flex-1 basis-64 gap-1.5">
              <Input
                aria-describedby={`${idCampo}-ajuda${erroLocal ? ` ${idCampo}-erro` : ''}`}
                aria-invalid={erroLocal ? true : undefined}
                autoComplete="off"
                disabled={noLimite || importar.isPending}
                id={idCampo}
                inputMode="url"
                onChange={(e) => alterar(e.target.value)}
                placeholder={T.campoPlaceholder}
                spellCheck={false}
                value={endereco}
              />
              <FieldError id={`${idCampo}-erro`} message={erroLocal} />
            </div>
            <Button
              disabled={noLimite}
              loading={importar.isPending}
              loadingText={T.importando}
              type="submit"
            >
              <Download aria-hidden="true" data-icon="inline-start" />
              {T.importar}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground" id={`${idCampo}-ajuda`}>
            {T.campoAjuda}
          </p>
        </div>

        <Recolhivel aberto={importar.isPending}>
          <p className="text-xs text-muted-foreground" role="status">
            {T.progresso}
          </p>
        </Recolhivel>

        {erroDoBack && (
          <Alert icon={CircleAlert} variant="destructive">
            <p className="text-sm font-medium">{erroDoBack.titulo}</p>
            <p className="mt-0.5 text-sm leading-relaxed break-words opacity-90">
              {erroDoBack.texto}
            </p>
          </Alert>
        )}
      </Form>
    </div>
  );
}
