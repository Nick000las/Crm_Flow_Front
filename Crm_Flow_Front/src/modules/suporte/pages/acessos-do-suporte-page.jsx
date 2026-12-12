/**
 * @file "Acessos do suporte" do DONO (`/acessos-suporte`, M4): pedidos do suporte da Matiz para
 * entrar na conta, com aprovar (reduzindo), recusar, revogar e a trilha do que foi feito.
 */
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { LifeBuoy, RefreshCw } from 'lucide-react';
import { Navigate } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CartaoDoPedidoDeAcesso } from '@/components/cartao-do-pedido-de-acesso';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { FormSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { TrilhaDoSuporteDialog } from '@/components/trilha-do-suporte-dialog';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { podeVerAcessosDoSuporte } from '@/lib/impersonacao';
import { toApiError } from '@/services/api-error';

import {
  aprovarPedidoDeAcesso,
  caminhoDaTrilha,
  recusarPedidoDeAcesso,
  revogarPedidoDeAcesso,
} from '../api/suporte.api';
import { AprovarAcessoDialog } from '../components/aprovar-acesso-dialog';
import { suporteKeys, usePedidosDeAcesso } from '../hooks/use-pedidos-de-acesso';

const AVISO_CONFLITO = 'Este pedido mudou enquanto você respondia. Confira a lista atualizada.';

export default function AcessosDoSuportePage() {
  const { user, authApi } = useAuth();
  const queryClient = useQueryClient();
  const pedidos = usePedidosDeAcesso();
  const [aprovando, setAprovando] = useState(null);
  const [confirmando, setConfirmando] = useState(null);
  const [trilha, setTrilha] = useState(null);
  const [aviso, setAviso] = useState('');

  if (!podeVerAcessosDoSuporte(user)) {
    return <Navigate replace to="/dashboard" />;
  }

  const lista = Array.isArray(pedidos.data) ? pedidos.data : [];

  function atualizarNaLista(atualizado) {
    queryClient.setQueryData(suporteKeys.pedidos, (atuais) =>
      Array.isArray(atuais)
        ? atuais.map((item) => (item.id === atualizado?.id ? atualizado : item))
        : atuais,
    );

    queryClient.invalidateQueries({ queryKey: suporteKeys.pedidos });
  }

  /** 409: o pedido já não está no estado da tela; relê e avisa. */
  function tratarConflito(error) {
    const apiError = toApiError(error);

    if (apiError.code === 'RESOURCE_CONFLICT') {
      setAviso(AVISO_CONFLITO);
      queryClient.invalidateQueries({ queryKey: suporteKeys.pedidos });

      return true;
    }

    return false;
  }

  async function aprovar(corpo) {
    try {
      atualizarNaLista(await aprovarPedidoDeAcesso(authApi, aprovando.id, corpo));
      setAprovando(null);
      setAviso('Acesso aprovado. O suporte já pode entrar na conta.');
    } catch (error) {
      if (tratarConflito(error)) {
        setAprovando(null);

        return;
      }

      throw toApiError(error);
    }
  }

  async function confirmarAcao() {
    const { pedido, acao } = confirmando;

    try {
      const atualizado =
        acao === 'recusar'
          ? await recusarPedidoDeAcesso(authApi, pedido.id)
          : await revogarPedidoDeAcesso(authApi, pedido.id);

      atualizarNaLista(atualizado);
      setAviso(acao === 'recusar' ? 'Pedido recusado.' : 'Acesso revogado.');

      return true;
    } catch (error) {
      if (tratarConflito(error)) {
        return true;
      }

      throw toApiError(error);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <PageHeader
        actions={
          <Button
            disabled={pedidos.isFetching}
            onClick={() => pedidos.refetch()}
            size="sm"
            type="button"
            variant="ghost"
          >
            <RefreshCw
              aria-hidden="true"
              className={pedidos.isFetching ? 'animate-spin' : undefined}
            />
            Atualizar
          </Button>
        }
        description="O suporte da Matiz só entra na sua conta com a sua aprovação, pelo tempo que você permitir. Tudo o que ele fizer fica registrado aqui."
        title="Acessos do suporte"
      />

      {pedidos.isPending ? (
        <FormSkeleton fields={4} label="Carregando os pedidos…" />
      ) : pedidos.isError && lista.length === 0 ? (
        <ApiErrorAlert error={pedidos.error} id="acessos-suporte-erro" />
      ) : lista.length === 0 ? (
        <EmptyState
          description="Quando o suporte pedir para entrar na conta, o pedido aparece aqui e no sino."
          icon={LifeBuoy}
          title="O suporte nunca pediu acesso"
        />
      ) : (
        <div className="grid gap-3">
          {lista.map((pedido) => (
            <CartaoDoPedidoDeAcesso key={pedido.id} pedido={pedido}>
              <Button
                onClick={() => setTrilha(caminhoDaTrilha(pedido.id))}
                size="sm"
                type="button"
                variant="ghost"
              >
                Ver o que o suporte fez
              </Button>
              {pedido.estado === 'pendente' && (
                <>
                  <Button
                    onClick={() => setConfirmando({ pedido, acao: 'recusar' })}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Recusar
                  </Button>
                  <Button onClick={() => setAprovando(pedido)} size="sm" type="button">
                    Aprovar
                  </Button>
                </>
              )}
              {pedido.estado === 'aprovada' && (
                <Button
                  onClick={() => setConfirmando({ pedido, acao: 'revogar' })}
                  size="sm"
                  type="button"
                  variant="destructive"
                >
                  Revogar
                </Button>
              )}
            </CartaoDoPedidoDeAcesso>
          ))}
        </div>
      )}

      <AprovarAcessoDialog
        onAprovar={aprovar}
        onClose={() => setAprovando(null)}
        pedido={aprovando}
      />

      {confirmando && (
        <ConfirmationDialog
          confirmLabel={confirmando.acao === 'recusar' ? 'Recusar pedido' : 'Revogar acesso'}
          description={
            confirmando.acao === 'recusar'
              ? 'O suporte não vai entrar na conta. Ele pode fazer um novo pedido se precisar.'
              : 'O acesso é cortado na hora: a próxima ação do suporte já é recusada.'
          }
          onClose={() => setConfirmando(null)}
          onConfirm={confirmarAcao}
          pendingLabel={confirmando.acao === 'recusar' ? 'Recusando…' : 'Revogando…'}
          title={
            confirmando.acao === 'recusar' ? 'Recusar o pedido?' : 'Revogar o acesso do suporte?'
          }
        />
      )}

      <TrilhaDoSuporteDialog api={authApi} onClose={() => setTrilha(null)} path={trilha} />
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </div>
  );
}
