/**
 * @file Página do guia de configuração do DONO (M3): itens calculados pelo back, "Ir" para a tela
 * de cada item com destaque, e dispensa só com os obrigatórios feitos.
 */
import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, PartyPopper, RefreshCw } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ChecklistDoGuia } from '@/components/checklist-do-guia';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { FormSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { modulosVisiveis } from '@/lib/modules-registry';
import {
  ehObrigatoriosPendentes,
  itemDoGuia,
  mostrarGuia,
  pendentesDoErro,
} from '@/lib/onboarding';
import { toApiError } from '@/services/api-error';

import { dispensarGuia } from '../api/onboarding.api';
import { guiaKeys, useGuia } from '../hooks/use-guia';

function paginaVisivel(modules, pagina) {
  if (!pagina) {
    return false;
  }

  const [moduleKey, pageKey] = pagina;

  return Boolean(
    modules.find((entry) => entry.key === moduleKey)?.pages.some((page) => page.key === pageKey),
  );
}

export default function GuiaPage() {
  const { user, authApi, recarregarUsuario } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const guia = useGuia();
  const modules = useMemo(() => modulosVisiveis(user), [user]);
  const [confirmando, setConfirmando] = useState(false);
  const [erroDispensa, setErroDispensa] = useState(null);
  const destacar = useMemo(() => pendentesDoErro(erroDispensa), [erroDispensa]);

  if (!mostrarGuia(user)) {
    return <Navigate replace to="/dashboard" />;
  }

  const dados = guia.data;
  const pendentesObrigatorios = Array.isArray(dados?.obrigatoriosPendentes)
    ? dados.obrigatoriosPendentes
    : [];

  async function dispensar() {
    setErroDispensa(null);

    try {
      const atualizado = await dispensarGuia(authApi);

      queryClient.setQueryData(guiaKeys.guia, atualizado);
      // O resumo do `/me` atualiza na hora; com `oculto`, a guarda leva ao Dashboard.
      await recarregarUsuario();
    } catch (error) {
      const apiError = toApiError(error);

      setErroDispensa(apiError);

      // 409: os itens de `details.pendentes` ficam destacados e a lista volta atualizada.
      if (ehObrigatoriosPendentes(apiError)) {
        guia.refetch();
      }
    }

    return true;
  }

  function renderAcao(item) {
    if (item.estado !== 'pendente') {
      return null;
    }

    const info = itemDoGuia(item.chave);

    if (!info.rota) {
      return (
        <span className="max-w-56 text-xs text-muted-foreground">
          Peça ao suporte do Matiz para incluir outra pessoa.
        </span>
      );
    }

    if (!paginaVisivel(modules, info.pagina)) {
      return <span className="text-xs text-muted-foreground">Tela não liberada na sua conta</span>;
    }

    return (
      <Button
        aria-label={`Ir: ${info.rotulo}`}
        onClick={() => navigate(info.rota, { state: { guia: item.chave } })}
        size="sm"
        type="button"
        variant="outline"
      >
        Ir
        <ArrowRight aria-hidden="true" />
      </Button>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <PageHeader
        description="Siga os passos para deixar a conta pronta. Cada item se marca sozinho quando você conclui a configuração na tela dele."
        title="Guia de configuração"
        actions={
          <Button
            disabled={guia.isFetching}
            onClick={() => guia.refetch()}
            size="sm"
            type="button"
            variant="ghost"
          >
            <RefreshCw
              aria-hidden="true"
              className={guia.isFetching ? 'animate-spin' : undefined}
            />
            Atualizar
          </Button>
        }
      />

      {guia.isPending ? (
        <FormSkeleton fields={6} label="Carregando o guia…" />
      ) : guia.isError && !dados ? (
        <div className="grid gap-3">
          <ApiErrorAlert error={guia.error} id="guia-erro" />
          <div>
            <Button onClick={() => guia.refetch()} type="button" variant="outline">
              Tentar de novo
            </Button>
          </div>
        </div>
      ) : (
        <>
          {dados.score >= 100 && (
            <Alert icon={PartyPopper} variant="success">
              <div className="grid gap-0.5 text-sm">
                <p className="font-medium">Tudo pronto</p>
                <p>A conta está configurada. Você já pode dispensar o guia.</p>
              </div>
            </Alert>
          )}

          <ChecklistDoGuia destacar={destacar} guia={dados} renderAcao={renderAcao} />

          {erroDispensa && (
            <ApiErrorAlert
              error={erroDispensa}
              id="guia-dispensa-erro"
              title="Não foi possível dispensar o guia"
            />
          )}

          <div className="flex flex-wrap items-center justify-end gap-3">
            {!dados.podeDispensar && pendentesObrigatorios.length > 0 && (
              <p className="text-xs text-muted-foreground" id="guia-dispensar-dica">
                Para dispensar, conclua:{' '}
                {pendentesObrigatorios.map((chave) => itemDoGuia(chave).rotulo).join(', ')}.
              </p>
            )}
            <Button
              aria-describedby={dados.podeDispensar ? undefined : 'guia-dispensar-dica'}
              disabled={!dados.podeDispensar}
              onClick={() => setConfirmando(true)}
              type="button"
              variant={dados.score >= 100 ? 'default' : 'outline'}
            >
              Dispensar guia
            </Button>
          </div>
        </>
      )}

      {confirmando && (
        <ConfirmationDialog
          confirmLabel="Dispensar guia"
          description="O guia some do menu e não volta a aparecer. A conclusão fica registrada com o score de agora."
          onClose={() => setConfirmando(false)}
          onConfirm={dispensar}
          pendingLabel="Dispensando…"
          title="Dispensar o guia de configuração?"
        />
      )}
    </div>
  );
}
