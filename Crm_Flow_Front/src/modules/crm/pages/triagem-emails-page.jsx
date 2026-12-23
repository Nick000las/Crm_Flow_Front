/**
 * @file Triagem de e-mails (`/crm/emails/triagem`, Negócio M6.4, só DONO, fora do suporte): os que
 * chegaram no endereço da empresa e não puderam ser ligados a um lead com segurança.
 */
import { useState } from 'react';
import { Link2, MailCheck, Trash2, TriangleAlert } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { LoadingState } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { isAccessError, toApiError } from '@/services/api';

import { ConteudoDoEmail } from '../components/emails/conteudo-do-email';
import { LigarLeadDialog } from '../components/emails/ligar-lead-dialog';
import { Paginacao } from '../components/paginacao';
import { useDescartarEmail, useTriagem } from '../hooks/use-emails';
import {
  assuntoDoEmail,
  DIAS_NA_TRIAGEM,
  motivoDaTriagem,
  nomeDoRemetente,
  TAMANHO_EMAILS,
  TAMANHOS_EMAILS,
} from '../lib/emails';
import { tituloDoLead } from '../lib/layout';
import { textoDoInstante } from '../lib/pendencias-anonimizacao';
import { totalDePaginas } from '../lib/url-state';

function Carregando() {
  return (
    <div aria-busy="true" className="grid gap-3">
      <LoadingState label="Carregando e-mails…" />
      {Array.from({ length: 3 }, (_, indice) => (
        <Skeleton className="h-36" key={indice} />
      ))}
    </div>
  );
}

function ItemDaTriagem({ email, onLigar, onDescartar }) {
  const motivo = motivoDaTriagem(email);
  const assunto = assuntoDoEmail(email);
  const nome = nomeDoRemetente(email);

  return (
    <li className="grid gap-3 rounded-xl border border-border bg-card px-4 py-3.5">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div className="grid min-w-0 gap-0.5">
          <h2 className="text-sm font-medium break-words">{assunto}</h2>
          <p className="text-xs break-words text-muted-foreground">
            De {nome}
            {email.remetente && email.remetente !== nome && ` (${email.remetente})`}
            {' · '}
            <time className="tabular-nums" dateTime={email.criadoEm}>
              {textoDoInstante(email.criadoEm)}
            </time>
          </p>
        </div>
        <Badge variant={motivo.variante}>{motivo.rotulo}</Badge>
      </div>

      {motivo.suspeito && (
        <Alert icon={TriangleAlert} variant="destructive" role="note">
          <p>
            Pode ser alguém se passando por este endereço. Não siga links nem pedidos de pagamento
            sem confirmar com a pessoa por outro meio.
          </p>
        </Alert>
      )}

      <ConteudoDoEmail email={email} naTriagem />

      <div className="flex flex-wrap gap-2">
        <Button onClick={onLigar} size="sm" type="button">
          <Link2 aria-hidden="true" />
          Ligar a um lead<span className="sr-only"> o e-mail {assunto}</span>
        </Button>
        <Button onClick={onDescartar} size="sm" type="button" variant="outline">
          <Trash2 aria-hidden="true" />
          Descartar<span className="sr-only"> o e-mail {assunto}</span>
        </Button>
      </div>
    </li>
  );
}

function ListaDaTriagem({ onAviso }) {
  const [paginacao, setPaginacao] = useState({ pagina: 1, tamanho: TAMANHO_EMAILS });
  const [aLigar, setALigar] = useState(null);
  const [aDescartar, setADescartar] = useState(null);
  const triagemQuery = useTriagem(paginacao);
  const descartar = useDescartarEmail();

  if (triagemQuery.error && !triagemQuery.data) {
    return isAccessError(triagemQuery.error) ? (
      <AcessoIndisponivel error={triagemQuery.error} />
    ) : (
      <ApiErrorAlert error={triagemQuery.error} id="triagem-erro" />
    );
  }

  if (triagemQuery.isPending) {
    return <Carregando />;
  }

  const { itens, total } = triagemQuery.data;
  const ultima = totalDePaginas(total, paginacao.tamanho);

  // Tirar o último da página deixa ela vazia: volta para a que ainda existe.
  if (!triagemQuery.isPlaceholderData && paginacao.pagina > ultima) {
    setPaginacao({ ...paginacao, pagina: ultima });
  }

  async function confirmarDescarte() {
    try {
      await descartar.mutateAsync(aDescartar.id);
    } catch (error) {
      // Já saiu da triagem (outra aba, prazo vencido): a lista relida resolve.
      if (toApiError(error).status !== 404) {
        throw new Error(toApiError(error).message, { cause: error });
      }

      onAviso('Este e-mail já tinha saído da triagem.');

      return;
    }

    onAviso('E-mail descartado.');
  }

  return (
    <div className="grid gap-4" data-tour="crm-triagem-lista">
      <ApiErrorAlert
        error={triagemQuery.error}
        id="triagem-recarregar-erro"
        title="Não foi possível atualizar a lista"
      />

      {total === 0 ? (
        <EmptyState
          description="Quando chegar um e-mail que não dá para ligar a um lead sozinho, ele aparece aqui."
          icon={MailCheck}
          title="Nada para conferir"
        />
      ) : (
        <ul
          aria-busy={triagemQuery.isPlaceholderData}
          aria-label="E-mails na triagem"
          className="grid gap-3"
        >
          {itens.map((email) => (
            <ItemDaTriagem
              email={email}
              key={email.id}
              onDescartar={() => setADescartar(email)}
              onLigar={() => setALigar(email)}
            />
          ))}
        </ul>
      )}

      {total > TAMANHO_EMAILS && (
        <Paginacao
          onChange={(mudancas) => setPaginacao((atual) => ({ ...atual, ...mudancas }))}
          pagina={paginacao.pagina}
          rotuloTamanho="E-mails por página"
          tamanho={paginacao.tamanho}
          tamanhos={TAMANHOS_EMAILS}
          total={total}
        />
      )}

      {aLigar && (
        <LigarLeadDialog
          email={aLigar}
          onFechar={() => setALigar(null)}
          onLigado={(lead) => {
            onAviso(
              `E-mail ligado a ${tituloDoLead(lead)}.${aLigar.anexos?.length ? ' Os anexos aparecem na ficha em alguns segundos.' : ''}`,
            );

            setALigar(null);
          }}
        />
      )}
      {aDescartar && (
        <ConfirmationDialog
          confirmLabel="Descartar"
          description={`"${assuntoDoEmail(aDescartar)}", de ${nomeDoRemetente(aDescartar)}, será apagado. Não dá para desfazer.`}
          onClose={() => setADescartar(null)}
          onConfirm={confirmarDescarte}
          pendingLabel="Descartando…"
          title="Descartar este e-mail?"
        />
      )}
    </div>
  );
}

export default function TriagemEmailsPage() {
  const [aviso, setAviso] = useState(null);

  return (
    <>
      <PageHeader
        description={`E-mails que chegaram no endereço da empresa e não foram ligados a um lead. Cada um é apagado depois de ${DIAS_NA_TRIAGEM} dias aqui.`}
        eyebrow="CRM"
        title="Triagem de e-mails"
      />
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
      <ListaDaTriagem onAviso={setAviso} />
    </>
  );
}
