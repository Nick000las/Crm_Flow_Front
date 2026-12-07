/**
 * @file Seção "Instruções" das Configurações do Atendimento (CFG-04): editor do texto do dono, com
 * contador, exemplos clicáveis que inserem trechos e aviso de alterações não salvas. Só DONO com a
 * flag `atendimento.ia`.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Plus } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { AsyncContent } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT } from '../../constants';
import { useInstrucoes, useSalvarInstrucoes } from '../../hooks/use-instrucoes';
import {
  contarCaracteres,
  EXEMPLOS_DE_INSTRUCOES,
  inserirExemplo,
  validarTextoDasInstrucoes,
} from '../../lib/instrucoes';
import { TEXTOS_INSTRUCOES as T } from '../../lib/instrucoes-textos';

/** Primeira mensagem do campo `instrucoes` que o back devolveu, se houver. */
function erroDoCampo(error) {
  const valor = error?.fields?.instrucoes;

  return Array.isArray(valor) ? (valor[0] ?? null) : (valor ?? null);
}

function InstrucoesSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-48 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
  );
}

/**
 * Montado com o texto já carregado: o rascunho nasce dele. Mantém o último texto confirmado pelo
 * back em `salvo` para saber se há alterações.
 *
 * @param {{
 *   inicial: { instrucoes: string, limite: number },
 *   onSujoChange?: (sujo: boolean) => void,
 * }} props
 */
