/**
 * @file Bloco "Prazo de aprovação" da seção Bot (S1-D02, SOM-07): o prazo e o que fazer com a
 * resposta do bot que ninguém aprovou (segurar, avisar o cliente ou enviar).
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
import { Radio } from '@/components/ui/radio';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { ApiError } from '@/services/api-error';

import { usePrazoDeAprovacao, useSalvarPrazoDeAprovacao } from '../../hooks/use-prazo';
import { corpoDoPrazo, OPCOES_DO_PRAZO, validarPrazo, valoresDoPrazo } from '../../lib/prazo';

const T = Object.freeze({
  carregando: 'Carregando o prazo de aprovação…',
  titulo: 'Prazo de aprovação',
  descricao: 'No modo sombra, cada resposta do bot espera a aprovação de alguém da equipe.',
  prazo: 'Prazo em minutos',
  prazoAjuda: (minimo, maximo) => `De ${minimo} a ${maximo}. Em branco, a resposta não vence.`,
  acao: 'Se ninguém aprovar no prazo',
  regra:
    'Vale para as respostas redigidas depois de salvar. Nada sai ao cliente com a janela de 24 horas fechada, com a conversa aguardando um atendente ou sem permissão de contato no CRM.',
  salvar: 'Salvar prazo',
  salvando: 'Salvando…',
  salvo: 'Prazo de aprovação salvo.',
});

/**
 * Montado com a configuração já carregada: o rascunho do formulário nasce dela.
 *
 * @param {{
 *   config: import('../../api/prazo.api').PrazoDeAprovacao,
 *   onSujoChange?: (sujo: boolean) => void,
 * }} props
 */
function FormPrazo({ config, onSujoChange }) {
  const prefixo = useId();
  const id = (campo) => `${prefixo}-${campo}`;
  const [valores, setValores] = useState(() => valoresDoPrazo(config));
  const [mostrarErro, setMostrarErro] = useState(false);
  const [aviso, setAviso] = useState('');
  const gravar = useSalvarPrazoDeAprovacao();
  const erroDoCliente = validarPrazo(valores, config.limites);
  const erroDoServidor =
    gravar.error instanceof ApiError ? gravar.error.fields?.prazoMinutos?.[0] : null;
  const erro = (mostrarErro && erroDoCliente) || erroDoServidor || null;
  const salvos = valoresDoPrazo(config);
  const mudou = valores.prazo !== salvos.prazo || valores.acao !== salvos.acao;

  useEffect(() => {
    onSujoChange?.(mudou);
  }, [mudou, onSujoChange]);

  useEffect(() => () => onSujoChange?.(false), [onSujoChange]);

  function alterar(campo, valor) {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));

    if (gravar.error) {
      gravar.reset();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (erroDoCliente) {
      setMostrarErro(true);

      return;
    }

    gravar.mutate(corpoDoPrazo(valores), {
      onSuccess: (dados) => {
        setValores(valoresDoPrazo(dados));
        setMostrarErro(false);
        setAviso(T.salvo);
      },
    });
  }

  return (
    <>
      <Card className="overflow-hidden p-0" layout="plain">
        <Form className="grid" noValidate onSubmit={handleSubmit}>
          <div className="grid gap-5 p-5">
            {gravar.error && !erroDoServidor && <ApiErrorAlert error={gravar.error} />}

            <div className="grid gap-1.5">
              <Label htmlFor={id('prazo')}>{T.prazo}</Label>
              <Input
                aria-describedby={[id('prazo-ajuda'), erro && id('prazo-erro')]
                  .filter(Boolean)
                  .join(' ')}
                aria-invalid={erro ? true : undefined}
                className="w-40 tabular-nums"
                id={id('prazo')}
                inputMode="numeric"
                max={config.limites.minutosMaximo}
                min={config.limites.minutosMinimo}
                onChange={(event) => alterar('prazo', event.target.value)}
                type="number"
                value={valores.prazo}
              />
              <p className="text-xs text-muted-foreground" id={id('prazo-ajuda')}>
                {T.prazoAjuda(config.limites.minutosMinimo, config.limites.minutosMaximo)}
              </p>
              <FieldError id={id('prazo-erro')} message={erro} />
            </div>

            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm leading-none font-medium">{T.acao}</legend>
              {OPCOES_DO_PRAZO.map((opcao) => {
                const idOpcao = id(opcao.valor);
                const marcada = valores.acao === opcao.valor;

                return (
                  <label
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-3 transition-colors',
                      marcada
                        ? 'border-primary/40 bg-primary/5'
                        : 'border-border hover:bg-surface/60',
                    )}
                    htmlFor={idOpcao}
                    key={opcao.valor}
                  >
                    <Radio
                      aria-describedby={`${idOpcao}-descricao`}
                      checked={marcada}
                      className="mt-0.5"
                      id={idOpcao}
                      name={id('acao')}
                      onChange={() => alterar('acao', opcao.valor)}
                      value={opcao.valor}
                    />
                    <span className="grid gap-0.5">
                      <span className="text-sm leading-none font-medium">{opcao.rotulo}</span>
                      <span className="text-xs text-muted-foreground" id={`${idOpcao}-descricao`}>
                        {opcao.descricao}
                      </span>
                    </span>
                  </label>
                );
              })}
            </fieldset>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface/60 px-5 py-3">
            <p className="max-w-prose text-xs text-muted-foreground">{T.regra}</p>
            <Button
              disabled={!mudou}
              loading={gravar.isPending}
              loadingText={T.salvando}
              size="sm"
              type="submit"
            >
              {T.salvar}
            </Button>
          </div>
        </Form>
      </Card>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}

/**
 * @param {{ onSujoChange?: (sujo: boolean) => void }} props  avisa quando há prazo não salvo.
 */
export function PrazoDeAprovacao({ onSujoChange }) {
  const { data, isPending, error } = usePrazoDeAprovacao();
  const idTitulo = useId();

  return (
    <section aria-labelledby={idTitulo} className="grid gap-3">
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold tracking-tight" id={idTitulo}>
          {T.titulo}
        </h3>
        <p className="text-sm text-muted-foreground">{T.descricao}</p>
      </div>

      {isPending && !error && (
        <div aria-busy="true" role="status">
          <span className="sr-only">{T.carregando}</span>
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      )}
      {error && <ApiErrorAlert error={error} />}
      {data?.limites && <FormPrazo config={data} onSujoChange={onSujoChange} />}
    </section>
  );
}
