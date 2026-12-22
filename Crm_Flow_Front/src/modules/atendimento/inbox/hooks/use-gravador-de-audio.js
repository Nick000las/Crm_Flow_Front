/**
 * @file Gravação de áudio pelo navegador (S2-G06): pede o microfone, grava no formato que o
 * WhatsApp aceita (WebM vira OGG ao parar), para sozinha no limite e entrega o `File` (que vira o anexo com prévia). Libera
 * o microfone ao parar, cancelar, trocar de conversa ou desmontar.
 */
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';

import {
  DURACAO_MAXIMA_S,
  ERROS_DA_GRAVACAO as ERROS,
  EVENTOS_DA_GRAVACAO as EVENTOS,
  INTERVALO_DO_CRONOMETRO_MS,
} from '../gravacao-constants';
import { normalizarMime } from '../lib/anexo';
import {
  atingiuOLimite,
  duracaoValida,
  ESTADO_INICIAL_DA_GRAVACAO,
  motivoDoErroDoNavegador,
  nomeDaGravacao,
  precisaConverter,
  prepararGravacao,
  reduzirGravacao,
  segundosDecorridos,
  suporteDeGravacao,
} from '../lib/gravacao';
import { TEXTOS_GRAVACAO as T } from '../lib/gravacao-textos';

/**
 * @param {{ ativo: boolean, chave: string, aoGravar: (arquivo: File) => void }} opcoes
 *   `chave` (a conversa) e `ativo: false` cancelam a gravação em curso.
 */
export function useGravadorDeAudio({ ativo, chave, aoGravar }) {
  const [gravacao, despachar] = useReducer(reduzirGravacao, ESTADO_INICIAL_DA_GRAVACAO);
  const [anuncio, setAnuncio] = useState('');
  const sessao = useRef(null);
  const aoGravarRef = useRef(aoGravar);

  useEffect(() => {
    aoGravarRef.current = aoGravar;
  });

  const liberar = useCallback(() => {
    const atual = sessao.current;

    sessao.current = null;

    if (!atual) {
      return;
    }

    clearInterval(atual.cronometro);
    atual.cancelada = true;

    if (atual.gravador && atual.gravador.state !== 'inactive') {
      try {
        atual.gravador.stop();
      } catch {
        // Já parado.
      }
    }

    atual.stream?.getTracks().forEach((faixa) => faixa.stop());
  }, []);

  const parar = useCallback(() => {
    const atual = sessao.current;

    if (atual?.gravador && atual.gravador.state === 'recording') {
      clearInterval(atual.cronometro);
      atual.gravador.stop();
    }
  }, []);

  const cancelar = useCallback(() => {
    if (!sessao.current) {
      despachar({ tipo: EVENTOS.CANCELAR });

      return;
    }

    liberar();
    despachar({ tipo: EVENTOS.CANCELAR });
    setAnuncio(T.cancelou);
  }, [liberar]);

  const iniciar = useCallback(async () => {
    if (sessao.current) {
      return;
    }

    const suporte = suporteDeGravacao(globalThis.navigator, globalThis.MediaRecorder);

    despachar({ tipo: EVENTOS.INICIAR });

    if (!suporte.ok) {
      despachar({ tipo: EVENTOS.FALHAR, motivo: suporte.motivo });

      return;
    }

    const atual = { cancelada: false, stream: null, gravador: null, cronometro: null };

    sessao.current = atual;

    let stream;

    try {
      // A conversão não mexe nos canais, e a Meta documenta OGG/Opus só mono: pede mono já na captura.
      stream = await globalThis.navigator.mediaDevices.getUserMedia({
        audio: precisaConverter(suporte.mime) ? { channelCount: 1 } : true,
      });
    } catch (erro) {
      if (sessao.current === atual) {
        sessao.current = null;
        despachar({ tipo: EVENTOS.FALHAR, motivo: motivoDoErroDoNavegador(erro) });
      }

      return;
    }

    // Cancelou (ou trocou de conversa) enquanto a permissão estava aberta: solta o microfone.
    if (atual.cancelada || sessao.current !== atual) {
      stream.getTracks().forEach((faixa) => faixa.stop());

      return;
    }

    try {
      const pedacos = [];
      const gravador = new globalThis.MediaRecorder(stream, { mimeType: suporte.mime });
      const inicio = Date.now();

      atual.stream = stream;
      atual.gravador = gravador;

      gravador.ondataavailable = (evento) => {
        if (evento.data?.size > 0) {
          pedacos.push(evento.data);
        }
      };

      gravador.onerror = () => {
        if (sessao.current === atual) {
          liberar();
          despachar({ tipo: EVENTOS.FALHAR, motivo: ERROS.FALHOU });
        }
      };

      gravador.onstop = async () => {
        const segundos = segundosDecorridos(inicio, Date.now());
        const mime = normalizarMime(gravador.mimeType || suporte.mime);
        const blob = new Blob(pedacos, { type: mime });

        clearInterval(atual.cronometro);
        stream.getTracks().forEach((faixa) => faixa.stop());

        if (atual.cancelada) {
          return;
        }

        if (!duracaoValida(segundos, blob.size)) {
          sessao.current = null;
          despachar({ tipo: EVENTOS.FALHAR, motivo: ERROS.CURTA });

          return;
        }

        let pronta = null;

        try {
          pronta = await prepararGravacao(blob);
        } catch {
          // Sem conversão não há o que enviar: cai no aviso de formato.
        }

        // Cancelou (ou trocou de conversa) durante a conversão.
        if (atual.cancelada) {
          return;
        }

        sessao.current = null;

        if (!pronta) {
          despachar({ tipo: EVENTOS.FALHAR, motivo: ERROS.SEM_FORMATO });

          return;
        }

        despachar({ tipo: EVENTOS.FINALIZAR });
        setAnuncio(segundos >= DURACAO_MAXIMA_S ? T.limiteAtingido(DURACAO_MAXIMA_S) : T.terminou);
        aoGravarRef.current(new File([pronta], nomeDaGravacao(pronta.type), { type: pronta.type }));
      };

      gravador.start();
      despachar({ tipo: EVENTOS.PERMITIDO });
      setAnuncio(T.iniciou);

      atual.cronometro = setInterval(() => {
        const segundos = segundosDecorridos(inicio, Date.now());

        despachar({ tipo: EVENTOS.TEMPO, segundos });

        if (atingiuOLimite(segundos)) {
          parar();
        }
      }, INTERVALO_DO_CRONOMETRO_MS);
    } catch (erro) {
      stream.getTracks().forEach((faixa) => faixa.stop());
      sessao.current = null;
      despachar({ tipo: EVENTOS.FALHAR, motivo: motivoDoErroDoNavegador(erro) });
    }
  }, [liberar, parar]);

  // Trocar de conversa, fechar a janela de 24 h ou desmontar: solta o microfone.
  useEffect(() => {
    if (!ativo) {
      cancelar();
    }

    return () => {
      liberar();
      despachar({ tipo: EVENTOS.CANCELAR });
    };
  }, [ativo, chave, cancelar, liberar]);

  return { ...gravacao, anuncio, iniciar, parar, cancelar };
}
