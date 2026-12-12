/**
 * @file Seção Políticas das Configurações do Atendimento (S2-AJ05): o estilo de fechamento de turno
 * e a regra geográfica (cidades atendidas e convite presencial), com a prévia da linha que o bot
 * recebe. Só o DONO altera (flag `atendimento.ia`). Grava as duas de uma vez e mostra o erro do
 * back no campo que ele aponta.
 */
import { useEffect, useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { StatusToast } from '@/components/status-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/useAuth';

import { PAPEIS_GESTAO_BOT } from '../../constants';
import { usePoliticas, useSalvarPoliticas } from '../../hooks/use-politicas';
import {
  corpoDasPoliticas,
  erroDasPoliticas,
  mesmasPoliticas,
  previaDasPoliticas,
} from '../../lib/politicas';
import { NOME_DO_SEGMENTO, TEXTOS_POLITICAS as T } from '../../lib/politicas-textos';
import { PoliticasCidades } from './politicas-cidades';

function PoliticasSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

/** Um interruptor com título, explicação ligada por `aria-describedby` e o rótulo ao lado. */
function Interruptor({ id, titulo, ajuda, ligado, desabilitado, onAlterar, children }) {
  return (
    <div className="grid gap-3">
      <div className="flex items-start justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <Label htmlFor={id}>{titulo}</Label>
          <p className="text-sm text-muted-foreground" id={`${id}-ajuda`}>
            {ajuda}
          </p>
        </div>
        <Switch
          aria-describedby={`${id}-ajuda`}
          checked={ligado}
          disabled={desabilitado}
          id={id}
          onCheckedChange={onAlterar}
        />
      </div>
      {children}
    </div>
  );
}

/**
 * O editor: o rascunho é `null` (sem edição) ou a política que o dono está mexendo; o que vale é
 * sempre o do cache, até ele mudar algo.
 */
function EditorDasPoliticas({ config, onSujoChange }) {
  const prefixo = useId();
  const [rascunho, setRascunho] = useState(null);
  const [aviso, setAviso] = useState('');
  const gravar = useSalvarPoliticas();
  const valor = rascunho ?? config.politicas;
  const sujo = !mesmasPoliticas(valor, config.politicas);
  const semCidadeComGeografia = valor.geografia.ligada && valor.geografia.cidades.length === 0;
  const erroDoServidor = erroDasPoliticas(gravar.error);
  const previa = previaDasPoliticas(valor);
  const nomeDoSegmento = NOME_DO_SEGMENTO[config.segmento] ?? config.segmento;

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

  function alterar(mudanca) {
    setAviso('');

    if (gravar.error) {
      gravar.reset();
    }

    setRascunho({ ...valor, ...mudanca });
  }

  function alterarGeografia(mudanca) {
    alterar({ geografia: { ...valor.geografia, ...mudanca } });
  }

  function descartar() {
    setAviso('');
    gravar.reset();
    setRascunho(null);
  }

  function salvar() {
    if (semCidadeComGeografia || !sujo) {
      return;
    }

    setAviso('');

    gravar.mutate(corpoDasPoliticas(valor), {
      onSuccess: () => {
        setRascunho(null);
        setAviso(T.salvas);
      },
    });
  }

  return (
    <>
      <div className="grid gap-4">
        {config.fonte === 'padrao' && !sujo && (
          <p className="text-sm text-muted-foreground" role="note">
            {T.padraoDoSegmento(nomeDoSegmento)}
          </p>
        )}

        {gravar.error && !erroDoServidor && <ApiErrorAlert error={gravar.error} />}

        <Card className="grid gap-5 p-5" layout="plain">
          <div className="grid gap-1">
            <h3 className="text-sm font-semibold tracking-tight">{T.fechamentoTitulo}</h3>
            <p className="text-sm text-muted-foreground">{T.fechamentoDescricao}</p>
          </div>
          <Interruptor
            ajuda={T.fechamentoAjuda}
            id={`${prefixo}-fechamento`}
            ligado={valor.fechamento.conduzirProximoPasso}
            desabilitado={gravar.isPending}
            onAlterar={(ligado) => alterar({ fechamento: { conduzirProximoPasso: ligado } })}
            titulo={T.fechamentoRotulo}
          />
        </Card>

        <Card className="grid gap-5 p-5" layout="plain">
          <div className="grid gap-1">
            <h3 className="text-sm font-semibold tracking-tight">{T.geografiaTitulo}</h3>
            <p className="text-sm text-muted-foreground">{T.geografiaDescricao}</p>
          </div>

          <Interruptor
            ajuda={valor.geografia.ligada ? T.geografiaDescricao : T.geografiaDesligadaAjuda}
            desabilitado={gravar.isPending}
            id={`${prefixo}-geografia`}
            ligado={valor.geografia.ligada}
            onAlterar={(ligada) => alterarGeografia({ ligada })}
            titulo={T.geografiaRotulo}
          />

          {semCidadeComGeografia && (
            <FieldError id={`${prefixo}-sem-cidade`} message={T.geografiaAviso} />
          )}

          <div className="grid gap-5 border-t border-border pt-5">
            <Interruptor
              ajuda={T.convitePresencialAjuda}
              desabilitado={gravar.isPending || !valor.geografia.ligada}
              id={`${prefixo}-convite`}
              ligado={valor.geografia.convitePresencial}
              onAlterar={(convite) => alterarGeografia({ convitePresencial: convite })}
              titulo={T.convitePresencialRotulo}
            />

            <PoliticasCidades
              cidades={valor.geografia.cidades}
              desabilitado={gravar.isPending}
              onChange={(cidades) => alterarGeografia({ cidades })}
            />
            <FieldError id={`${prefixo}-erro`} message={erroDoServidor} />
          </div>
        </Card>

        <Card className="grid gap-3 p-5" layout="plain">
          <div className="grid gap-1">
            <h3 className="text-sm font-semibold tracking-tight" id={`${prefixo}-previa`}>
              {T.previaTitulo}
            </h3>
            <p className="text-xs text-muted-foreground">{T.previaAjuda}</p>
          </div>
          {previa.length === 0 ? (
            <p className="text-sm text-muted-foreground">{T.previaNenhuma}</p>
          ) : (
            <ul
              aria-labelledby={`${prefixo}-previa`}
              className="grid gap-2 rounded-lg border border-border bg-surface/60 p-3 font-mono text-xs break-words"
            >
              {previa.map((linha) => (
                <li key={linha}>{linha}</li>
              ))}
            </ul>
          )}
          {sujo && (
            <Badge className="w-fit" variant="outline">
              {T.naoSalvas}
            </Badge>
          )}
        </Card>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            disabled={!sujo || gravar.isPending}
            onClick={descartar}
            size="sm"
            variant="outline"
          >
            {T.descartar}
          </Button>
          <Button
            disabled={!sujo || semCidadeComGeografia}
            loading={gravar.isPending}
            loadingText={T.salvando}
            onClick={salvar}
            size="sm"
          >
            {T.salvar}
          </Button>
        </div>
      </div>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}

/**
 * @param {{ onSujoChange?: (sujo: boolean) => void }} props  avisa a página quando há alteração não salva.
 */
export function SecaoPoliticas({ onSujoChange }) {
  const { user } = useAuth();
  const { data, isPending, error } = usePoliticas();
  const somenteDono = !PAPEIS_GESTAO_BOT.includes(user?.role);

  if (somenteDono) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
      </p>
    );
  }

  if (error) {
    return <ApiErrorAlert error={error} title={T.erroCarregarTitulo} />;
  }

  if (isPending || !data) {
    return <PoliticasSkeleton />;
  }

  return <EditorDasPoliticas config={data} onSujoChange={onSujoChange} />;
}
