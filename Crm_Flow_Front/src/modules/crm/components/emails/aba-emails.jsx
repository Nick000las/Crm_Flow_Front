/**
 * @file Aba "E-mails" da ficha (Negócio M6.4, `crm.email`): o que o lead mandou e o que a empresa
 * escreveu, do mais novo para o mais antigo. Quem não vê o campo e-mail do lead recebe 403.
 */
import { useState } from 'react';
import { Mail, MailX, PenLine, TriangleAlert } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { LoadingState } from '@/components/loading-state';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { isAccessError, toApiError } from '@/services/api';

import { useConfigEmail, useEmailsDoLead } from '../../hooks/use-emails';
import { motivoSemEnvio, podeEnviarEmail, TAMANHO_EMAILS, TAMANHOS_EMAILS } from '../../lib/emails';
import { totalDePaginas } from '../../lib/url-state';
import { Paginacao } from '../paginacao';
import { EscreverDialog } from './escrever-dialog';
import { ItemEmail } from './item-email';

function Carregando() {
  return (
    <div aria-busy="true" className="grid gap-3">
      <LoadingState label="Carregando e-mails…" />
      {Array.from({ length: 3 }, (_, indice) => (
        <Skeleton className="h-28" key={indice} />
      ))}
    </div>
  );
}

function ErroDaAba({ error }) {
  if (isAccessError(error)) {
    return <AcessoIndisponivel error={error} />;
  }

  if (toApiError(error).code === 'FORBIDDEN') {
    return (
      <EmptyState
        description="O seu acesso não mostra o e-mail dos leads, então as mensagens também não aparecem."
        icon={MailX}
        title="E-mails não disponíveis para você"
      />
    );
  }

  return <ApiErrorAlert error={error} id="emails-do-lead-erro" />;
}

/** @param {{ leadId: string, emailDestacado?: string }} props `emailDestacado`: o do aviso do sino */
export function AbaEmails({ leadId, emailDestacado }) {
  const { user } = useAuth();
  const [paginacao, setPaginacao] = useState({ pagina: 1, tamanho: TAMANHO_EMAILS });
  // `null` = fechada; objeto = aberta (em branco, `responderA` ou `reenviar`).
  const [janela, setJanela] = useState(null);
  const [aviso, setAviso] = useState(null);
  const podeEnviar = podeEnviarEmail(user);
  const configQuery = useConfigEmail({ enabled: podeEnviar });
  const emailsQuery = useEmailsDoLead(leadId, paginacao);

  if (emailsQuery.error && !emailsQuery.data) {
    return <ErroDaAba error={emailsQuery.error} />;
  }

  if (emailsQuery.isPending) {
    return <Carregando />;
  }

  const lista = emailsQuery.data;
  const ultima = totalDePaginas(lista.total, paginacao.tamanho);

  // A lista encolheu com a última página aberta (lead mesclado, e-mails apagados).
  if (!emailsQuery.isPlaceholderData && paginacao.pagina > ultima) {
    setPaginacao({ ...paginacao, pagina: ultima });
  }

  const impedimento = podeEnviar ? motivoSemEnvio({ config: configQuery.data, lista }) : null;
  const escreve = podeEnviar && !impedimento;

  function abrir(opcoes) {
    setAviso(null);
    setJanela(opcoes);
  }

  return (
    <div className="grid gap-4">
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />

      {podeEnviar && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 text-sm break-words text-muted-foreground">
            {lista.destinatario ?? 'Sem e-mail'}
          </p>
          <Button
            disabled={!escreve || configQuery.isLoading}
            onClick={() => abrir({})}
            size="sm"
            type="button"
          >
            <PenLine aria-hidden="true" />
            Escrever e-mail
          </Button>
        </div>
      )}
      {impedimento && <Alert>{impedimento}</Alert>}
      {lista.optOutEmail && (
        <Alert icon={TriangleAlert} variant="warning">
          <p>Este lead pediu para não receber e-mails.</p>
        </Alert>
      )}
      <ApiErrorAlert
        error={emailsQuery.error}
        id="emails-do-lead-recarregar-erro"
        title="Não foi possível atualizar a lista"
      />

      {lista.total === 0 ? (
        <EmptyState
          description="O que o lead escrever para o endereço da empresa e o que você enviar por aqui aparecem nesta lista."
          icon={Mail}
          title="Nenhum e-mail ainda"
        />
      ) : (
        <ul
          aria-busy={emailsQuery.isPlaceholderData}
          aria-label="E-mails do lead"
          className="grid gap-3"
        >
          {lista.itens.map((email) => (
            <ItemEmail
              destacado={email.id === emailDestacado}
              email={email}
              key={email.id}
              onReenviar={escreve ? () => abrir({ reenviar: email }) : undefined}
              onResponder={escreve ? () => abrir({ responderA: email }) : undefined}
            />
          ))}
        </ul>
      )}

      {lista.total > TAMANHO_EMAILS && (
        <Paginacao
          onChange={(mudancas) => setPaginacao((atual) => ({ ...atual, ...mudancas }))}
          pagina={paginacao.pagina}
          rotuloTamanho="E-mails por página"
          tamanho={paginacao.tamanho}
          tamanhos={TAMANHOS_EMAILS}
          total={lista.total}
        />
      )}

      {janela && (
        <EscreverDialog
          config={configQuery.data}
          destinatario={lista.destinatario}
          leadId={leadId}
          onEnviado={(texto) => {
            setJanela(null);
            setAviso(texto);
            setPaginacao((atual) => ({ ...atual, pagina: 1 }));
          }}
          onFechar={() => setJanela(null)}
          optOutEmail={lista.optOutEmail}
          reenviar={janela.reenviar}
          responderA={janela.responderA}
        />
      )}
    </div>
  );
}
