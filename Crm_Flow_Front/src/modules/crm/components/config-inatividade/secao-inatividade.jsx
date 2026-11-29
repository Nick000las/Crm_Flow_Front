/**
 * @file Configurações › Inatividade (`crm.inatividade`): por status, quantos dias sem interação
 * até o lead esfriar. Ganho e perdido não esfriam. Todos leem; só DONO/MASTER alteram (o back
 * barra com 403).
 */
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { getFieldError, isAccessError } from '@/services/api';

import { INATIVIDADE, PAPEIS_GESTAO } from '../../constants';
import { useInatividade, useSalvarInatividade } from '../../hooks/use-inatividade';
import { usePipelines } from '../../hooks/use-pipelines';
import {
  alternarStatus,
  erroDoPipeline,
  errosLocais,
  inatividadeParaEnvio,
  pipelineDaConsulta,
  pipelinesDoSeletor,
  statusEsfria,
  valoresDaInatividade,
} from '../../lib/inatividade';
import { TEXTOS_INATIVIDADE } from '../../lib/inatividade-textos';
import { OpcaoBadge } from '../opcao-badge';
import { SelectSimples } from '../select-simples';

const PREFIXO_ERRO = 'status.';
const PARAM_PIPELINE = 'pipeline';

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState label="Carregando status…" />
      {Array.from({ length: 5 }, (_, indice) => (
        <Skeleton className="h-12" key={indice} />
      ))}
    </div>
  );
}

/** Uma linha por status: liga/desliga e os dias. Fechado fica travado. */
function LinhaStatus({ status, valor, erro, desabilitado, onChange }) {
  const esfria = statusEsfria(status);
  const idSwitch = `inatividade-${status.key}-ligado`;
  const idDias = `inatividade-${status.key}-dias`;
  const idErro = `inatividade-${status.key}-erro`;
  const idNota = `inatividade-${status.key}-nota`;

  return (
    <li className="grid gap-2 border-b border-border px-4 py-3 last:border-b-0">
      <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_9rem]">
        <span>
          <OpcaoBadge opcao={status} />
        </span>

        <label className="flex items-center gap-2 text-sm" htmlFor={idSwitch}>
          <Switch
            aria-describedby={esfria ? undefined : idNota}
            checked={esfria && valor.ligado}
            disabled={desabilitado || !esfria}
            id={idSwitch}
            onCheckedChange={(ligado) => onChange(alternarStatus(valor, ligado))}
          />
          {esfria && valor.ligado ? 'Esfria' : 'Não esfria'}
          <span className="sr-only"> {status.label}</span>
        </label>

        {esfria ? (
          <div className="flex items-center gap-2">
            <Input
              size="sm"
              aria-describedby={erro ? idErro : undefined}
              aria-invalid={Boolean(erro)}
              aria-label={`Dias sem interação até ${status.label} esfriar`}
              className="w-20 tabular-nums"
              disabled={desabilitado || !valor.ligado}
              id={idDias}
              inputMode="numeric"
              max={INATIVIDADE.DIAS_MAX}
              min={INATIVIDADE.DIAS_MIN}
              onChange={(event) => onChange({ ...valor, dias: event.target.value })}
              value={valor.dias}
            />
            <span className="text-sm text-muted-foreground">dias</span>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground" id={idNota}>
            Status final não esfria
          </span>
        )}
      </div>

      {erro && (
        <p className="text-xs text-destructive" id={idErro}>
          {erro}
        </p>
      )}
    </li>
  );
}

/**
 * O form dos dias. Montado com `key` pela lista: depois de salvar, a
 * resposta vira a base e o form recomeça limpo.
 */
