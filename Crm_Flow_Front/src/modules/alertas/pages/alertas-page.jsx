/**
 * @file Alertas da equipe (`/alertas`, Negócio M8.3), só o DONO: o assistente, a lista dos alertas
 * e o formulário, montados pelos tipos que o back diz que a empresa pode usar.
 */
import { useState } from 'react';
import { BellRing, Plus } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { FormSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { AssistenteCard } from '@/modules/crm/components/config-lembretes/assistente-card';
import { ReceberProposta } from '@/modules/crm/components/config-lembretes/receber-proposta';
import { useAssistenteConfiguracao } from '@/modules/crm/hooks/use-assistente-configuracao';
import { ALVO_ALERTAS, idDaProposta } from '@/modules/crm/lib/assistente-configuracao';
import { isAccessError } from '@/services/api';

import { AlertaDialog } from '../components/alerta-dialog';
import { LinhaDoAlerta } from '../components/linha-do-alerta';
import { PreviaDoAlerta } from '../components/previa-do-alerta';
import { useAlertas, useEditarAlerta, useExcluirAlerta } from '../hooks/use-alertas';
import { alertasEmOrdem, podeEditarAlertas, tituloDoAlerta } from '../lib/alertas';
import { alertasKeys } from '../query-keys';

function ConteudoDosAlertas({ config, podeEditar, onReler }) {
  const { limite, tipos, alertas } = config;
  const alternar = useEditarAlerta();
  const excluir = useExcluirAlerta();
  // `undefined` = fechado; `null` = novo; objeto = editando.
  const [emEdicao, setEmEdicao] = useState(undefined);
  const [aExcluir, setAExcluir] = useState(null);
  const [aviso, setAviso] = useState(null);
  // Proposta do assistente aberta no formulário ("Ajustar").
  const [sugestao, setSugestao] = useState(null);
  const assistente = useAssistenteConfiguracao({
    alvo: ALVO_ALERTAS,
    chaveDosDados: alertasKeys.lista(),
    onAviso: setAviso,
    onSalvo: (_alerta, { acao }) =>
      setAviso(acao === 'alterar' ? 'Alerta salvo.' : 'Alerta criado.'),
  });
  const cheio = alertas.length >= limite;
  const tipoDe = (alerta) => tipos.find(({ tipo }) => tipo === alerta.tipo);

  function abrir(acao) {
    setAviso(null);
    alternar.reset();
    acao();
  }

  function ajustar(proposta) {
    const id = idDaProposta(proposta);
    const alerta = id ? alertas.find((item) => item.id === id) : null;

    if (alerta === undefined) {
      setAviso('Este alerta não existe mais. Comece uma conversa nova.');
      onReler();

      return;
    }

    abrir(() => {
      setSugestao(proposta);
      setEmEdicao(alerta);
    });
  }

  function aoSalvar(texto) {
    if (!texto) {
      return;
    }

    setAviso(texto);

    // Salvo pelo formulário: a conversa que gerou a proposta acabou.
    if (sugestao) {
      assistente.recomecar();
    }
  }

  function alternarAlerta(alerta, ativo) {
    setAviso(null);

    alternar.mutate(
      { id: alerta.id, parcial: { ativo } },
      {
        onSuccess: () =>
          setAviso(`${tituloDoAlerta(alerta, tipoDe(alerta))}: ${ativo ? 'ligado' : 'desligado'}.`),
      },
    );
  }

  if (tipos.length === 0) {
    return (
      <EmptyState
        description="Os alertas aparecem aqui conforme os módulos e recursos da sua conta."
        icon={BellRing}
        title="Nenhum alerta disponível"
      />
    );
  }

  return (
    <div className="grid gap-4">
      <ReceberProposta alvo={ALVO_ALERTAS} onProposta={ajustar} />
      {assistente.visivel && (
        <div data-tour="alertas-assistente">
          <AssistenteCard
            assistente={assistente}
            descricao="O assistente monta o alerta e mostra a prévia. Nada é salvo antes de você confirmar."
            exemplo="Ex.: me avise por e-mail quando uma tarefa atrasar"
            onAjustar={ajustar}
            renderPrevia={(proposta) => <PreviaDoAlerta proposta={proposta} />}
          />
        </div>
      )}

      <Card data-tour="alertas-lista">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-1">
              <CardTitle>Seus alertas</CardTitle>
              <CardDescription>
                {alertas.length} de {limite} alertas. Os marcados como “Padrão” podem ser
                desligados, mas não excluídos.
              </CardDescription>
            </div>
            {podeEditar && (
              <Button
                disabled={cheio}
                onClick={() => abrir(() => setEmEdicao(null))}
                size="sm"
                type="button"
              >
                <Plus aria-hidden="true" />
                Novo alerta
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="grid gap-3">
          {podeEditar && cheio && (
            <p className="text-sm text-muted-foreground">
              Você chegou ao limite de {limite} alertas. Exclua um que não seja padrão para criar
              outro.
            </p>
          )}
          <ApiErrorAlert
            error={alternar.error}
            id="alertas-alternar-erro"
            title="Não foi possível mudar o alerta"
          />
          <ul
            aria-label="Alertas"
            className="divide-y divide-border/60 rounded-xl border border-border/80 bg-surface/40 px-3.5"
          >
            {alertasEmOrdem(alertas, tipos).map((alerta) => (
              <LinhaDoAlerta
                alerta={alerta}
                key={alerta.id}
                ocupado={alternar.isPending && alternar.variables?.id === alerta.id}
                onAlternar={(ativo) => alternarAlerta(alerta, ativo)}
                onEditar={() => abrir(() => setEmEdicao(alerta))}
                onExcluir={() => abrir(() => setAExcluir(alerta))}
                podeEditar={podeEditar}
                tipo={tipoDe(alerta)}
              />
            ))}
          </ul>
        </CardContent>
      </Card>

      <AlertaDialog
        alerta={emEdicao}
        onOpenChange={(aberto) => {
          if (!aberto) {
            setEmEdicao(undefined);
            setSugestao(null);
          }
        }}
        onSalvo={aoSalvar}
        sugestao={sugestao}
        tipos={tipos}
      />
      {aExcluir && (
        <ConfirmationDialog
          description={`“${tituloDoAlerta(aExcluir, tipoDe(aExcluir))}” deixa de avisar a equipe.`}
          onClose={() => setAExcluir(null)}
          onConfirm={async () => {
            await excluir.mutateAsync(aExcluir.id);
            setAviso('Alerta excluído.');
          }}
          title="Excluir alerta?"
        />
      )}
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
    </div>
  );
}

export default function AlertasPage() {
  const { user } = useAuth();
  const alertasQuery = useAlertas();

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-2">
      <PageHeader
        description="Avisos para a sua equipe sobre o que precisa de atenção: no sino, por e-mail ou no resumo diário. Seus clientes não recebem nada."
        eyebrow="Equipe"
        title="Alertas"
      />
      {alertasQuery.data ? (
        <ConteudoDosAlertas
          config={alertasQuery.data}
          onReler={() => alertasQuery.refetch()}
          podeEditar={podeEditarAlertas(user)}
        />
      ) : isAccessError(alertasQuery.error) ? (
        <AcessoIndisponivel error={alertasQuery.error} />
      ) : alertasQuery.error ? (
        <ApiErrorAlert
          error={alertasQuery.error}
          id="alertas-carregar-erro"
          title="Não foi possível carregar os alertas"
        />
      ) : (
        <FormSkeleton fields={5} label="Carregando alertas…" />
      )}
    </div>
  );
}
