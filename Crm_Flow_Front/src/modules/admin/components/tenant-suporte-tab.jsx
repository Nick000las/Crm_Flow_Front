/**
 * @file Aba "Suporte" do tenant no painel (M4): pedidos de acesso à conta, com pedir, cancelar,
 * abrir a conta numa aba isolada, encerrar e a trilha. Relê a cada 15 s com pedido pendente.
 */
import { useEffect, useState } from 'react';
import { ExternalLink, LifeBuoy, Plus } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CartaoDoPedidoDeAcesso } from '@/components/cartao-do-pedido-de-acesso';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { FormSkeleton } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { TrilhaDoSuporteDialog } from '@/components/trilha-do-suporte-dialog';
import { Button } from '@/components/ui/button';
import { urlDaAbaDeSuporte } from '@/lib/aba-de-suporte';
import { CODIGOS_IMPERSONACAO, estadoDoPedido } from '@/lib/impersonacao';
import { toApiError } from '@/services/api-error';

import { useAdminLista } from '../hooks/use-admin-lista';
import { modulosPediveisNaEmpresa } from '../lib/modulos';
import { PedirAcessoDialog } from './pedir-acesso-dialog';

const INTERVALO_PENDENTE_MS = 15_000;

const doPedido = (id, acao) => `/admin/impersonacoes/${encodeURIComponent(id)}/${acao}`;

/** @param {{ adminApi: { get: Function, post: Function }, tenantId: string, subdomain: string }} props */
export function TenantSuporteTab({ adminApi, tenantId, subdomain }) {
  const { itens, carregando, erro, recarregar } = useAdminLista(
    adminApi,
    `/admin/tenants/${encodeURIComponent(tenantId)}/impersonacoes`,
  );
  const [pedindo, setPedindo] = useState(false);
  const [confirmando, setConfirmando] = useState(null);
  const [trilha, setTrilha] = useState(null);
  const [aviso, setAviso] = useState('');
  const temPendente = itens.some((item) => item.estado === 'pendente');
  const emAndamento = itens.some(
    (item) => item.estado === 'pendente' || item.estado === 'aprovada',
  );

  // Acompanha a resposta do DONO sem recarregar a página.
  useEffect(() => {
    if (!temPendente) {
      return undefined;
    }

    const timer = window.setInterval(recarregar, INTERVALO_PENDENTE_MS);

    return () => window.clearInterval(timer);
  }, [recarregar, temPendente]);

  async function confirmarAcao() {
    const { pedido, acao } = confirmando;

    try {
      await adminApi.post(doPedido(pedido.id, acao));
      setAviso(acao === 'cancelar' ? 'Pedido cancelado.' : 'Sessão de suporte encerrada.');
    } catch (error) {
      const apiError = toApiError(error);

      if (apiError.code !== 'RESOURCE_CONFLICT') {
        throw apiError;
      }

      setAviso('O pedido mudou de estado. A lista foi atualizada.');
    }

    recarregar();

    return true;
  }

  /** Confere o estado antes: um pedido que deixou de estar aprovado não abre a aba. */
  async function abrirConta(pedido) {
    try {
      const atual = await adminApi.get(`/admin/impersonacoes/${encodeURIComponent(pedido.id)}`);

      if (atual?.estado !== 'aprovada') {
        setAviso(`O pedido está ${estadoDoPedido(atual?.estado).rotulo.toLowerCase()}.`);
        recarregar();

        return;
      }
    } catch (error) {
      const apiError = toApiError(error);

      setAviso(
        apiError.code === CODIGOS_IMPERSONACAO.NAO_APROVADA
          ? 'O pedido não está aprovado.'
          : apiError.message,
      );

      return;
    }

    window.open(urlDaAbaDeSuporte(pedido.id), '_blank', 'noopener');
  }

  return (
    <div className="grid max-w-3xl gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          O acesso só vale depois que o DONO aprova, pelo tempo que ele permitir. A conta abre numa
          aba separada, sem mexer na sua sessão do painel.
        </p>
        <Button disabled={emAndamento} onClick={() => setPedindo(true)} type="button">
          <Plus aria-hidden="true" />
          Pedir acesso
        </Button>
      </div>

      {carregando ? (
        <FormSkeleton fields={3} label="Carregando pedidos de acesso…" />
      ) : erro && itens.length === 0 ? (
        <ApiErrorAlert error={erro} id="admin-tenant-suporte-erro" />
      ) : itens.length === 0 ? (
        <EmptyState
          description="Peça acesso para entrar na conta do cliente com a aprovação do DONO."
          icon={LifeBuoy}
          title="Nenhum pedido de acesso"
        />
      ) : (
        <div className="grid gap-3">
          {itens.map((pedido) => (
            <CartaoDoPedidoDeAcesso key={pedido.id} pedido={pedido}>
              <Button
                onClick={() => setTrilha(doPedido(pedido.id, 'acoes'))}
                size="sm"
                type="button"
                variant="ghost"
              >
                Trilha
              </Button>
              {pedido.estado === 'pendente' && (
                <Button
                  onClick={() => setConfirmando({ pedido, acao: 'cancelar' })}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Cancelar pedido
                </Button>
              )}
              {pedido.estado === 'aprovada' && (
                <>
                  <Button
                    onClick={() => setConfirmando({ pedido, acao: 'encerrar' })}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Encerrar
                  </Button>
                  <Button onClick={() => abrirConta(pedido)} size="sm" type="button">
                    <ExternalLink aria-hidden="true" />
                    Abrir conta
                  </Button>
                </>
              )}
            </CartaoDoPedidoDeAcesso>
          ))}
        </div>
      )}

      <PedirAcessoDialog
        adminApi={adminApi}
        onEmAndamento={() => {
          setAviso('Já existe um pedido em andamento para esta conta.');
          recarregar();
        }}
        onOpenChange={setPedindo}
        onPedido={() => {
          setAviso('Pedido enviado. O DONO foi avisado no sino.');
          recarregar();
        }}
        modulosPediveis={modulosPediveisNaEmpresa(subdomain)}
        open={pedindo}
        tenantId={tenantId}
      />

      {confirmando && (
        <ConfirmationDialog
          confirmLabel={confirmando.acao === 'cancelar' ? 'Cancelar pedido' : 'Encerrar sessão'}
          description={
            confirmando.acao === 'cancelar'
              ? 'O DONO não precisará mais responder. Para entrar depois, faça outro pedido.'
              : 'A sessão de suporte termina agora, inclusive em uma aba aberta.'
          }
          cancelLabel="Voltar"
          onClose={() => setConfirmando(null)}
          onConfirm={confirmarAcao}
          pendingLabel={confirmando.acao === 'cancelar' ? 'Cancelando…' : 'Encerrando…'}
          title={confirmando.acao === 'cancelar' ? 'Cancelar o pedido?' : 'Encerrar o acesso?'}
        />
      )}

      <TrilhaDoSuporteDialog api={adminApi} onClose={() => setTrilha(null)} path={trilha} />
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </div>
  );
}
