/**
 * @file Painel "Conferência da configuração" (S2-AJ10): lista as contradições entre o que o bot pode
 * fazer, rotinas, etapas do funil e cidades, com a gravidade, o que está em conflito, por quê, como
 * corrigir e um atalho "Ir para" a tela do item. Aparece em Testes salvos e antes de ligar o bot.
 */
import { useId } from 'react';
import { ArrowRight, CircleAlert, ShieldCheck, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { useConferenciaDaConfiguracao } from '../../hooks/use-testes-do-bot';
import {
  destinoDoItem,
  ESTADOS_DA_CONFERENCIA as E,
  fraseDoEstado,
  resumoDaConferencia,
  SEVERIDADES,
  TEXTOS_CONFERENCIA as T,
} from '../../lib/conferencia-da-configuracao';

const VARIANTE_DO_ALERTA = Object.freeze({
  [E.OK]: 'success',
  [E.AVISA]: 'warning',
  [E.BLOQUEIA]: 'destructive',
});

function Campo({ rotulo, texto }) {
  return (
    <div className="grid min-w-0 gap-0.5">
      <dt className="text-xs font-medium text-muted-foreground">{rotulo}</dt>
      <dd className="min-w-0 break-words text-sm text-foreground">{texto}</dd>
    </div>
  );
}

/** Um item em conflito: gravidade em texto (não só cor), o que, por quê, como e o "Ir para". */
function ItemDaConferencia({ inconsistencia }) {
  const destino = destinoDoItem(inconsistencia);
  const bloqueia = inconsistencia.severidade === SEVERIDADES.BLOQUEIA;
  const Icone = bloqueia ? CircleAlert : TriangleAlert;

  return (
    <li className="surface-subtle grid min-w-0 gap-3 p-3.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Badge variant={bloqueia ? 'destructive' : 'warning'}>
          <Icone aria-hidden="true" className="size-3" />
          {T.severidade[inconsistencia.severidade] ?? T.severidade.avisa}
        </Badge>
        <p className="min-w-0 break-words text-sm font-medium text-foreground">
          {inconsistencia.titulo}
        </p>
      </div>
      <dl className="grid min-w-0 gap-2">
        <Campo rotulo={T.oQue} texto={inconsistencia.oQue} />
        <Campo rotulo={T.porQue} texto={inconsistencia.porQue} />
        <Campo rotulo={T.comoCorrigir} texto={inconsistencia.comoCorrigir} />
      </dl>
      <div>
        <Link
          aria-label={T.irParaLabel(destino.rotulo, destino.item)}
          className={buttonVariants({ size: 'xs', variant: 'outline' })}
          to={destino.caminho}
        >
          {T.irPara(destino.rotulo)}
          <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </li>
  );
}

/** @param {{ onFechar?: () => void }} props sem `onFechar`, o painel fica sempre aberto. */
export function ConferenciaDaConfiguracao({ onFechar }) {
  const prefixo = useId();
  const conferencia = useConferenciaDaConfiguracao(true);
  const resumo = conferencia.data ? resumoDaConferencia(conferencia.data) : null;

  return (
    <Card
      aria-labelledby={`${prefixo}-titulo`}
      className="grid min-w-0 gap-4 p-5"
      layout="plain"
      role="region"
    >
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold tracking-tight" id={`${prefixo}-titulo`}>
          {T.titulo}
        </h3>
        <p className="text-xs text-muted-foreground">{T.descricao}</p>
      </div>

      {conferencia.isPending && (
        <div aria-busy="true" className="grid gap-2" role="status">
          <span className="sr-only">{T.carregando}</span>
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      )}

      {conferencia.error && <ApiErrorAlert error={conferencia.error} title={T.erroTitulo} />}

      {resumo && !conferencia.isPending && (
        <>
          <Alert variant={VARIANTE_DO_ALERTA[resumo.estado]}>
            <p className="font-medium">{fraseDoEstado(resumo)}</p>
          </Alert>

          {resumo.inconsistencias.length > 0 && (
            <ul aria-label={T.listaTitulo} className="grid min-w-0 gap-2">
              {resumo.inconsistencias.map((inconsistencia) => (
                <ItemDaConferencia
                  inconsistencia={inconsistencia}
                  key={inconsistencia.chave ?? `${inconsistencia.regra}-${inconsistencia.oQue}`}
                />
              ))}
            </ul>
          )}
        </>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {onFechar && (
          <Button onClick={onFechar} size="sm" variant="outline">
            {T.fechar}
          </Button>
        )}
        <Button
          disabled={conferencia.isFetching}
          loading={conferencia.isFetching && !conferencia.isPending}
          loadingText={T.conferindoDeNovo}
          onClick={() => conferencia.refetch()}
          size="sm"
          variant="outline"
        >
          <ShieldCheck aria-hidden="true" />
          {T.conferirDeNovo}
        </Button>
      </div>
    </Card>
  );
}
