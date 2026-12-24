/**
 * @file Conversa de teste do simulador (S1-G06): histórico em memória, envio de uma rodada por vez,
 * bloqueio depois do transbordo e tratamento de erro. Recomeçar é remontar o componente.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { RotateCcw, SendHorizontal } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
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
  voltarAoTurno,
} from '../../lib/simulador';
import { andamentoDoRoteiro } from '../../lib/simulador-cenarios';
import { TEXTOS_SIMULADOR as T } from '../../lib/simulador-textos';
import {
  historicoDaConversa,
  rascunhoDaRespostaRuim,
  rascunhoDoTurnoSimulado,
} from '../../lib/testes-do-bot';
import { SimuladorCenarios } from './simulador-cenarios';
import { SimuladorTurno } from './simulador-turno';

/**
 * @param {{
 *   modoIa: string,
 *   itens: import('../../../crm/lib/catalogo').ItemDoCatalogo[],
 *   preparando: boolean,
 *   esperando: boolean,
 *   titulosDasAcoes?: { nome: string, titulo?: string }[],
 *   podeAvaliar?: boolean,
 *   aoCriarCaso?: (rascunho: object) => void,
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
  titulosDasAcoes,
  podeAvaliar = false,
  aoCriarCaso,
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
  // Cenário em andamento (S2-AJ06): a mensagem da vez já está no campo; o dono envia e avança.
  const [roteiro, setRoteiro] = useState(null);
  const [voltou, setVoltou] = useState(false);
  const simular = useSimularRodada();

  const ultima = turnos.at(-1)?.rodada;
  const transbordou = ultima?.situacao === SITUACOES_DA_RODADA.TRANSBORDO;
  const podeRepetir = transbordou && ultima.motivo === 'ia_falhou';
  const bloqueado = Boolean(pendente) || preparando || esperando;
  const andamento = andamentoDoRoteiro(roteiro);
  const limitado = esperaDoSimulador(simular.error) !== null;

  useEffect(() => {
    const lista = listaRef.current;

    if (lista) {
      lista.scrollTop = lista.scrollHeight;
    }
  }, [turnos, pendente]);

  /** Depois de cada turno, a próxima mensagem do cenário vai ao campo (sem apagar o que a pessoa digitou). */
  function avancarRoteiro() {
    if (!roteiro) {
      return;
    }

    const proximo = { ...roteiro, indice: roteiro.indice + 1 };
    const andamento = andamentoDoRoteiro(proximo);

    setRoteiro(proximo);

    if (andamento) {
      setTexto((atual) => atual || andamento.texto);
    }
  }

  /** Escolher um cenário troca a conversa de teste; nada é enviado até o dono enviar. */
  function escolherCenario(cenario) {
    setTurnos([]);
    setPendente(null);
    setVoltou(false);
    simular.reset();
    setRoteiro({ cenario, indice: 0 });
    setTexto(cenario.mensagens[0]);
    campoRef.current?.focus();
  }

  /** Volta a conversa para antes do turno, com a mensagem dele no campo. Não chama o servidor. */
  function voltarA(indice) {
    const voltada = voltarAoTurno(turnos, indice);

    setTurnos(voltada.turnos);
    setTexto(voltada.texto);
    setVoltou(true);
    setRoteiro((atual) => (atual ? { ...atual, indice } : atual));
    simular.reset();
    campoRef.current?.focus();
  }

  /** Roda uma mensagem do cliente depois dos turnos `anteriores`. */
  function rodar(anteriores, mensagem) {
    const turno = { id: anteriores.length + 1, texto: mensagem, rodada: null };

    setTurnos(anteriores);
    setPendente(turno);
    setTexto('');
    setVoltou(false);

    simular.mutate(corpoDaSimulacao({ turnos: anteriores, texto: mensagem, modoIa, itens }), {
      onSuccess: (resposta) => {
        setPendente(null);
        setTurnos([...anteriores, { ...turno, rodada: lerRodada(resposta) }]);
        avancarRoteiro();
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
      <SimuladorCenarios
        acoes={
          <Button
            disabled={visiveis.length === 0 && !roteiro && !texto}
            onClick={onRecomecar}
            size="sm"
            title={T.recomecarAjuda}
            type="button"
            variant="outline"
          >
            <RotateCcw aria-hidden="true" data-icon="inline-start" />
            {T.recomecar}
          </Button>
        }
        aoEscolher={escolherCenario}
        desabilitado={bloqueado}
      />

      <div
        aria-label={T.conversa}
        className="max-h-[28rem] min-h-40 overflow-y-auto px-5 py-4"
        ref={listaRef}
        role="log"
        tabIndex={0}
      >
        {visiveis.length === 0 ? (
          <p className="flow-aparece py-10 text-center text-sm text-muted-foreground">{T.vazio}</p>
        ) : (
          <ul className="grid gap-4">
            {visiveis.map((turno, indice) => (
              <SimuladorTurno
                aoCriarCaso={
                  aoCriarCaso && turno.rodada?.textoDoBot
                    ? () =>
                        aoCriarCaso(
                          rascunhoDaRespostaRuim({
                            historico: historicoDaConversa(turnos, indice),
                            respostaRuim: turno.rodada.textoDoBot,
                          }),
                        )
                    : undefined
                }
                aoSalvarComoCaso={
                  aoCriarCaso && podeAvaliar && turno.rodada
                    ? () =>
                        aoCriarCaso(
                          rascunhoDoTurnoSimulado({
                            historico: historicoDaConversa(turnos, indice),
                            transbordou: turno.rodada.situacao === SITUACOES_DA_RODADA.TRANSBORDO,
                          }),
                        )
                    : undefined
                }
                aoVoltar={turno.rodada && !bloqueado ? () => voltarA(indice) : undefined}
                key={turno.id}
                podeAvaliar={podeAvaliar}
                titulosDasAcoes={titulosDasAcoes}
                turno={turno}
              />
            ))}
          </ul>
        )}
        {pendente && (
          <p className="flow-aparece mt-2 text-xs text-muted-foreground">{T.respondendo}</p>
        )}
      </div>

      {!limitado && simular.error && (
        <div className="px-5 pb-4">
          <ApiErrorAlert error={simular.error} title={T.falha} />
        </div>
      )}

      <TrocaDeConteudo chave={transbordou ? 'equipe' : 'campo'}>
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
            <Recolhivel aberto={Boolean(andamento)}>
              {andamento && (
                <p className="text-xs font-medium text-foreground" role="status">
                  {T.cenarios.andamento(andamento.posicao, andamento.total)}
                  <span className="ml-1 font-normal text-muted-foreground">
                    {T.cenarios.proxima}
                  </span>
                </p>
              )}
            </Recolhivel>
            <Recolhivel aberto={Boolean(roteiro && !andamento)}>
              <p className="text-xs text-muted-foreground" role="status">
                {T.cenarios.fim}
              </p>
            </Recolhivel>
            <Recolhivel aberto={Boolean(voltou)}>
              <p className="text-xs text-muted-foreground" role="status">
                {T.voltouAviso}
              </p>
            </Recolhivel>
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
      </TrocaDeConteudo>
    </Card>
  );
}
