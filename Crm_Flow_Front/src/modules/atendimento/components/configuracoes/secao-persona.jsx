/**
 * @file Seção Persona das Configurações do Atendimento (S1-G04, RESP-01/02): nome e tom do
 * assistente, com a prévia de uma mensagem. Gestão (DONO e MASTER) com a flag `atendimento.ia`.
 */
import { useId, useState } from 'react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { AsyncContent } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Radio } from '@/components/ui/radio';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { semChave } from '@/lib/objetos';
import { cn } from '@/lib/utils';
import { ApiError, isAccessError } from '@/services/api-error';

import { PAPEIS_PERSONA } from '../../constants';
import { useDefinirPersona, usePersona } from '../../hooks/use-persona';
import {
  LIMITE_PADRAO_DO_NOME,
  OPCOES_DE_TOM,
  previaDaPersona,
  validarPersona,
} from '../../lib/persona';

const T = Object.freeze({
  carregando: 'Carregando o tom e o nome do assistente…',
  titulo: 'Nome e tom',
  nome: 'Nome do assistente',
  nomeAjuda: 'É o nome que aparece nas mensagens do bot para o cliente.',
  tom: 'Tom',
  tomAjuda: 'Define a forma de falar do bot. O exemplo mostra como cada tom soa.',
  previa: 'Prévia',
  previaAjuda: 'Como fica uma mensagem do bot com o nome e o tom escolhidos.',
  salvar: 'Salvar',
  salvando: 'Salvando…',
  salvo: 'Nome e tom salvos.',
  semMudanca: 'Nada para salvar.',
  soGestao: 'Só o proprietário e a gestão da conta alteram o nome e o tom do assistente.',
});

function PersonaSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-10 w-full rounded-lg" />
      <Skeleton className="h-28 w-full rounded-xl" />
    </div>
  );
}

/** Mensagem da prévia: o bot com o nome digitado e a frase do tom escolhido. */
function PreviaDaMensagem({ valores }) {
  const previa = previaDaPersona(valores);

  return (
    <div className="grid gap-1 rounded-xl border border-border bg-card px-3 py-2">
      <p className="text-2xs font-medium text-muted-foreground" data-previa-autor="">
        {previa.autor}
      </p>
      <p className="text-sm leading-relaxed" data-previa-texto="">
        {previa.texto}
      </p>
    </div>
  );
}

/**
 * Formulário montado uma vez, com os dados já carregados. Os refetches não o remontam, então
 * o que a pessoa digitou não se perde.
 *
 * @param {{ persona: import('../../api/persona.api').PersonaDoAssistente }} props
 */
