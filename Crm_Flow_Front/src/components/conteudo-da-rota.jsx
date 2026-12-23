/**
 * @file Área da tela dentro de uma casca (tenant ou master). No clique, troca a tela atual pelo
 * esqueleto da próxima; se a próxima abre por cima da atual, mostra só uma barra no topo.
 */
import { useLocation } from 'react-router-dom';

import { ScreenErrorBoundary } from '@/components/screen-error-boundary';
import { EsqueletoDaTela } from '@/components/tela';
import { useDestino } from '@/hooks/use-destino';
import { telaDoEndereco } from '@/lib/telas';

export function ConteudoDaRota({ children }) {
  const atual = useLocation();
  const destino = useDestino();
  const proxima = telaDoEndereco(destino);
  const trocando = proxima !== null && proxima !== telaDoEndereco(atual);
  const abrindoPorCima = !trocando && destino.pathname !== atual.pathname;

  return (
    <>
      {abrindoPorCima && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden"
          data-navegando
        >
          <div className="flow-loading-bar-indicator h-full w-2/5 bg-primary" />
        </div>
      )}
      {trocando && <EsqueletoDaTela tela={proxima} />}
      {/* A tela atual sai do caminho sem desmontar: desmontá-la atrasaria a resposta. */}
      <div className={trocando ? 'hidden' : 'contents'}>
        <ScreenErrorBoundary resetKey={atual.pathname}>{children}</ScreenErrorBoundary>
      </div>
    </>
  );
}
