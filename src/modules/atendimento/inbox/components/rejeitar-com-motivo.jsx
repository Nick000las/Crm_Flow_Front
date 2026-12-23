/**
 * @file Formulário de rejeição de uma sugestão do bot com motivo (S2-A15, SOM-03): lista fechada de
 * motivos (grupo de rádio, setas mudam) e um texto livre curto e opcional. Foco no grupo ao abrir,
 * Escape cancela, o erro aparece no campo e o texto é só dado (o back o trata como tal).
 */
import { useEffect, useId, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Radio } from '@/components/ui/radio';
import { cn } from '@/lib/utils';

import {
  corpoDaRejeicao,
  MOTIVOS_DA_REJEICAO,
  TEXTO_DO_MOTIVO_MAXIMO,
  validarRejeicao,
} from '../../lib/aprovacoes';
import { TEXTOS_APROVACOES as T } from '../../lib/aprovacoes-textos';

/**
 * @param {{
 *   nome: string,
 *   enviando: boolean,
 *   erro?: string,
 *   onConfirmar: (corpo: { motivo: string, texto?: string }) => void,
 *   onCancelar: () => void,
 * }} props
 */
export function RejeitarComMotivo({ nome, enviando, erro, onConfirmar, onCancelar }) {
  const id = useId();
  const grupoRef = useRef(null);
  const [motivo, setMotivo] = useState('');
  const [texto, setTexto] = useState('');
  const [erros, setErros] = useState({});

  useEffect(() => {
    grupoRef.current?.querySelector('input')?.focus();
  }, []);

  function enviar(evento) {
    evento.preventDefault();

    if (enviando) {
      return;
    }

    const encontrados = validarRejeicao({ motivo, texto });

    setErros(encontrados);

    if (encontrados.motivo) {
      grupoRef.current?.querySelector('input')?.focus();

      return;
    }

    if (encontrados.texto) {
      document.getElementById(`${id}-texto`)?.focus();

      return;
    }

    onConfirmar(corpoDaRejeicao({ motivo, texto }));
  }

  return (
    <Form
      className="grid min-w-0 gap-3 rounded-lg border border-border bg-background p-3"
      noValidate
      onKeyDown={(evento) => {
        if (evento.key === 'Escape' && !enviando) {
          evento.preventDefault();
          onCancelar();
        }
      }}
      onSubmit={enviar}
    >
      <fieldset
        aria-describedby={erros.motivo ? `${id}-erro-motivo` : `${id}-ajuda`}
        aria-invalid={erros.motivo ? 'true' : undefined}
        className="grid min-w-0 gap-2"
      >
        <legend className="text-sm font-medium" id={`${id}-legenda`}>
          {T.motivoTitulo}
        </legend>
        <p className="text-xs text-muted-foreground" id={`${id}-ajuda`}>
          {T.motivoAjuda}
        </p>
        <div
          aria-labelledby={`${id}-legenda`}
          className="grid min-w-0 gap-1.5 sm:grid-cols-2"
          ref={grupoRef}
          role="radiogroup"
        >
          {MOTIVOS_DA_REJEICAO.map((opcao) => (
            <label
              className={cn(
                'flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors',
                motivo === opcao.valor ? 'border-primary/40 bg-primary/5' : 'border-border',
              )}
              key={opcao.valor}
            >
              <Radio
                checked={motivo === opcao.valor}
                disabled={enviando}
                name={`${id}-motivo`}
                onChange={() => {
                  setMotivo(opcao.valor);
                  setErros((atuais) => ({ ...atuais, motivo: undefined }));
                }}
                value={opcao.valor}
              />
              <span className="min-w-0">{opcao.rotulo}</span>
            </label>
          ))}
        </div>
        {erros.motivo && (
          <p
            className="flow-aparece text-xs text-destructive"
            id={`${id}-erro-motivo`}
            role="alert"
          >
            {erros.motivo}
          </p>
        )}
      </fieldset>

      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-texto`}>{T.textoRotulo}</Label>
        <Input
          aria-describedby={`${id}-texto-ajuda`}
          aria-invalid={erros.texto ? 'true' : undefined}
          autoComplete="off"
          disabled={enviando}
          id={`${id}-texto`}
          maxLength={TEXTO_DO_MOTIVO_MAXIMO}
          onChange={(evento) => {
            setTexto(evento.target.value);
            setErros((atuais) => ({ ...atuais, texto: undefined }));
          }}
          placeholder={T.textoPlaceholder}
          value={texto}
        />
        <p className="text-2xs text-muted-foreground tabular-nums" id={`${id}-texto-ajuda`}>
          {erros.texto ?? T.textoAjuda(TEXTO_DO_MOTIVO_MAXIMO - texto.length)} {T.textoSensivel}
        </p>
      </div>

      {erro && (
        <p className="flow-aparece text-xs text-destructive" role="alert">
          {erro}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button disabled={enviando} onClick={onCancelar} size="sm" type="button" variant="outline">
          {T.cancelar}
        </Button>
        <Button
          aria-label={`${T.confirmarRejeicao}: ${nome}`}
          loading={enviando}
          loadingText={T.rejeitando}
          size="sm"
          type="submit"
          variant="destructive"
        >
          {T.confirmarRejeicao}
        </Button>
      </div>
    </Form>
  );
}
