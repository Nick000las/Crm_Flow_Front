/**
 * @file Templates de mensagem do Atendimento (`/atendimento/templates`): lista com o status da Meta,
 * criação e edição com prévia e envio para aprovação. Gestão com a flag `atendimento.canal_whatsapp`.
 */
import { useState } from 'react';
import { FileText, MessageCircle, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent, TableSkeleton } from '@/components/loading-skeletons';
import { ModalPresence } from '@/components/motion/modal-presence';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { useRecarregarSessaoAoAbrir } from '@/hooks/use-recarregar-sessao';
import { isAccessError } from '@/services/api-error';

import { ROTAS_ATENDIMENTO } from '../constants';
import { useCanais } from '../hooks/use-canais';
import { TabelaTemplates } from '../templates/components/tabela-templates';
import { TemplateDialog } from '../templates/components/template-dialog';
import {
  useEnviarTemplate,
  useExcluirTemplate,
  useTemplates,
} from '../templates/hooks/use-templates';
import { TEXTOS_TEMPLATES as T } from '../templates/lib/templates-textos';

export default function TemplatesPage() {
  useRecarregarSessaoAoAbrir();

  const templates = useTemplates();
  const canais = useCanais();
  const enviar = useEnviarTemplate();
  const excluir = useExcluirTemplate();
  const [dialog, setDialog] = useState({ aberto: false, template: null, abertura: 0 });
  const [excluindo, setExcluindo] = useState(null);
  const [aviso, setAviso] = useState('');
  const error = templates.error ?? canais.error;
  const carregando = !error && (templates.isPending || canais.isPending);
  const temCanal = Boolean(canais.data?.length);

  function abrir(template = null) {
    setAviso('');
    enviar.reset();
    setDialog((atual) => ({ aberto: true, template, abertura: atual.abertura + 1 }));
  }

  function enviarDaLista(template) {
    setAviso('');
    enviar.mutate(template.id, { onSuccess: () => setAviso(T.enviado) });
  }

  const botaoNovo = (
    <Button data-tour="atendimento-templates-new" onClick={() => abrir(null)} type="button">
      <Plus aria-hidden="true" data-icon="inline-start" />
      {T.novo}
    </Button>
  );

  let conteudo = null;

  if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} />
    );
  } else if (templates.data && canais.data) {
    if (!temCanal) {
      conteudo = (
        <EmptyState description={T.semCanalDescricao} icon={MessageCircle} title={T.semCanalTitulo}>
          <Button
            nativeButton={false}
            render={<Link to={ROTAS_ATENDIMENTO.CANAIS} />}
            variant="outline"
          >
            {T.irParaCanais}
          </Button>
        </EmptyState>
      );
    } else if (templates.data.length === 0) {
      conteudo = (
        <EmptyState description={T.vazioDescricao} icon={FileText} title={T.vazioTitulo}>
          {botaoNovo}
        </EmptyState>
      );
    } else {
      conteudo = (
        <TabelaTemplates
          canais={canais.data}
          ocupado={enviar.isPending}
          onAbrir={abrir}
          onEnviar={enviarDaLista}
          onExcluir={setExcluindo}
          templates={templates.data}
        />
      );
    }
  }

  return (
    <>
      <PageHeader
        actions={!error && temCanal ? botaoNovo : null}
        description={T.subtitulo}
        eyebrow="Atendimento"
        title={T.titulo}
      />

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
      {enviar.error && <ApiErrorAlert error={enviar.error} />}

      <AsyncContent
        loading={carregando}
        skeleton={<TableSkeleton columns={5} label={T.carregando} rows={4} />}
      >
        {conteudo}
      </AsyncContent>

      <TemplateDialog
        abertura={dialog.abertura}
        canais={canais.data ?? []}
        onAviso={setAviso}
        onOpenChange={(aberto) => setDialog((atual) => ({ ...atual, aberto }))}
        open={dialog.aberto}
        template={dialog.template}
      />

      <ModalPresence>
        {excluindo && (
          <ConfirmationDialog
            confirmLabel={T.excluirAcao}
            description={T.excluirDescricao(excluindo.nome)}
            onClose={() => setExcluindo(null)}
            onConfirm={async () => {
              await excluir.mutateAsync(excluindo.id);
              setAviso(T.excluido);
            }}
            pendingLabel={T.excluindo}
            title={T.excluirTitulo}
          />
        )}
      </ModalPresence>
    </>
  );
}
