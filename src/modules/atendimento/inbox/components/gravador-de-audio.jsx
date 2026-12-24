/**
 * @file Gravação de áudio no compositor (S2-G06): botão do microfone e a barra com cronômetro,
 * parar e cancelar. Ao parar, o arquivo vira o anexo e a prévia (`PreviaDoAnexo`) deixa ouvir
 * antes de enviar. Estados anunciados em região `aria-live`; Esc cancela.
 */
import { Mic, Square, X } from 'lucide-react';

import { Presenca } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

import { AVISO_DO_LIMITE_S, DURACAO_MAXIMA_S, ESTADOS_DA_GRAVACAO } from '../gravacao-constants';
import { TEXTOS_GRAVACAO as T } from '../lib/gravacao-textos';

/** @param {{ gravador: ReturnType<typeof import('../hooks/use-gravador-de-audio').useGravadorDeAudio>, desabilitado?: boolean }} props */
export function BotaoDeGravar({ gravador, desabilitado = false }) {
  const emAndamento =
    gravador.estado === ESTADOS_DA_GRAVACAO.PEDINDO ||
    gravador.estado === ESTADOS_DA_GRAVACAO.GRAVANDO;

  return (
    <Button
      aria-label={T.gravar}
      disabled={desabilitado || emAndamento}
      onClick={gravador.iniciar}
      size="icon"
      type="button"
      variant="ghost"
    >
      <Mic aria-hidden="true" />
    </Button>
  );
}

/** @param {{ gravador: ReturnType<typeof import('../hooks/use-gravador-de-audio').useGravadorDeAudio> }} props */
export function BarraDeGravacao({ gravador }) {
  const { estado, segundos, motivo, anuncio } = gravador;
  const gravando = estado === ESTADOS_DA_GRAVACAO.GRAVANDO;
  const pedindo = estado === ESTADOS_DA_GRAVACAO.PEDINDO;
  const restante = DURACAO_MAXIMA_S - segundos;
  const perto = gravando && restante <= AVISO_DO_LIMITE_S;

  return (
    <>
      <p aria-live="polite" className="sr-only" role="status">
        {estado === ESTADOS_DA_GRAVACAO.ERRO ? T.erros[motivo] : anuncio}
      </p>
      {estado === ESTADOS_DA_GRAVACAO.ERRO && (
        <Alert variant="warning">{T.erros[motivo] ?? T.erros.falhou}</Alert>
      )}
      <Recolhivel aberto={gravando || pedindo} className="-mt-2 min-w-0">
        <div className="pt-2">
          <section
            aria-label={T.grupo}
            className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-background px-3 py-2"
            data-gravacao={estado}
            onKeyDown={(evento) => {
              if (evento.key === 'Escape') {
                evento.stopPropagation();
                gravador.cancelar();
              }
            }}
          >
            {pedindo ? (
              <p className="flex-1 text-sm text-muted-foreground">{T.pedindo}</p>
            ) : (
              <>
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 animate-pulse rounded-full bg-destructive"
                />
                <p className="text-sm font-medium max-sm:sr-only">{T.gravando}</p>
                <p className="min-w-0 flex-1 whitespace-nowrap text-sm tabular-nums text-muted-foreground">
                  {T.tempo(segundos)} / {T.tempo(DURACAO_MAXIMA_S)}
                  <Presenca visivel={perto} deslocar={false}>
                    <span className="ml-2 text-xs text-destructive max-sm:hidden">
                      {T.limitePerto(restante)}
                    </span>
                  </Presenca>
                </p>
              </>
            )}
            <Button
              aria-label={T.cancelar}
              onClick={gravador.cancelar}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <X aria-hidden="true" />
            </Button>
            <Presenca visivel={gravando} deslocar={false}>
              <Button onClick={gravador.parar} size="sm" type="button">
                <Square aria-hidden="true" data-icon="inline-start" />
                {T.parar}
              </Button>
            </Presenca>
          </section>
        </div>
      </Recolhivel>
    </>
  );
}
