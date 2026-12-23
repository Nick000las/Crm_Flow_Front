/**
 * @file Área da tela dentro de uma casca (tenant ou master). No clique, troca a tela atual pelo
 * esqueleto da próxima; se a próxima abre por cima da atual, mostra só uma barra no topo.
 */
import { useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

import { useRevelarTela } from '@/components/motion/revelar-tela';
import { ScreenErrorBoundary } from '@/components/screen-error-boundary';
import { EsqueletoDaTela } from '@/components/tela';
import { useDestino } from '@/hooks/use-destino';
import { chaveDaTela } from '@/lib/chave-da-tela';
import { trocaDeTela } from '@/lib/telas';

export function ConteudoDaRota({ children }) {
  const atual = useLocation();
  const destino = useDestino();
  const proxima = trocaDeTela(atual, destino);
  const trocando = proxima !== null;
  const abrindoPorCima = !trocando && destino.pathname !== atual.pathname;
  const chave = chaveDaTela(atual.pathname);
  const antes = useRef({ trocando, chave });
  const revelar = useRevelarTela();

  // Montagem demorada: a entrada do esqueleto já terminou, e o conteúdo surgiria de uma vez.
  useLayoutEffect(() => {
    const chegou = antes.current.trocando && !trocando && antes.current.chave !== chave;

    antes.current = { trocando, chave };

    if (chegou) {
      revelar();
    }
  }, [trocando, chave, revelar]);

  return (
    <>
      {abrindoPorCima && (
        <div
          aria-hidden="true"
          className="flow-aparece fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden"
          data-navegando
        >
          <div className="flow-loading-bar-indicator h-full w-2/5 bg-primary" />
        </div>
      )}
      {proxima && <EsqueletoDaTela tela={proxima} />}
      {/* A tela atual sai do caminho sem desmontar: desmontá-la atrasaria a resposta. */}
      <div className={trocando ? 'hidden' : 'contents'}>
        <ScreenErrorBoundary resetKey={atual.pathname}>{children}</ScreenErrorBoundary>
      </div>
    </>
  );
}
