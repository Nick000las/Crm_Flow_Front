/**
 * @file Card "Teto de desconto" da seção Autonomia (S2-A08): o maior desconto que o bot pode
 * oferecer. Sem teto, o bot nunca oferece desconto. Valida na hora e avisa a página se há mudança
 * não salva.
 */
import { useEffect, useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError } from '@/services/api-error';

import { useDefinirTetoDeDesconto } from '../../hooks/use-autonomia';
import { corpoDoTeto, textoDoPercentual, validarPercentual } from '../../lib/autonomia';
import { TEXTOS_AUTONOMIA as T } from '../../lib/autonomia-textos';

/**
 * @param {{
 *   teto: import('../../api/autonomia.api').AutonomiaDoBot['tetoDeDesconto'],
 *   idDoCampo: string,
 *   somenteLeitura?: boolean,
 *   onSujoChange?: (sujo: boolean) => void,
 * }} props
 */
export function TetoDeDesconto({ teto, idDoCampo, somenteLeitura = false, onSujoChange }) {
  const prefixo = useId();
  const [texto, setTexto] = useState(() => textoDoPercentual(teto.percentualMaximo));
  const [aviso, setAviso] = useState('');
  const gravar = useDefinirTetoDeDesconto();
  const { valor, erro } = validarPercentual(texto);
  const mudou = erro !== null || valor !== teto.percentualMaximo;
  // O back valida pelo esquema da chave (S2-A18): o campo vem como `valor.percentualMaximo`.
  const erroDoServidor =
    gravar.error instanceof ApiError
      ? (gravar.error.fields?.['valor.percentualMaximo']?.[0] ??
        gravar.error.fields?.percentualMaximo?.[0] ??
        gravar.error.message ??
        null)
      : null;
  const mensagem = erro ?? erroDoServidor;
  const porProduto = teto.porProduto ?? [];

  useEffect(() => {
    onSujoChange?.(mudou);
  }, [mudou, onSujoChange]);

  useEffect(() => () => onSujoChange?.(false), [onSujoChange]);

  function alterar(novo) {
    setTexto(novo);

    if (gravar.error) {
      gravar.reset();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (erro || !mudou || somenteLeitura) {
      return;
    }

    gravar.mutate(corpoDoTeto(valor, porProduto.length > 0 ? porProduto : undefined), {
      onSuccess: (dados) => {
        setTexto(textoDoPercentual(dados.tetoDeDesconto.percentualMaximo));
        setAviso(T.tetoSalvo);
      },
    });
  }

  return (
    <>
      <Card className="overflow-hidden p-0" layout="plain">
        <Form className="grid" noValidate onSubmit={handleSubmit}>
          <div className="grid gap-4 p-5">
            <div className="grid gap-1">
              <h3 className="text-sm font-semibold tracking-tight">{T.tetoTitulo}</h3>
              <p className="text-sm text-muted-foreground">{T.tetoDescricao}</p>
            </div>

            {gravar.error && !erroDoServidor && <ApiErrorAlert error={gravar.error} />}

            <div className="grid gap-1.5">
              <Label htmlFor={idDoCampo}>{T.tetoRotulo}</Label>
              <Input
                aria-describedby={[`${prefixo}-ajuda`, mensagem && `${prefixo}-erro`]
                  .filter(Boolean)
                  .join(' ')}
                aria-invalid={mensagem ? true : undefined}
                className="w-40 tabular-nums"
                disabled={somenteLeitura}
                id={idDoCampo}
                inputMode="decimal"
                onChange={(event) => alterar(event.target.value)}
                type="text"
                value={texto}
              />
              <p className="text-xs text-muted-foreground" id={`${prefixo}-ajuda`}>
                {T.tetoAjuda}
              </p>
              <FieldError id={`${prefixo}-erro`} message={mensagem} />
              {porProduto.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {T.tetoPorProduto(porProduto.length)}
                </p>
              )}
            </div>
          </div>

          {!somenteLeitura && (
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border bg-surface/60 px-5 py-3">
              <Button
                disabled={!mudou || erro !== null}
                loading={gravar.isPending}
                loadingText={T.tetoSalvando}
                size="sm"
                type="submit"
              >
                {T.tetoSalvar}
              </Button>
            </div>
          )}
        </Form>
      </Card>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}
