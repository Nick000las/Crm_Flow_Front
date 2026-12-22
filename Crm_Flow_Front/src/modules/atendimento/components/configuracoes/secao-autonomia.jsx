/**
 * @file Seção Autonomia das Configurações do Atendimento (S2-A08/S2-A10, S3-A07): modo observação, o
 * nível de cada ação do bot (Faz sozinho, Pede minha aprovação, Bloqueado, Nunca faz) com o que cada
 * nível faz, o preço e o desconto como assuntos com nível próprio, o teto de desconto e as últimas
 * mudanças. Só o DONO altera (flag `atendimento.ia`); atualização otimista, com volta se o back recusar.
 */
import { useEffect, useId, useState } from 'react';
import { EyeOff, ListChecks } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT, PAPEIS_PERSONA } from '../../constants';
import {
  useAutonomia,
  useDefinirAutonomia,
  useDefinirObservacao,
  useMetricasDeAprovacao,
} from '../../hooks/use-autonomia';
import { metricaDaAcao } from '../../lib/aprovacoes';
import { ehAssunto, rotuloDoNivel } from '../../lib/autonomia';
import { TEXTOS_AUTONOMIA as T } from '../../lib/autonomia-textos';
import { HistoricoDeAutonomia } from './historico-de-autonomia';
import { LinhaDeAcaoAutonomia } from './linha-de-acao-autonomia';
import { ModoObservacao } from './modo-observacao';
import { TetoDeDesconto } from './teto-de-desconto';

function AutonomiaSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
  );
}

export function SecaoAutonomia({ onSujoChange }) {
  const { user } = useAuth();
  const { data, isPending, error } = useAutonomia();
  const nivel = useDefinirAutonomia();
  const observacao = useDefinirObservacao();
  const metricas = useMetricasDeAprovacao();
  const [aviso, setAviso] = useState('');
  const [tetoSujo, setTetoSujo] = useState(false);
  const idTitulo = useId();
  const idAssuntos = useId();
  const idTeto = useId();
  const podeLer = PAPEIS_PERSONA.includes(user?.role);
  const somenteLeitura = !PAPEIS_GESTAO_BOT.includes(user?.role);

  useEffect(() => {
    onSujoChange?.(tetoSujo);
  }, [tetoSujo, onSujoChange]);

  useEffect(() => () => onSujoChange?.(false), [onSujoChange]);

  if (!podeLer) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
      </p>
    );
  }

  const falhou = (erro) => setAviso(erro?.message || T.erroSalvar);

  function escolherNivel(nome, autonomia, anterior) {
    if (autonomia === anterior) {
      return;
    }

    const titulo = data?.itens.find((item) => item.nome === nome)?.titulo ?? nome;

    setAviso('');

    nivel.mutate(
      { nome, autonomia, anterior },
      {
        onError: falhou,
        onSuccess: () => setAviso(T.nivelSalvo(titulo, rotuloDoNivel(autonomia))),
      },
    );
  }

  function alterarObservacao(ligado) {
    setAviso('');

    observacao.mutate(
      { ligado, anterior: !ligado },
      { onError: falhou, onSuccess: () => setAviso(T.observacaoSalva(ligado)) },
    );
  }

  function irParaOTeto() {
    const campo = document.getElementById(idTeto);

    campo?.scrollIntoView({ block: 'center' });
    campo?.focus();
  }

  let conteudo = null;

  if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} title={T.erroCarregarTitulo} />
    );
  } else if (data) {
    const acoes = data.itens.filter((item) => !ehAssunto(item));
    const assuntos = data.itens.filter(ehAssunto);
    const linha = (item) => (
      <LinhaDeAcaoAutonomia
        comMetrica={!ehAssunto(item) && Boolean(metricas.data)}
        item={item}
        metrica={metricaDaAcao(metricas.data, item.nome)}
        key={item.nome}
        onEscolher={escolherNivel}
        onIrParaTeto={irParaOTeto}
        somenteLeitura={somenteLeitura}
      />
    );

    conteudo = (
      <div className="grid min-w-0 gap-6">
        {somenteLeitura && (
          <p className="text-sm text-muted-foreground" role="note">
            {T.soDono}
          </p>
        )}

        {data.observacao.ligado && (
          <Alert icon={EyeOff} variant="warning">
            <p className="text-sm font-medium">{T.observacaoSelo}</p>
            <p className="text-xs">{T.observacaoSeloDescricao}</p>
          </Alert>
        )}

        <ModoObservacao
          ligado={data.observacao.ligado}
          onAlterar={alterarObservacao}
          somenteLeitura={somenteLeitura}
        />

        <section aria-labelledby={idTitulo} className="grid gap-3">
          <div className="grid gap-1">
            <h3 className="text-sm font-semibold tracking-tight" id={idTitulo}>
              {T.acoesTitulo}
            </h3>
            <p className="text-sm text-muted-foreground">{T.descricao}</p>
            <p className="text-xs text-muted-foreground">{T.regraSombra}</p>
            <div className="grid gap-1 pt-1">
              <p className="text-xs font-medium">{T.niveisTitulo}</p>
              <ul className="grid gap-0.5 text-xs text-muted-foreground">
                {T.niveisExplicados.map(({ nivel, texto }) => (
                  <li key={nivel}>
                    <span className="font-medium text-foreground">{rotuloDoNivel(nivel)}:</span>{' '}
                    {texto}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {acoes.length === 0 ? (
            <EmptyState description={T.vazioDescricao} icon={ListChecks} title={T.vazioTitulo} />
          ) : (
            <Card as="ul" className="divide-y divide-border p-0" layout="plain">
              {acoes.map(linha)}
            </Card>
          )}
        </section>

        {assuntos.length > 0 && (
          <section aria-labelledby={idAssuntos} className="grid gap-3">
            <div className="grid gap-1">
              <h3 className="text-sm font-semibold tracking-tight" id={idAssuntos}>
                {T.assuntosTitulo}
              </h3>
              <p className="text-sm text-muted-foreground">{T.assuntosDescricao}</p>
            </div>
            <Card as="ul" className="divide-y divide-border p-0" layout="plain">
              {assuntos.map(linha)}
            </Card>
          </section>
        )}

        <TetoDeDesconto
          idDoCampo={idTeto}
          onSujoChange={setTetoSujo}
          somenteLeitura={somenteLeitura}
          teto={data.tetoDeDesconto}
        />

        <HistoricoDeAutonomia itens={data.itens} />
      </div>
    );
  }

  return (
    <>
      <AsyncContent loading={isPending && !error} skeleton={<AutonomiaSkeleton />}>
        {conteudo}
      </AsyncContent>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}
