/**
 * @file Um turno do simulador: a mensagem de teste do cliente e o que o bot faria com ela (resposta,
 * rascunho ou transbordo).
 */
import { UserRoundCheck } from 'lucide-react';

import { Alert } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

import { SITUACOES_DA_RODADA } from '../../lib/simulador';
import { TEXTOS_SIMULADOR as T } from '../../lib/simulador-textos';
import { motivoDoBloqueio } from '../../lib/uso-ia';

function Balao({ autor, texto, doBot = false, tracejado = false }) {
  return (
    <div className={cn('flex flex-col', doBot ? 'items-end' : 'items-start')}>
      <div
        className={cn(
          'grid max-w-[min(32rem,85%)] gap-1 rounded-xl border px-3 py-2',
          doBot ? 'border-primary/15 bg-primary/8' : 'border-border bg-card',
          tracejado && 'border-dashed border-border-strong',
        )}
      >
        <p className="text-2xs font-medium text-muted-foreground">{autor}</p>
        <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{texto}</p>
      </div>
    </div>
  );
}

/** Motivo do transbordo; com a IA barrada, o porquê (teto ou flag) vem junto. */
function textoDoMotivo({ motivo, motivoSemIA }) {
  const base = T.motivos[motivo] ?? T.motivoDesconhecido;
  const bloqueio = motivoSemIA ? motivoDoBloqueio({ permitido: false, motivo: motivoSemIA }) : null;

  return bloqueio ? `${base} ${bloqueio}` : base;
}

function autorDoBot(situacao) {
  if (situacao === SITUACOES_DA_RODADA.RASCUNHO) {
    return T.rascunho;
  }

  return situacao === SITUACOES_DA_RODADA.TRANSBORDO ? T.avisoAoCliente : T.bot;
}

/** @param {{ turno: import('../../lib/simulador').Turno }} props */
export function SimuladorTurno({ turno }) {
  const { rodada } = turno;

  return (
    <li className="grid gap-2">
      <Balao autor={T.cliente} texto={turno.texto} />

      {rodada?.textoDoBot && (
        <Balao
          autor={autorDoBot(rodada.situacao)}
          doBot
          texto={rodada.textoDoBot}
          tracejado={rodada.situacao === SITUACOES_DA_RODADA.RASCUNHO}
        />
      )}

      {rodada?.situacao === SITUACOES_DA_RODADA.TRANSBORDO && (
        <Alert icon={UserRoundCheck} variant="warning">
          <div className="grid gap-1 text-foreground">
            <p className="font-medium">{T.transbordo}</p>
            <p>{textoDoMotivo(rodada)}</p>
            {rodada.textoRetido && (
              <p className="text-xs text-muted-foreground break-words whitespace-pre-wrap">
                {T.textoRetido}: “{rodada.textoRetido}”
              </p>
            )}
          </div>
        </Alert>
      )}

      {rodada?.situacao === SITUACOES_DA_RODADA.IGNORADA && (
        <p className="text-xs text-muted-foreground">{T.ignorada}</p>
      )}
      {rodada?.leadQuente && <p className="text-xs text-muted-foreground">{T.leadQuente}</p>}
      {rodada?.anotariaDados && <p className="text-xs text-muted-foreground">{T.anotariaDados}</p>}
      {rodada?.tags?.length > 0 && (
        <p className="text-xs break-words text-muted-foreground">{T.aplicariaTags(rodada.tags)}</p>
      )}
    </li>
  );
}
