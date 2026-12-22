/**
 * @file Faixa do rascunho dos gatilhos de etapa: carregar, publicar (com avisos) e descartar.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';

import {
  useDescartarRascunhoDosGatilhos,
  usePublicarGatilhos,
  useRascunhoDosGatilhos,
} from '../../hooks/use-gatilhos-de-etapa';
import { lerErroDoFluxo } from '../../lib/fluxo-da-rotina';
import { TEXTOS_FLUXO as T } from '../../lib/fluxo-da-rotina-textos';
import { caminhoDaSecaoAtendimento } from '../../lib/secoes-configuracoes';

/**
 * @param {{ onCarregar: (rascunho: object) => void, onPublicado: () => void,
 *   onRevisao: (revisao: number) => void }} props
 */
export function RascunhoDasEtapas({ onCarregar, onPublicado, onRevisao }) {
  const { data: rascunho } = useRascunhoDosGatilhos();
  const publicar = usePublicarGatilhos();
  const descartar = useDescartarRascunhoDosGatilhos();
  const [confirmacao, setConfirmacao] = useState(null);
  const [erro, setErro] = useState(null);
  const revisao = rascunho?.revisao ?? 0;

  useEffect(() => {
    onRevisao(revisao);
  }, [revisao, onRevisao]);

  if (!rascunho) {
    return null;
  }

  async function confirmarPublicacao() {
    setErro(null);

    try {
      await publicar.mutateAsync({ revisao, confirmarAvisos: confirmacao.avisos.length > 0 });
    } catch (error) {
      const lido = lerErroDoFluxo(error);

      if (lido.codigo === 'AVISOS_NAO_CONFIRMADOS') {
        const avisos = lido.avisos.length ? lido.avisos : [{ mensagem: lido.mensagem }];

        setConfirmacao({ tipo: 'publicar', avisos });

        return false;
      }

      setErro(
        [lido.mensagem, ...lido.bloqueios.map((item) => item.mensagem), ...lido.campos].join(' '),
      );

      return true;
    }

    onPublicado();

    return true;
  }

  const avisos = confirmacao?.avisos ?? [];

  return (
    <Alert variant="info">
      <div className="grid gap-2 text-sm">
        <p>{T.gatilhosRascunho}</p>
        {rascunho.desatualizado && <p>{T.gatilhosDesatualizado}</p>}
        {erro && <p role="alert">{erro}</p>}
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => onCarregar(rascunho)} size="sm" type="button" variant="outline">
            {T.gatilhosCarregar}
          </Button>
          <Button
            disabled={rascunho.desatualizado}
            onClick={() => setConfirmacao({ tipo: 'publicar', avisos: [] })}
            size="sm"
            type="button"
          >
            {T.gatilhosPublicar}
          </Button>
          <Button
            onClick={() => setConfirmacao({ tipo: 'descartar' })}
            size="sm"
            type="button"
            variant="destructive"
          >
            {T.descartar}
          </Button>
          <Link
            className={buttonVariants({ size: 'sm', variant: 'ghost' })}
            to={caminhoDaSecaoAtendimento('testes')}
          >
            {T.irParaTestes}
          </Link>
        </div>
      </div>
      <ModalPresence>
        {confirmacao?.tipo === 'publicar' && (
          <ConfirmationDialog
            confirmLabel={avisos.length ? T.publicarMesmoAssim : T.publicarConfirmar}
            description={[
              T.gatilhosPublicarDescricao,
              avisos.length ? T.publicarAvisos(avisos.map((a) => a.mensagem)) : '',
            ]
              .join(' ')
              .trim()}
            key={avisos.length}
            onClose={() => setConfirmacao(null)}
            onConfirm={confirmarPublicacao}
            pendingLabel={T.publicando}
            title={T.gatilhosPublicarTitulo}
          />
        )}
        {confirmacao?.tipo === 'descartar' && (
          <ConfirmationDialog
            confirmLabel={T.descartar}
            description={T.gatilhosDescartarDescricao}
            onClose={() => setConfirmacao(null)}
            onConfirm={() => descartar.mutateAsync()}
            pendingLabel={T.descartando}
            title={T.descartarTitulo}
          />
        )}
      </ModalPresence>
    </Alert>
  );
}
