/**
 * @file Bloco "Espera para juntar mensagens" da aba "Jeito de conversar": quantos segundos o bot espera o cliente
 * terminar de escrever antes de responder.
 */
import { useId, useRef, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

import { useEspera, useSalvarEspera } from '../../hooks/use-espera';
import { useRascunhoDaSecao } from '../../hooks/use-rascunho-da-secao';
import { validarEspera } from '../../lib/espera';

const T = Object.freeze({
  carregando: 'Carregando a espera para juntar mensagens…',
  titulo: 'Espera para juntar mensagens',
  descricao:
    'Quem escreve em várias mensagens curtas recebe uma resposta só: o bot espera este tempo depois da última.',
  campo: 'Espera em segundos',
  ajuda: (minimo, maximo, padrao) => `De ${minimo} a ${maximo} segundos. O padrão é ${padrao}.`,
  usarPadrao: 'Usar o padrão',
  salvo: 'Espera para juntar mensagens salva.',
});

/**
 * @param {{
 *   config: import('../../api/espera.api').EsperaParaAgrupar,
 * }} props
 */
function FormEspera({ config }) {
  const prefixo = useId();
  const idCampo = `${prefixo}-segundos`;
  const idAjuda = `${prefixo}-ajuda`;
  const idErro = `${prefixo}-erro`;
  const campoRef = useRef(null);
  // `null` é "sem edição": o campo mostra o que está no cache.
  const [rascunho, setRascunho] = useState(null);
  const [mostrarErro, setMostrarErro] = useState(false);
  const [aviso, setAviso] = useState('');
  const gravar = useSalvarEspera();
  const valor = rascunho ?? String(config.segundos);
  const mudou = valor !== String(config.segundos);
  const erroDoCliente = validarEspera(valor, config);
  const erroDoServidor = gravar.error?.fields?.segundos?.[0] ?? null;
  const erro = (mostrarErro && erroDoCliente) || erroDoServidor || null;

  function alterar(novo) {
    setRascunho(novo);
    setAviso('');

    if (gravar.error) {
      gravar.reset();
    }
  }

  function salvar() {
    if (erroDoCliente) {
      setMostrarErro(true);
      campoRef.current?.focus();

      return;
    }

    gravar.mutate(Number(valor), {
      onSuccess: () => {
        setRascunho(null);
        setMostrarErro(false);
        setAviso(T.salvo);
      },
    });
  }

  useRascunhoDaSecao({
    sujo: mudou,
    salvando: gravar.isPending,
    salvar,
    descartar: () => {
      setRascunho(null);
      setMostrarErro(false);
      gravar.reset();
    },
  });

  function handleSubmit(event) {
    event.preventDefault();
    salvar();
  }

  return (
    <>
      <Card className="overflow-hidden p-0" layout="plain">
        <Form className="grid" noValidate onSubmit={handleSubmit}>
          <div className="grid gap-4 p-5">
            {gravar.error && !erroDoServidor && <ApiErrorAlert error={gravar.error} />}

            <div className="grid gap-1.5">
              <Label htmlFor={idCampo}>{T.campo}</Label>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  aria-describedby={[idAjuda, erro && idErro].filter(Boolean).join(' ')}
                  aria-invalid={erro ? true : undefined}
                  className="w-40 tabular-nums"
                  id={idCampo}
                  inputMode="numeric"
                  max={config.maximo}
                  min={config.minimo}
                  onChange={(event) => alterar(event.target.value)}
                  ref={campoRef}
                  type="number"
                  value={valor}
                />
                {valor !== String(config.padrao) && (
                  <Button
                    disabled={gravar.isPending}
                    onClick={() => alterar(String(config.padrao))}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    {T.usarPadrao}
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground" id={idAjuda}>
                {T.ajuda(config.minimo, config.maximo, config.padrao)}
              </p>
              <FieldError id={idErro} message={erro} />
            </div>
          </div>
        </Form>
      </Card>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}

export function EsperaParaAgrupar() {
  const { data, isPending, error } = useEspera();
  const idTitulo = useId();

  return (
    <section
      aria-labelledby={idTitulo}
      className="grid gap-3"
      data-tour="atendimento-config-espera"
    >
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold tracking-tight" id={idTitulo}>
          {T.titulo}
        </h3>
        <p className="text-sm text-muted-foreground">{T.descricao}</p>
      </div>

      {isPending && !error && (
        <div aria-busy="true" role="status">
          <span className="sr-only">{T.carregando}</span>
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      )}
      {error && <ApiErrorAlert error={error} />}
      {/* `maximo` ausente é resposta fora do contrato: não monta o formulário. */}
      {data?.maximo && <FormEspera config={data} />}
    </section>
  );
}
