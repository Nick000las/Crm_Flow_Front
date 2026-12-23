/**
 * @file Aba "Sobre a empresa" das Configurações do Atendimento (CFG-04): o texto do dono, com contador
 * e exemplos clicáveis, o que o bot não pode prometer e as cidades atendidas. Só DONO com a flag `atendimento.ia`.
 */
import { useId, useRef, useState } from 'react';
import { Plus } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { AsyncContent } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT } from '../../constants';
import { useInstrucoes, useSalvarInstrucoes } from '../../hooks/use-instrucoes';
import { useRascunhoDaSecao } from '../../hooks/use-rascunho-da-secao';
import {
  contarCaracteres,
  EXEMPLOS_DE_INSTRUCOES,
  inserirExemplo,
  validarTextoDasInstrucoes,
} from '../../lib/instrucoes';
import { TEXTOS_INSTRUCOES as T } from '../../lib/instrucoes-textos';
import { CidadesAtendidas } from './cidades-atendidas';
import { PromessasProibidas } from './promessas-proibidas';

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
 * @param {{ inicial: { instrucoes: string, limite: number } }} props
 */
function FormularioInstrucoes({ inicial }) {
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

  function salvar() {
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

  useRascunhoDaSecao({
    sujo,
    salvando: mutacao.isPending,
    podeSalvar: !estourou,
    salvar,
    descartar,
  });

  function handleSubmit(event) {
    event.preventDefault();
    salvar();
  }

  const descricoes = [idAjuda, idContador, erroVisivel ? idErro : null].filter(Boolean).join(' ');

  return (
    <>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      <section aria-labelledby={`${idPrefixo}-titulo`} className="grid gap-3">
        <div className="grid gap-1">
          <h3 className="text-sm font-semibold tracking-tight" id={`${idPrefixo}-titulo`}>
            {T.titulo}
          </h3>
          <p className="text-sm text-muted-foreground">{T.descricao}</p>
        </div>

        <Card className="overflow-hidden p-0" layout="plain">
          <Form className="grid" noValidate onSubmit={handleSubmit}>
            <div className="grid gap-5 p-5">
              {!erroDoServidor && mutacao.error && <ApiErrorAlert error={mutacao.error} />}

              <div className="grid gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={idCampo}>{T.rotuloCampo}</Label>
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
                <Textarea
                  aria-describedby={descricoes}
                  aria-invalid={erroVisivel || estourou ? true : undefined}
                  className="field-sizing-fixed h-56 resize-none"
                  id={idCampo}
                  onChange={(evento) => alterar(evento.target.value)}
                  ref={campoRef}
                  value={texto}
                />
                <p className="text-xs text-muted-foreground" id={idAjuda}>
                  {T.ajudaCampo}
                </p>
                <FieldError
                  id={idErro}
                  message={erroVisivel ? (erroDoServidor ?? erroDoTexto) : null}
                />
              </div>

              <section
                aria-labelledby={`${idPrefixo}-exemplos`}
                className="surface-subtle grid gap-2.5 p-3.5"
              >
                <div className="grid gap-0.5">
                  <h4 className="eyebrow" id={`${idPrefixo}-exemplos`}>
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
                        size="xs"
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
            </div>
          </Form>
        </Card>
      </section>
    </>
  );
}

export function SecaoInstrucoes() {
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
  } else if (data?.limite) {
    // Resposta fora do contrato não derruba os outros blocos da tela.
    conteudo = <FormularioInstrucoes inicial={data} />;
  }

  return (
    <div className="grid gap-8">
      <AsyncContent loading={isPending && !error} skeleton={<InstrucoesSkeleton />}>
        {conteudo}
      </AsyncContent>
      <PromessasProibidas />
      <CidadesAtendidas />
    </div>
  );
}