function FormInatividade({ lista, pipelineId, podeEditar, onSalvo }) {
  const [valores, setValores] = useState(() => valoresDaInatividade(lista));
  const [tentou, setTentou] = useState(false);
  const salvar = useSalvarInatividade(pipelineId);
  const mudancas = inatividadeParaEnvio(valores, lista);
  const erros = tentou ? errosLocais(valores) : {};
  // Erro do back sem campo (rede, permissão) vai para o alerta; o de campo, para a linha.
  const temErroDeCampo =
    salvar.error &&
    Object.keys(salvar.error.fields ?? {}).some((campo) => campo.startsWith(PREFIXO_ERRO));

  function alterar(key, valor) {
    setValores((atuais) => ({ ...atuais, [key]: valor }));

    if (salvar.error) {
      salvar.reset();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    setTentou(true);

    const errosSubmit = errosLocais(valores);
    const primeiroInvalido = Object.keys(errosSubmit)[0];

    if (primeiroInvalido) {
      document.getElementById(`inatividade-${primeiroInvalido}-dias`)?.focus();

      return;
    }

    if (!mudancas) {
      return;
    }

    salvar.mutate(mudancas, { onSuccess: () => onSalvo(TEXTOS_INATIVIDADE.salvo) });
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
      <Card layout="plain" className="overflow-hidden">
        <ul aria-label="Dias sem interação por status">
          {lista.map((status) => (
            <LinhaStatus
              desabilitado={!podeEditar || salvar.isPending}
              erro={
                erros[status.key] ??
                (salvar.error ? getFieldError(salvar.error, `${PREFIXO_ERRO}${status.key}`) : null)
              }
              key={status.key}
              onChange={(valor) => alterar(status.key, valor)}
              status={status}
              valor={valores[status.key]}
            />
          ))}
        </ul>
      </Card>

      {!temErroDeCampo && (
        <ApiErrorAlert error={salvar.error} id="inatividade-erro" title="Não foi possível salvar" />
      )}

      {podeEditar && (
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          <Button
            aria-busy={salvar.isPending}
            disabled={!mudancas || salvar.isPending}
            type="submit"
            loading={salvar.isPending}
            loadingText="Salvando…"
          >
            {'Salvar'}
          </Button>
          <Button
            disabled={!mudancas || salvar.isPending}
            onClick={() => {
              setValores(valoresDaInatividade(lista));
              setTentou(false);
              salvar.reset();
            }}
            type="button"
            variant="outline"
          >
            Descartar
          </Button>
        </div>
      )}
    </Form>
  );
}

function ConteudoInatividade({ pipelineId, opcoesPipeline, escolherPipeline }) {
  const { user } = useAuth();
  const podeEditar = podeVer({ roles: PAPEIS_GESTAO }, user);
  const inatividadeQuery = useInatividade(pipelineId);
  const [aviso, setAviso] = useState(null);

  if (isAccessError(inatividadeQuery.error)) {
    return <AcessoIndisponivel error={inatividadeQuery.error} />;
  }

  const seletor = opcoesPipeline.length >= 2 && (
    <div className="grid max-w-xs gap-1.5">
      <Label htmlFor="inatividade-pipeline">{TEXTOS_INATIVIDADE.rotuloPipeline}</Label>
      <SelectSimples
        aria-describedby="inatividade-pipeline-ajuda"
        id="inatividade-pipeline"
        onChange={escolherPipeline}
        opcoes={opcoesPipeline}
        value={pipelineId ?? ''}
      />
      <p className="text-xs text-muted-foreground" id="inatividade-pipeline-ajuda">
        {TEXTOS_INATIVIDADE.ajudaPipeline}
      </p>
    </div>
  );

  if (erroDoPipeline(inatividadeQuery.error)) {
    return (
      <div className="grid gap-4">
        {seletor}
        <div
          className="grid max-w-2xl gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-foreground"
          role="alert"
        >
          <p>{TEXTOS_INATIVIDADE.pipelineNaoEncontrado}</p>
          <div>
            <Button onClick={() => escolherPipeline('')} type="button" variant="outline">
              {TEXTOS_INATIVIDADE.voltarAoPadrao}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (inatividadeQuery.error) {
    return <ApiErrorAlert error={inatividadeQuery.error} id="inatividade-carregar-erro" />;
  }

  if (inatividadeQuery.isPending) {
    return <Carregando />;
  }

  const lista = inatividadeQuery.data;

  return (
    <div className="grid gap-4">
      <div className="grid max-w-2xl gap-1 text-sm text-muted-foreground">
        <p>
          Um lead <strong>esfria</strong> quando fica esses dias sem nenhuma interação enquanto está
          no status. Ele ganha o selo &ldquo;Esfriando&rdquo;, entra na view Esfriando e o
          responsável recebe um resumo diário no sino.
        </p>
        {!podeEditar && <p>Só DONO e MASTER alteram os dias.</p>}
      </div>

      {seletor}

      <p
        className={
          aviso ? 'rounded-lg border border-border bg-surface px-3 py-2 text-sm' : 'sr-only'
        }
        role="status"
      >
        {aviso}
      </p>

      <FormInatividade
        key={`${pipelineId ?? ''}:${JSON.stringify(lista)}`}
        lista={lista}
        onSalvo={setAviso}
        pipelineId={pipelineId}
        podeEditar={podeEditar}
      />
    </div>
  );
}

/**
 * Configurações › Inatividade (`crm.inatividade`): dias sem interação por status, de um pipeline por vez (`?pipeline=`).
 * Ganho e perdido não esfriam. Todos leem; só DONO/MASTER alteram (o back barra com 403).
 */
export function SecaoInatividade() {
  const [searchParams, setSearchParams] = useSearchParams();
  const pipelinesQuery = usePipelines();
  const pipeline = pipelineDaConsulta(pipelinesQuery.data, searchParams.get(PARAM_PIPELINE));
  const opcoesPipeline = pipelinesDoSeletor(pipelinesQuery.data);

  function escolherPipeline(id) {
    setSearchParams(
      (atuais) => {
        const proximos = new URLSearchParams(atuais);

        if (id) {
          proximos.set(PARAM_PIPELINE, id);
        } else {
          proximos.delete(PARAM_PIPELINE);
        }

        return proximos;
      },
      { replace: true },
    );
  }

  // Sem esperar os pipelines, buscaria o padrão e depois o escolhido.
  if (pipelinesQuery.isPending) {
    return <Carregando />;
  }

  return (
    <ConteudoInatividade
      escolherPipeline={escolherPipeline}
      key={pipeline?.id ?? ''}
      opcoesPipeline={opcoesPipeline}
      pipelineId={pipeline?.id ?? null}
    />
  );
}
