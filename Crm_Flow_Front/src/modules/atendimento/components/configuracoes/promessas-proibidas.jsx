/**
 * @file Bloco "Promessas proibidas" da seção Instruções: a lista própria do dono (editável) e, só
 * para leitura, as regras padrão e os termos escritos nas instruções.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { StatusToast } from '@/components/status-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

import { usePromessas, useSalvarPromessas } from '../../hooks/use-promessas';
import { erroDasPromessas, mesmasPromessas, validarPromessa } from '../../lib/promessas';
import { TEXTOS_PROMESSAS as T } from '../../lib/promessas-textos';

/**
 * @param {{
 *   config: import('../../api/promessas.api').PromessasProibidas,
 *   onSujoChange?: (sujo: boolean) => void,
 * }} props
 */
function EditorDasPromessas({ config, onSujoChange }) {
  const { limites } = config;
  const prefixo = useId();
  const idCampo = `${prefixo}-nova`;
  const idAjuda = `${prefixo}-ajuda`;
  const idErro = `${prefixo}-erro`;
  const campoRef = useRef(null);
  // `null` é "sem edição": a lista mostrada é a do cache.
  const [rascunho, setRascunho] = useState(null);
  const [nova, setNova] = useState('');
  const [erroDoCampo, setErroDoCampo] = useState(null);
  const [aviso, setAviso] = useState('');
  const gravar = useSalvarPromessas();
  const lista = rascunho ?? config.promessas;
  const sujo = !mesmasPromessas(lista, config.promessas) || nova.trim() !== '';
  const erroDoServidor = erroDasPromessas(gravar.error);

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

  function limparAvisos() {
    setErroDoCampo(null);
    setAviso('');

    if (gravar.error) {
      gravar.reset();
    }
  }

  /** A lista com o texto do campo no fim, ou `null` se ele não passar na validação. */
  function comANova() {
    const erro = validarPromessa(nova, lista, limites);

    if (erro) {
      setErroDoCampo(erro);
      campoRef.current?.focus();

      return null;
    }

    return [...lista, nova.trim()];
  }

  function adicionar(event) {
    event.preventDefault();
    limparAvisos();

    const proxima = comANova();

    if (proxima) {
      setRascunho(proxima);
      setNova('');
      campoRef.current?.focus();
    }
  }

  function remover(termo) {
    limparAvisos();
    setRascunho(lista.filter((item) => item !== termo));
    campoRef.current?.focus();
  }

  function descartar() {
    limparAvisos();
    setRascunho(null);
    setNova('');
  }

  /** Texto digitado e ainda não adicionado entra na gravação, para não se perder. */
  function salvar() {
    limparAvisos();

    const proxima = nova.trim() === '' ? lista : comANova();

    if (!proxima) {
      return;
    }

    setRascunho(proxima);
    setNova('');

    gravar.mutate(proxima, {
      onSuccess: () => {
        setRascunho(null);
        setAviso(T.salvo);
      },
    });
  }

  return (
    <>
      <Card className="overflow-hidden p-0" layout="plain">
        <div className="grid gap-5 p-5">
          {gravar.error && !erroDoServidor && <ApiErrorAlert error={gravar.error} />}

          <Form className="grid gap-1.5" noValidate onSubmit={adicionar}>
            <Label htmlFor={idCampo}>{T.campo}</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                aria-describedby={[idAjuda, erroDoCampo && idErro].filter(Boolean).join(' ')}
                aria-invalid={erroDoCampo ? true : undefined}
                className="min-w-0 flex-1"
                disabled={gravar.isPending}
                id={idCampo}
                onChange={(event) => {
                  limparAvisos();
                  setNova(event.target.value);
                }}
                ref={campoRef}
                value={nova}
              />
              <Button disabled={gravar.isPending} type="submit" variant="outline">
                <Plus aria-hidden="true" data-icon="inline-start" />
                {T.adicionar}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground" id={idAjuda}>
              {T.ajuda(limites.caracteresMin, limites.caracteresMax)}
            </p>
            <FieldError id={idErro} message={erroDoCampo} />
          </Form>

          <div className="grid gap-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="eyebrow" id={`${prefixo}-lista`}>
                {T.lista}
              </h4>
              <p className="text-xs text-muted-foreground tabular-nums">
                {T.contador(lista.length, limites.itens)}
              </p>
            </div>
            {lista.length === 0 ? (
              <p className="text-sm text-muted-foreground">{T.vazio}</p>
            ) : (
              <ul
                aria-labelledby={`${prefixo}-lista`}
                className="divide-y divide-border rounded-lg border border-border"
              >
                {lista.map((termo) => (
                  <li
                    className="flex items-center justify-between gap-3 py-1 pr-1 pl-3"
                    key={termo}
                  >
                    <span className="min-w-0 text-sm break-words">{termo}</span>
                    <Button
                      aria-label={T.remover(termo)}
                      disabled={gravar.isPending}
                      onClick={() => remover(termo)}
                      size="icon-sm"
                      type="button"
                      variant="ghost"
                    >
                      <X aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <FieldError id={`${prefixo}-erro-lista`} message={erroDoServidor} />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-surface/60 px-5 py-3">
          {sujo && (
            <p className="mr-auto text-xs font-medium text-muted-foreground" role="status">
              {T.naoSalva}
            </p>
          )}
          <Button
            disabled={!sujo || gravar.isPending}
            onClick={descartar}
            size="sm"
            type="button"
            variant="outline"
          >
            {T.descartar}
          </Button>
          <Button
            disabled={!sujo}
            loading={gravar.isPending}
            loadingText={T.salvando}
            onClick={salvar}
            size="sm"
            type="button"
          >
            {T.salvar}
          </Button>
        </div>
      </Card>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}

/** Regras padrão e termos das instruções: valem junto com a lista, sem edição aqui. */
function SomenteLeitura({ padrao, dasInstrucoes }) {
  const prefixo = useId();

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section
        aria-labelledby={`${prefixo}-padrao`}
        className="surface-subtle grid content-start gap-2.5 p-4"
      >
        <div className="grid gap-0.5">
          <h4 className="eyebrow" id={`${prefixo}-padrao`}>
            {T.padraoTitulo}
          </h4>
          <p className="text-xs text-muted-foreground">{T.padraoAjuda}</p>
        </div>
        <ul className="grid list-disc gap-1 pl-5 text-sm text-muted-foreground">
          {padrao.map((regra) => (
            <li key={regra.codigo}>{regra.descricao}</li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby={`${prefixo}-instrucoes`}
        className="surface-subtle grid content-start gap-2.5 p-4"
      >
        <div className="grid gap-0.5">
          <h4 className="eyebrow" id={`${prefixo}-instrucoes`}>
            {T.instrucoesTitulo}
          </h4>
          <p className="text-xs text-muted-foreground">{T.instrucoesAjuda}</p>
        </div>
        {dasInstrucoes.length === 0 ? (
          <p className="text-sm text-muted-foreground">{T.instrucoesVazio}</p>
        ) : (
          <ul className="flex flex-wrap gap-1.5">
            {dasInstrucoes.map((termo) => (
              <li key={termo}>
                <Badge variant="outline">{termo}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/**
 * @param {{ onSujoChange?: (sujo: boolean) => void }} props  avisa quando há lista não salva.
 */
export function PromessasProibidas({ onSujoChange }) {
  const { data, isPending, error } = usePromessas();
  const idTitulo = useId();

  return (
    <section
      aria-labelledby={idTitulo}
      className="grid gap-3"
      data-tour="atendimento-config-promessas"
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
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      )}
      {error && <ApiErrorAlert error={error} />}
      {/* `limites` ausente é resposta fora do contrato: não monta o editor. */}
      {data?.limites && (
        <>
          <EditorDasPromessas config={data} onSujoChange={onSujoChange} />
          <SomenteLeitura dasInstrucoes={data.dasInstrucoes} padrao={data.padrao} />
        </>
      )}
    </section>
  );
}
