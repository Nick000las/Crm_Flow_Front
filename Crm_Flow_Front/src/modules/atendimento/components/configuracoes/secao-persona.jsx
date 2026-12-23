/**
 * @file Aba "Jeito de conversar" das Configurações do Atendimento: nome e tom do bot com a prévia de uma
 * mensagem (S1-G04, gestão) e, só para o DONO, como ele se comporta na conversa, as mensagens
 * automáticas, a espera para juntar mensagens e a leitura de fotos e PDFs.
 */
import { useId, useState } from 'react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { AsyncContent } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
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

import { PAPEIS_GESTAO_BOT, PAPEIS_PERSONA } from '../../constants';
import { useDefinirPersona, usePersona } from '../../hooks/use-persona';
import { useRascunhoDaSecao } from '../../hooks/use-rascunho-da-secao';
import { TEXTOS_MENSAGENS_AUTOMATICAS } from '../../lib/mensagens-automaticas-textos';
import {
  LIMITE_PADRAO_DO_NOME,
  OPCOES_DE_TOM,
  previaDaPersona,
  validarPersona,
} from '../../lib/persona';
import { ComportamentoDoBot } from './comportamento-do-bot';
import { EntenderDocumentos } from './entender-documentos';
import { EntenderImagens } from './entender-imagens';
import { EsperaParaAgrupar } from './espera-para-agrupar';
import { MensagensAutomaticas } from './mensagens-automaticas';

const T = Object.freeze({
  carregando: 'Carregando o nome e o tom do bot…',
  titulo: 'Nome e tom de voz',
  nome: 'Nome do bot',
  nomeAjuda: 'É o nome que aparece nas mensagens do bot para o cliente.',
  tom: 'Tom',
  previa: 'Prévia',
  salvo: 'Nome e tom salvos.',
  soGestao: 'Só o proprietário e a gestão da conta alteram o nome e o tom do bot.',
});

const CAMPOS_DA_CONVERSA = Object.freeze(['boasVindas', 'inatividade']);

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
    <div className="grid gap-1 rounded-xl border border-border bg-card p-3.5 shadow-xs">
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

  function salvar() {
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

  useRascunhoDaSecao({
    sujo: mudou,
    salvando: gravar.isPending,
    salvar,
    descartar: () => {
      setValores({ nomeAssistente: persona.nomeAssistente, tom: persona.tom });
      setErrosCliente({});
      gravar.reset();
    },
  });

  function handleSubmit(event) {
    event.preventDefault();
    salvar();
  }

  const nomeDescrito = [
    id('nome-ajuda'),
    mensagemDoCampo('nomeAssistente') ? id('nome-erro') : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <Card className="overflow-hidden p-0" layout="plain">
        <Form className="grid" noValidate onSubmit={handleSubmit}>
          <div className="grid lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="grid content-start gap-5 p-5">
              {geral && <ApiErrorAlert error={geral} />}

              <div className="grid gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={id('nome')}>{T.nome}</Label>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {valores.nomeAssistente.length}/{limite}
                  </span>
                </div>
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
                className="grid gap-2"
                aria-invalid={mensagemDoCampo('tom') ? true : undefined}
              >
                <legend className="mb-1 text-sm leading-none font-medium">{T.tom}</legend>
                {OPCOES_DE_TOM.map((opcao) => {
                  const idOpcao = id(`tom-${opcao.valor}`);
                  const marcada = valores.tom === opcao.valor;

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

            <aside
              aria-labelledby={id('previa-titulo')}
              className="grid content-start gap-3 border-t border-border bg-surface/60 p-5 lg:border-t-0 lg:border-l"
            >
              <h4 className="eyebrow" id={id('previa-titulo')}>
                {T.previa}
              </h4>
              <PreviaDaMensagem valores={valores} />
            </aside>
          </div>
        </Form>
      </Card>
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
  } else if (data?.tom) {
    // Resposta fora do contrato não derruba os outros blocos da tela.
    conteudo = <FormPersona persona={data} />;
  }

  return (
    <div className="grid gap-8">
      <section aria-labelledby="persona-titulo" className="grid gap-3">
        <h3 className="text-sm font-semibold tracking-tight" id="persona-titulo">
          {T.titulo}
        </h3>
        <AsyncContent loading={isPending && !error} skeleton={<PersonaSkeleton />}>
          {conteudo}
        </AsyncContent>
      </section>

      {PAPEIS_GESTAO_BOT.includes(user?.role) && (
        <>
          <ComportamentoDoBot />
          <MensagensAutomaticas
            campos={CAMPOS_DA_CONVERSA}
            comHoras
            descricao={TEXTOS_MENSAGENS_AUTOMATICAS.descricao}
            titulo={TEXTOS_MENSAGENS_AUTOMATICAS.titulo}
          />
          <EsperaParaAgrupar />
          <EntenderImagens />
          <EntenderDocumentos />
        </>
      )}
    </div>
  );
}