function FormPersona({ persona }) {
  const prefixo = useId();
  const [valores, setValores] = useState({
    nomeAssistente: persona.nomeAssistente,
    tom: persona.tom,
  });
  const [errosCliente, setErrosCliente] = useState({});
  const [aviso, setAviso] = useState('');
  const gravar = useDefinirPersona();
  const limite = persona.limiteDoNome ?? LIMITE_PADRAO_DO_NOME;
  const erroDoServidor = gravar.error instanceof ApiError ? gravar.error.fields : {};
  const mensagemDoCampo = (campo) => errosCliente[campo] ?? erroDoServidor[campo]?.[0];
  const geral = gravar.error && Object.keys(erroDoServidor).length === 0 ? gravar.error : null;
  const mudou =
    valores.nomeAssistente.trim() !== persona.nomeAssistente || valores.tom !== persona.tom;
  const id = (campo) => `${prefixo}-${campo}`;

  function alterar(campo, valor) {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setErrosCliente((atuais) => semChave(atuais, campo));

    if (gravar.error) {
      gravar.reset();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    const erros = validarPersona(valores, limite);

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);

      return;
    }

    gravar.mutate(
      { nomeAssistente: valores.nomeAssistente.trim(), tom: valores.tom },
      { onSuccess: () => setAviso(T.salvo) },
    );
  }

  const nomeDescrito = [
    id('nome-ajuda'),
    mensagemDoCampo('nomeAssistente') ? id('nome-erro') : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <Form className="grid gap-6" noValidate onSubmit={handleSubmit}>
        {geral && <ApiErrorAlert error={geral} />}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="grid content-start gap-5">
            <div className="grid gap-1.5">
              <Label htmlFor={id('nome')}>{T.nome}</Label>
              <Input
                aria-describedby={nomeDescrito || undefined}
                aria-invalid={mensagemDoCampo('nomeAssistente') ? true : undefined}
                autoComplete="off"
                id={id('nome')}
                maxLength={limite}
                onChange={(event) => alterar('nomeAssistente', event.target.value)}
                value={valores.nomeAssistente}
              />
              <p className="text-xs text-muted-foreground" id={id('nome-ajuda')}>
                {T.nomeAjuda} Até {limite} caracteres.
              </p>
              <FieldError id={id('nome-erro')} message={mensagemDoCampo('nomeAssistente')} />
            </div>

            <fieldset
              aria-describedby={id('tom-ajuda')}
              className="grid gap-2"
              aria-invalid={mensagemDoCampo('tom') ? true : undefined}
            >
              <legend className="mb-1 text-sm leading-none font-medium">{T.tom}</legend>
              <p className="text-xs text-muted-foreground" id={id('tom-ajuda')}>
                {T.tomAjuda}
              </p>
              {OPCOES_DE_TOM.map((opcao) => {
                const idOpcao = id(`tom-${opcao.valor}`);
                const marcada = valores.tom === opcao.valor;

                return (
                  <label
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors',
                      marcada
                        ? 'border-primary/40 bg-primary/5'
                        : 'border-border hover:bg-surface-elevated',
                    )}
                    htmlFor={idOpcao}
                    key={opcao.valor}
                  >
                    <Radio
                      checked={marcada}
                      className="mt-0.5"
                      id={idOpcao}
                      name={id('tom')}
                      onChange={() => alterar('tom', opcao.valor)}
                      value={opcao.valor}
                    />
                    <span className="grid gap-0.5">
                      <span className="text-sm font-medium">{opcao.rotulo}</span>
                      <span className="text-xs text-muted-foreground">{opcao.descricao}</span>
                      <span className="text-xs text-muted-foreground italic">
                        Exemplo: “{opcao.exemplo}”
                      </span>
                    </span>
                  </label>
                );
              })}
              <FieldError id={id('tom-erro')} message={mensagemDoCampo('tom')} />
            </fieldset>
          </div>

          <section aria-labelledby={id('previa-titulo')} className="grid content-start gap-2">
            <div className="grid gap-1">
              <h3 className="text-sm font-semibold tracking-tight" id={id('previa-titulo')}>
                {T.previa}
              </h3>
              <p className="text-xs text-muted-foreground">{T.previaAjuda}</p>
            </div>
            <Card className="grid gap-3 p-4" layout="plain">
              <PreviaDaMensagem valores={valores} />
            </Card>
          </section>
        </div>

        <div className="flex items-center justify-end gap-3">
          {!mudou && !gravar.isPending && (
            <p className="text-xs text-muted-foreground">{T.semMudanca}</p>
          )}
          <Button
            disabled={!mudou}
            loading={gravar.isPending}
            loadingText={T.salvando}
            type="submit"
          >
            {T.salvar}
          </Button>
        </div>
      </Form>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}

export function SecaoPersona() {
  const { user } = useAuth();
  const { data, isPending, error } = usePersona();

  if (!PAPEIS_PERSONA.includes(user?.role)) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soGestao}
      </p>
    );
  }

  let conteudo = null;

  if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} />
    );
  } else if (data) {
    conteudo = <FormPersona persona={data} />;
  }

  return (
    <AsyncContent loading={isPending && !error} skeleton={<PersonaSkeleton />}>
      {conteudo}
    </AsyncContent>
  );
}
