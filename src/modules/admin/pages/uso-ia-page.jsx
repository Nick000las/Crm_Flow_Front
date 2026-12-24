/**
 * @file Painel master de uso mensal de IA por empresa (`/admin/uso-ia`), com filtro por mês e
 * edição do teto mensal via `TetoIaDialog`.
 */
import { useId, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { AsyncContent, TableSkeleton } from '@/components/loading-skeletons';
import { LoadingState } from '@/components/loading-state';
import { Recolhivel } from '@/components/motion/recolhivel';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { ehMes } from '@/lib/mes';
import { Surge } from '@/modules/crm/components/surge';

import { TetoIaDialog } from '../components/teto-ia-dialog';
import { UsoIaTable } from '../components/uso-ia-table';
import { useUsoIaAdmin } from '../hooks/use-uso-ia-admin';
import { MODELO_USO_DE_IA } from '../lib/modelos-de-tabela';
import { TEXTOS_USO_IA_ADMIN as T } from '../lib/uso-ia-textos';

const ERRO_ID = 'admin-uso-ia-error';

/** Sem `?mes=`, a API devolve o mês atual: o campo mostra esse mês em vez de ficar vazio. */
function mesAtual() {
  const hoje = new Date();

  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
}

export default function UsoIaAdminPage() {
  const { authApi } = useAdminAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const param = searchParams.get('mes');
  const mes = ehMes(param) ? param : null;
  const { itens, carregando, atualizando, erro, recarregar } = useUsoIaAdmin(authApi, mes);
  const [editando, setEditando] = useState(null);
  const [aviso, setAviso] = useState('');
  const campoId = useId();

  function trocarMes(valor) {
    if (!ehMes(valor)) {
      return;
    }

    setSearchParams(
      (atual) => {
        const proximo = new URLSearchParams(atual);

        proximo.set('mes', valor);

        return proximo;
      },
      { replace: true },
    );
  }

  function aoSalvar() {
    setAviso(T.salvo);
    recarregar();
  }

  const acaoAtualizar = (
    <Button
      disabled={carregando || atualizando}
      loading={atualizando}
      loadingText="Atualizando…"
      onClick={recarregar}
      size="sm"
      type="button"
      variant="outline"
    >
      <RefreshCw aria-hidden="true" className="size-3.5" />
      Atualizar
    </Button>
  );

  const acoesCabecalho = (
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
      <div className="flex w-full items-center gap-1.5 sm:w-auto" data-tour="admin-ai-usage-filter">
        <Label className="sr-only" htmlFor={campoId}>
          {T.rotuloMes}
        </Label>
        <Input
          className="w-full tabular-nums sm:w-44"
          id={campoId}
          onChange={(event) => trocarMes(event.target.value)}
          size="sm"
          type="month"
          value={mes ?? mesAtual()}
        />
      </div>
      {acaoAtualizar}
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-tabela">
      <PageHeader actions={acoesCabecalho} description={T.subtitulo} title={T.titulo} />

      <Recolhivel aberto={Boolean(aviso)}>
        <div className="pb-4">
          <p className="rounded-lg border border-border bg-surface px-3 py-2 text-sm" role="status">
            {aviso}
          </p>
        </div>
      </Recolhivel>

      <AsyncContent
        loading={carregando}
        skeleton={<TableSkeleton label={T.carregando} modelo={MODELO_USO_DE_IA} rows={5} />}
      >
        {erro && !itens ? (
          <ApiErrorAlert error={erro} id={ERRO_ID} />
        ) : itens ? (
          <div aria-busy={atualizando} className="grid gap-4" data-tour="admin-ai-usage-table">
            <Surge primeiro visivel={Boolean(erro)}>
              <ApiErrorAlert error={erro} id={ERRO_ID} />
            </Surge>
            {atualizando && <LoadingState somenteLeitor label="Atualizando uso de IA…" />}
            <UsoIaTable
              itens={itens}
              onEditar={(item) => {
                setAviso('');
                setEditando(item);
              }}
            />
          </div>
        ) : null}
      </AsyncContent>

      <TetoIaDialog
        adminApi={authApi}
        item={editando}
        onOpenChange={(aberto) => {
          if (!aberto) {
            setEditando(null);
          }
        }}
        onSalvo={aoSalvar}
      />
    </div>
  );
}