function FormularioInstrucoes({ inicial, onSujoChange }) {
  const { limite } = inicial;
  const idPrefixo = useId();
  const idCampo = `${idPrefixo}-instrucoes`;
  const idAjuda = `${idPrefixo}-ajuda`;
  const idContador = `${idPrefixo}-contador`;
  const idErro = `${idPrefixo}-erro`;
  const campoRef = useRef(null);
  const [salvo, setSalvo] = useState(inicial.instrucoes);
  const [texto, setTexto] = useState(inicial.instrucoes);
  const [mostrarErro, setMostrarErro] = useState(false);
  const [aviso, setAviso] = useState('');
  const mutacao = useSalvarInstrucoes();
  const sujo = texto !== salvo;
  const erroDoTexto = validarTextoDasInstrucoes(texto, limite);
  const erroDoServidor = erroDoCampo(mutacao.error);
  const erroVisivel = (mostrarErro && erroDoTexto) || erroDoServidor;
  const usados = contarCaracteres(texto);
  const estourou = usados > limite;

  useEffect(() => {
    onSujoChange?.(sujo);
  }, [sujo, onSujoChange]);

  useEffect(() => () => onSujoChange?.(false), [onSujoChange]);

  useEffect(() => {
    if (!sujo) {
      return undefined;
    }

    function aoSairDaPagina(event) {
      event.preventDefault();
      event.returnValue = '';
    }

    window.addEventListener('beforeunload', aoSairDaPagina);

    return () => window.removeEventListener('beforeunload', aoSairDaPagina);
  }, [sujo]);

  function alterar(valor) {
    setTexto(valor);
    setAviso('');

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  function inserir(exemplo) {
    const resultado = inserirExemplo(texto, exemplo.texto, limite);

    if (!resultado.cabe) {
      setAviso(`Este exemplo não cabe no limite de ${limite} caracteres. Encurte o texto antes.`);

      return;
    }

    alterar(resultado.texto);
    campoRef.current?.focus();
  }

  function descartar() {
    setTexto(salvo);
    setMostrarErro(false);
    setAviso('');
    mutacao.reset();
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (erroDoTexto) {
      setMostrarErro(true);
      campoRef.current?.focus();

      return;
    }

    mutacao.mutate(texto, {
      onSuccess: (dados) => {
        setSalvo(dados.instrucoes);
        setMostrarErro(false);
        setAviso(T.salvo);
      },
    });
  }

  const descricoes = [idAjuda, idContador, erroVisivel ? idErro : null].filter(Boolean).join(' ');

  return (
    <>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      <div className="grid gap-8">
        <section aria-labelledby={`${idPrefixo}-titulo`} className="grid gap-2">
          <div className="grid gap-1">
            <h3 className="text-sm font-semibold tracking-tight" id={`${idPrefixo}-titulo`}>
              {T.titulo}
            </h3>
            <p className="text-sm text-muted-foreground">{T.descricao}</p>
          </div>

          <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
            {!erroDoServidor && mutacao.error && <ApiErrorAlert error={mutacao.error} />}

            <div className="grid gap-1.5">
              <Label htmlFor={idCampo}>{T.rotuloCampo}</Label>
              <Textarea
                aria-describedby={descricoes}
                aria-invalid={erroVisivel || estourou ? true : undefined}
                className="min-h-48"
                id={idCampo}
                onChange={(evento) => alterar(evento.target.value)}
                ref={campoRef}
                value={texto}
              />
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="text-xs text-muted-foreground" id={idAjuda}>
                  {T.ajudaCampo}
                </p>
                <p
                  className={cn(
                    'text-xs tabular-nums',
                    estourou ? 'font-medium text-destructive' : 'text-muted-foreground',
                  )}
                  id={idContador}
                >
                  {T.contador(usados, limite)}
                </p>
              </div>
              <FieldError
                id={idErro}
                message={erroVisivel ? (erroDoServidor ?? erroDoTexto) : null}
              />
            </div>

            <section aria-labelledby={`${idPrefixo}-exemplos`} className="grid gap-2">
              <div className="grid gap-0.5">
                <h4 className="text-sm font-medium" id={`${idPrefixo}-exemplos`}>
                  {T.exemplosTitulo}
                </h4>
                <p className="text-xs text-muted-foreground">{T.exemplosAjuda}</p>
              </div>
              <ul className="flex flex-wrap gap-2">
                {EXEMPLOS_DE_INSTRUCOES.map((exemplo) => (
                  <li key={exemplo.id}>
                    <Button
                      aria-label={T.inserirExemplo(exemplo.titulo)}
                      disabled={mutacao.isPending}
                      onClick={() => inserir(exemplo)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      <Plus aria-hidden="true" data-icon="inline-start" />
                      {exemplo.titulo}
                    </Button>
                  </li>
                ))}
              </ul>
            </section>

            <div
              className={cn(
                'flex flex-wrap items-center justify-between gap-3 transition-colors',
                sujo
                  ? 'sticky bottom-3 z-10 rounded-xl border border-warning/40 bg-card/95 px-4 py-3 shadow-md backdrop-blur supports-[backdrop-filter]:bg-card/85'
                  : 'border-t border-border pt-4',
              )}
            >
              <p
                className="flex items-center gap-2 text-xs font-medium text-muted-foreground"
                role="status"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-2 rounded-full',
                    sujo ? 'bg-warning' : 'bg-muted-foreground/40',
                  )}
                />
                {sujo ? T.alteracoesNaoSalvas : T.semAlteracoes}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  disabled={!sujo || mutacao.isPending}
                  onClick={descartar}
                  type="button"
                  variant="outline"
                >
                  {T.descartar}
                </Button>
                <Button
                  aria-busy={mutacao.isPending}
                  disabled={!sujo || mutacao.isPending || estourou}
                  loading={mutacao.isPending}
                  loadingText={T.salvando}
                  type="submit"
                >
                  {T.salvar}
                </Button>
              </div>
            </div>
          </Form>
        </section>
      </div>
    </>
  );
}

/**
 * @param {{ onSujoChange?: (sujo: boolean) => void }} props  avisa a página quando há texto não salvo.
 */
export function SecaoInstrucoes({ onSujoChange }) {
  const { user } = useAuth();
  const { data, isPending, error } = useInstrucoes();

  if (!PAPEIS_GESTAO_BOT.includes(user?.role)) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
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
    conteudo = <FormularioInstrucoes inicial={data} onSujoChange={onSujoChange} />;
  }

  return (
    <AsyncContent loading={isPending && !error} skeleton={<InstrucoesSkeleton />}>
      {conteudo}
    </AsyncContent>
  );
}
