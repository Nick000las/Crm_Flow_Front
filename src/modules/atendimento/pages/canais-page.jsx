/**
 * @file Página de gestão de canais do WhatsApp (`/atendimento/canais`), restrita a gestão com
 * flag `atendimento.canal_whatsapp`.
 */
import { useState } from 'react';
import { MessageCircle, Plus } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent, TabelaVazia, TableSkeleton } from '@/components/loading-skeletons';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useRecarregarSessaoAoAbrir } from '@/hooks/use-recarregar-sessao';
import { useAuth } from '@/hooks/useAuth';
import { isAccessError } from '@/services/api-error';

import { CanalDialog } from '../components/canal-dialog';
import { LinkWhatsappDialog } from '../components/link-whatsapp-dialog';
import { NumeroInativo } from '../components/numero-inativo';
import { TabelaCanais } from '../components/tabela-canais';
import { useCanais } from '../hooks/use-canais';
import { colunasDosCanais, pendenciaParaAtivar } from '../lib/canais';
import { TEXTOS_CANAIS as T } from '../lib/canais-textos';
import { modeloDosCanais } from '../lib/modelos-de-tabela';

export default function CanaisPage() {
  useRecarregarSessaoAoAbrir();

  const { user } = useAuth();
  const modelo = modeloDosCanais(colunasDosCanais(user));
  const { data: canais, isPending, error } = useCanais();
  const [dialog, setDialog] = useState({ aberto: false, canal: null, abertura: 0 });
  const [linkDoCanal, setLinkDoCanal] = useState({ aberto: false, canal: null, abertura: 0 });
  const [aviso, setAviso] = useState('');
  // Só o número que a pessoa acabou de salvar: quem o deixou inativo de propósito não é cobrado.
  const [salvoId, setSalvoId] = useState(null);

  function abrir(canal = null) {
    setAviso('');
    setDialog((atual) => ({ aberto: true, canal, abertura: atual.abertura + 1 }));
  }

  function abrirLink(canal) {
    setAviso('');
    setLinkDoCanal((atual) => ({ aberto: true, canal, abertura: atual.abertura + 1 }));
  }

  function aoSalvar(texto, canal) {
    setAviso(texto ?? '');

    if (canal) {
      setSalvoId(pendenciaParaAtivar(canal) ? canal.id : null);
    }
  }

  const botaoNovo = (
    <Button data-tour="atendimento-canais-new" onClick={() => abrir(null)} type="button">
      <Plus aria-hidden="true" data-icon="inline-start" />
      {T.novoCanal}
    </Button>
  );

  let conteudo = null;

  if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} />
    );
  } else if (canais) {
    conteudo = (
      <TrocaDeConteudo chave={canais.length === 0 ? 'vazio' : 'lista'}>
        {canais.length === 0 ? (
          <TabelaVazia modelo={modelo}>
            <EmptyState description={T.vazioDescricao} icon={MessageCircle} title={T.vazioTitulo}>
              {botaoNovo}
            </EmptyState>
          </TabelaVazia>
        ) : (
          <div data-tour="atendimento-canais-table">
            <TabelaCanais
              canais={canais}
              modelo={modelo}
              onAviso={setAviso}
              onEditar={abrir}
              onGerarLink={abrirLink}
            />
          </div>
        )}
      </TrocaDeConteudo>
    );
  }

  return (
    <TooltipProvider>
      <PageHeader
        actions={!error ? botaoNovo : null}
        description={T.subtitulo}
        eyebrow="Atendimento"
        title={T.titulo}
      />

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      <NumeroInativo
        canal={canais?.find((canal) => canal.id === salvoId)}
        onAviso={setAviso}
        onCompletar={abrir}
        onDispensar={() => setSalvoId(null)}
      />

      <AsyncContent
        loading={isPending && !error}
        skeleton={<TableSkeleton label={T.carregando} modelo={modelo} rows={4} />}
      >
        {conteudo}
      </AsyncContent>

      <CanalDialog
        abertura={dialog.abertura}
        canal={dialog.canal}
        onOpenChange={(aberto) => setDialog((atual) => ({ ...atual, aberto }))}
        onSalvo={aoSalvar}
        open={dialog.aberto}
      />

      <LinkWhatsappDialog
        abertura={linkDoCanal.abertura}
        canal={linkDoCanal.canal}
        onOpenChange={(aberto) => setLinkDoCanal((atual) => ({ ...atual, aberto }))}
        open={linkDoCanal.aberto}
      />
    </TooltipProvider>
  );
}
