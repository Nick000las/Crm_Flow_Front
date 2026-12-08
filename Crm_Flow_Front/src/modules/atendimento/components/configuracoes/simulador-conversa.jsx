/**
 * @file Conversa de teste do simulador (S1-G06): histórico em memória, envio de uma rodada por vez,
 * bloqueio depois do transbordo e tratamento de erro. Recomeçar é remontar o componente.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { RotateCcw, SendHorizontal } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { useSimularRodada } from '../../hooks/use-simulador';
import {
  corpoDaSimulacao,
  esperaDoSimulador,
  lerRodada,
  LIMITES_DO_SIMULADOR,
  SITUACOES_DA_RODADA,
} from '../../lib/simulador';
import { TEXTOS_SIMULADOR as T } from '../../lib/simulador-textos';
import { SimuladorTurno } from './simulador-turno';

/**
 * @param {{
 *   modoIa: string,
 *   itens: import('../../../crm/lib/catalogo').ItemDoCatalogo[],
 *   preparando: boolean,
 *   esperando: boolean,
 *   onLimite: (segundos: number) => void,
 *   onRecomecar: () => void,
 *   onErroDeAcesso: (erro: unknown) => boolean,
 * }} props
 */
export function SimuladorConversa({
  modoIa,
  itens,
  preparando,
  esperando,
  headerExtra,
  onLimite,
  onRecomecar,
  onErroDeAcesso,
}) {
  const id = useId();
  const campoRef = useRef(null);
  const listaRef = useRef(null);
  const [turnos, setTurnos] = useState([]);
  const [pendente, setPendente] = useState(null);
  const [texto, setTexto] = useState('');
  const simular = useSimularRodada();

  const ultima = turnos.at(-1)?.rodada;
  const transbordou = ultima?.situacao === SITUACOES_DA_RODADA.TRANSBORDO;
  const podeRepetir = transbordou && ultima.motivo === 'ia_falhou';
  const bloqueado = Boolean(pendente) || preparando || esperando;
  const limitado = esperaDoSimulador(simular.error) !== null;

  useEffect(() => {
    const lista = listaRef.current;

    if (lista) {
      lista.scrollTop = lista.scrollHeight;
    }
  }, [turnos, pendente]);

  /** Roda uma mensagem do cliente depois dos turnos `anteriores`. */
  function rodar(anteriores, mensagem) {
    const turno = { id: anteriores.length + 1, texto: mensagem, rodada: null };

    setTurnos(anteriores);
    setPendente(turno);
    setTexto('');

    simular.mutate(corpoDaSimulacao({ turnos: anteriores, texto: mensagem, modoIa, itens }), {
      onSuccess: (resposta) => {
        setPendente(null);
        setTurnos([...anteriores, { ...turno, rodada: lerRodada(resposta) }]);
      },
      onError: (erro) => {
        // A mensagem volta ao campo para a pessoa reenviar.
        setPendente(null);
        setTexto((atual) => atual || mensagem);

        const segundos = esperaDoSimulador(erro);

        if (segundos !== null) {
          onLimite(segundos);
        } else {
          onErroDeAcesso(erro);
        }
      },
    });
  }

  function enviar(event) {
    event.preventDefault();

    const mensagem = texto.trim();

    if (!mensagem || bloqueado || transbordou) {
      return;
    }

    rodar(turnos, mensagem);
    campoRef.current?.focus();
  }

  function aoTeclar(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      enviar(event);
    }
  }

  const visiveis = pendente ? [...turnos, pendente] : turnos;

  return (
    <Card className="overflow-hidden p-0" layout="plain">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface/60 px-5 py-3">
        <div>{headerExtra}</div>
        <Button
          disabled={visiveis.length === 0}
          onClick={onRecomecar}
          size="sm"
          type="button"
          variant="outline"
        >
          <RotateCcw aria-hidden="true" data-icon="inline-start" />
          {T.recomecar}
        </Button>
      </div>

      <div
        aria-label={T.conversa}
        className="max-h-[28rem] min-h-48 overflow-y-auto px-5 py-4"
        ref={listaRef}
        role="log"
        tabIndex={0}
      >
        {visiveis.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">{T.vazio}</p>
        ) : (
          <ul className="grid gap-4">
            {visiveis.map((turno) => (
              <SimuladorTurno key={turno.id} turno={turno} />
            ))}
          </ul>
        )}
        {pendente && <p className="mt-2 text-xs text-muted-foreground">{T.respondendo}</p>}
      </div>

      {!limitado && simular.error && (
        <div className="px-5 pb-4">
          <ApiErrorAlert error={simular.error} title={T.falha} />
        </div>
      )}

      {transbordou ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface/60 px-5 py-3.5">
          <p className="text-sm text-muted-foreground">{T.transbordoDepois}</p>
          {podeRepetir && (
            <Button
              disabled={bloqueado}
              onClick={() => rodar(turnos.slice(0, -1), turnos.at(-1).texto)}
              size="sm"
              type="button"
            >
              {T.tentarDeNovo}
            </Button>
          )}
        </div>
      ) : (
        <Form
          className="grid gap-2 border-t border-border bg-surface/60 px-5 py-4"
          noValidate
          onSubmit={enviar}
        >
          <Label htmlFor={`${id}-campo`}>{T.campo}</Label>
          <Textarea
            aria-describedby={`${id}-ajuda`}
            className="field-sizing-fixed h-20 resize-none bg-card"
            id={`${id}-campo`}
            maxLength={LIMITES_DO_SIMULADOR.TEXTO_DO_CLIENTE}
            onChange={(event) => setTexto(event.target.value)}
            onKeyDown={aoTeclar}
            ref={campoRef}
            value={texto}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground" id={`${id}-ajuda`}>
              {T.campoAjuda}
            </p>
            <Button
              disabled={!texto.trim() || preparando || esperando}
              loading={Boolean(pendente)}
              loadingText={T.enviar}
              size="sm"
              type="submit"
            >
              <SendHorizontal aria-hidden="true" data-icon="inline-start" />
              {T.enviar}
            </Button>
          </div>
        </Form>
      )}
    </Card>
  );
}
