/**
 * @file Painel "Conferência da configuração" (S2-AJ10): ao clicar em Publicar, antes de rodar os
 * casos, lista as contradições entre autonomia, rotinas, etapas do funil e políticas, com a
 * gravidade, o que está em conflito, por quê, como corrigir e um atalho "Ir para" a tela do item.
 * Bloqueio impede de seguir; aviso pede "li os avisos". Também abre em "Verificar agora", sem
 * publicar. Teclado: tudo é link, botão ou caixa de seleção; sem rolagem horizontal.
 */
import { useId, useState } from 'react';
import { ArrowRight, CircleAlert, ShieldCheck, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

import { useConferenciaDaConfiguracao } from '../../hooks/use-testes-do-bot';
import {
  destinoDoItem,
  ESTADOS_DA_CONFERENCIA as E,
  fraseDoEstado,
  podeContinuar,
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

/**
 * @param {{
 *   modo: 'publicar' | 'verificar',
 *   onContinuar?: (resumo: { estado: string }, liOsAvisos: boolean) => void,
 *   onFechar: () => void,
 * }} props
 */
export function ConferenciaDaConfiguracao({ modo, onContinuar, onFechar }) {
  const prefixo = useId();
  const conferencia = useConferenciaDaConfiguracao(true);
  const [liOsAvisos, setLiOsAvisos] = useState(false);
  const publicando = modo === 'publicar';
  const resumo = conferencia.data ? resumoDaConferencia(conferencia.data) : null;
  const carregando = conferencia.isPending || conferencia.isFetching;

  function conferirDeNovo() {
    setLiOsAvisos(false);
    conferencia.refetch();
  }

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
        <p className="text-xs text-muted-foreground">
          {publicando ? T.descricaoPublicar : T.descricaoVerificar}
        </p>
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
            <div className="grid gap-0.5">
              <p className="font-medium">{fraseDoEstado(resumo)}</p>
              {resumo.estado === E.OK && publicando && (
                <p className="text-xs">{T.tudoCertoDetalhe}</p>
              )}
            </div>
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

          {publicando && resumo.estado === E.AVISA && (
            <div className="flex items-start gap-2.5">
              <Checkbox
                checked={liOsAvisos}
                id={`${prefixo}-li`}
                onCheckedChange={(marcado) => setLiOsAvisos(Boolean(marcado))}
              />
              <Label className="leading-snug" htmlFor={`${prefixo}-li`}>
                {T.liOsAvisos}
              </Label>
            </div>
          )}
        </>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button onClick={onFechar} size="sm" variant="outline">
          {publicando ? T.voltar : T.fechar}
        </Button>
        <Button
          disabled={conferencia.isFetching}
          loading={conferencia.isFetching && !conferencia.isPending}
          loadingText={T.conferindoDeNovo}
          onClick={conferirDeNovo}
          size="sm"
          variant="outline"
        >
          <ShieldCheck aria-hidden="true" />
          {T.conferirDeNovo}
        </Button>
        {publicando && (
          <Button
            disabled={carregando || !resumo || !podeContinuar(resumo, liOsAvisos)}
            onClick={() => onContinuar?.(resumo, liOsAvisos)}
            size="sm"
          >
            {T.continuar}
          </Button>
        )}
      </div>
    </Card>
  );
}
