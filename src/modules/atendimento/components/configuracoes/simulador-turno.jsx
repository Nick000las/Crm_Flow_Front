/**
 * @file Um turno do simulador: a mensagem de teste do cliente e o que o bot faria com ela (resposta,
 * rascunho ou transbordo).
 */
import { useState } from 'react';
import { FilePlus, Info, Undo2, UserRoundCheck } from 'lucide-react';

import { Presenca } from '@/components/motion/presenca';
import { useMontadoAteSair } from '@/components/motion/use-montado-ate-sair';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { linhaDaFonte, linhasDasFerramentas, SITUACOES_DA_RODADA } from '../../lib/simulador';
import { TEXTOS_SIMULADOR as T } from '../../lib/simulador-textos';
import { motivoDoBloqueio } from '../../lib/uso-ia';
import { AvaliacaoDaResposta } from './avaliacao-da-resposta';
import { PorQueRespondeuDialog } from './por-que-respondeu-dialog';

function Balao({ autor, texto, doBot = false, tracejado = false, citando = null }) {
  return (
    <div className={cn('flow-entra flex flex-col', doBot ? 'items-end' : 'items-start')}>
      <div
        className={cn(
          'grid max-w-[min(32rem,85%)] gap-1 rounded-xl border px-3 py-2',
          doBot ? 'border-primary/15 bg-primary/8' : 'border-border bg-card',
          tracejado && 'border-dashed border-border-strong',
        )}
      >
        <p className="text-2xs font-medium text-muted-foreground">{autor}</p>
        {citando && (
          <blockquote className="border-l-2 border-primary/40 pl-2 text-xs text-muted-foreground break-words whitespace-pre-wrap">
            <span className="sr-only">{T.citando}: </span>
            {citando}
          </blockquote>
        )}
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

/**
 * @param {{
 *   turno: import('../../lib/simulador').Turno,
 *   podeAvaliar?: boolean,
 *   aoCriarCaso?: () => void,
 *   aoSalvarComoCaso?: () => void,
 *   aoVoltar?: () => void,
 *   titulosDasAcoes?: { nome: string, titulo?: string }[],
 * }} props  `aoVoltar`: volta a conversa para antes deste turno (sem gravar nada)
 */
export function SimuladorTurno({
  turno,
  podeAvaliar = false,
  aoCriarCaso,
  aoSalvarComoCaso,
  aoVoltar,
  titulosDasAcoes,
}) {
  const { rodada } = turno;
  const [porQueAberto, setPorQueAberto] = useState(false);
  const porQueMontado = useMontadoAteSair(porQueAberto);

  return (
    <li className="grid gap-2">
      <Balao autor={T.cliente} texto={turno.texto} />

      {rodada?.partes
        ? rodada.partes.map((parte, posicao) => (
            <Balao
              autor={T.parte(posicao + 1, rodada.partes.length)}
              citando={posicao === 0 ? rodada.citando : null}
              doBot
              // As partes são fixas depois que a rodada volta: a posição é a identidade.
              key={`parte-${posicao}`}
              texto={parte}
            />
          ))
        : rodada?.textoDoBot && (
            <Balao
              autor={autorDoBot(rodada.situacao)}
              citando={rodada.citando}
              doBot
              texto={rodada.textoDoBot}
              tracejado={rodada.situacao === SITUACOES_DA_RODADA.RASCUNHO}
            />
          )}

      {rodada?.aindaEstaAi && (
        <p className="text-right text-xs break-words text-muted-foreground">
          {T.aindaEstaAi(rodada.aindaEstaAi.depoisDeMinutos, rodada.aindaEstaAi.texto)}
        </p>
      )}

      {podeAvaliar && rodada?.textoDoBot && (
        <div className="flex justify-end">
          <AvaliacaoDaResposta
            onCriarCaso={aoCriarCaso}
            origem="simulador"
            trechoDaResposta={rodada.textoDoBot}
          />
        </div>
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

      {rodada?.fonte && linhaDaFonte(rodada.fonte) && (
        <p className="text-xs break-words text-muted-foreground">{linhaDaFonte(rodada.fonte)}</p>
      )}
      {rodada && (rodada.fonte || aoSalvarComoCaso || aoVoltar) && (
        <div className="flow-aparece flex flex-wrap justify-end gap-2">
          {rodada.fonte && (
            <Button
              aria-label={`${T.porQue}: mensagem ${turno.id}`}
              onClick={() => setPorQueAberto(true)}
              size="sm"
              type="button"
              variant="ghost"
            >
              <Info aria-hidden="true" data-icon="inline-start" />
              {T.porQue}
            </Button>
          )}
          {aoSalvarComoCaso && (
            <Button
              aria-label={`${T.salvarComoCaso}: mensagem ${turno.id}`}
              onClick={aoSalvarComoCaso}
              size="sm"
              title={T.salvarComoCasoAjuda}
              type="button"
              variant="ghost"
            >
              <FilePlus aria-hidden="true" data-icon="inline-start" />
              {T.salvarComoCaso}
            </Button>
          )}
          <Presenca visivel={Boolean(aoVoltar)} deslocar={false}>
            <Button
              aria-label={`${T.voltar}: mensagem ${turno.id}`}
              onClick={aoVoltar}
              size="sm"
              title={T.voltarAjuda}
              type="button"
              variant="ghost"
            >
              <Undo2 aria-hidden="true" data-icon="inline-start" />
              {T.voltar}
            </Button>
          </Presenca>
        </div>
      )}

      {rodada?.situacao === SITUACOES_DA_RODADA.IGNORADA && (
        <p className="text-xs text-muted-foreground">{T.ignorada}</p>
      )}
      {rodada?.leadQuente && <p className="text-xs text-muted-foreground">{T.leadQuente}</p>}
      {rodada?.anotariaDados && <p className="text-xs text-muted-foreground">{T.anotariaDados}</p>}
      {linhasDasFerramentas(rodada?.ferramentas, titulosDasAcoes).map((linha) => (
        <p className="text-xs break-words text-muted-foreground" key={linha}>
          {linha}
        </p>
      ))}
      {rodada?.tags?.length > 0 && (
        <p className="text-xs break-words text-muted-foreground">{T.aplicariaTags(rodada.tags)}</p>
      )}

      {porQueMontado && (
        <PorQueRespondeuDialog
          aberto={porQueAberto}
          fonte={rodada?.fonte ?? null}
          onOpenChange={setPorQueAberto}
        />
      )}
    </li>
  );
}
