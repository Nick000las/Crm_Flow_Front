/**
 * @file Seção "Orçamentos" do painel do negócio (S2-D02, flag `crm.orcamentos`): a lista do
 * negócio (mais novo primeiro), criar e editar rascunho no editor, enviar, aceitar, recusar,
 * nova versão e excluir. O que se mostra (totais, situação) vem sempre da resposta do back;
 * conflito de versão avisa e recarrega.
 */
import { useState } from 'react';
import { FileText, Plus } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { FormSkeleton } from '@/components/loading-skeletons';
import { ModalPresence } from '@/components/motion/modal-presence';
import { PresencaDeItens } from '@/components/motion/presenca';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useEsperou } from '@/hooks/use-esperou';
import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';
import { cn } from '@/lib/utils';

import { CRM_FEATURES } from '../../constants';
import {
  useExcluirOrcamento,
  useMudarSituacaoDoOrcamento,
  useNovaVersaoDoOrcamento,
  useOrcamentos,
} from '../../hooks/use-orcamentos';
import { interpretarErro, MENSAGENS_ORCAMENTO, textoSemTeto } from '../../lib/orcamento';
import { CartaoDoOrcamento } from './orcamento-cartao';
import { OrcamentoEditor } from './orcamento-editor';

const TEXTOS_DA_SITUACAO = Object.freeze({
  enviado: (numero) => `Orçamento ${numero} marcado como enviado.`,
  aceito: (numero) => `Orçamento ${numero} marcado como aceito.`,
  recusado: (numero) => `Orçamento ${numero} marcado como recusado.`,
});

function SecaoAberta({ oportunidadeId, somenteLeitura, comCatalogo, onAviso }) {
  const query = useOrcamentos(oportunidadeId);
  const situacao = useMudarSituacaoDoOrcamento(oportunidadeId);
  const novaVersao = useNovaVersaoDoOrcamento(oportunidadeId);
  const excluir = useExcluirOrcamento(oportunidadeId);
  const [editor, setEditor] = useState({ aberto: false, orcamento: null, chave: '0' });
  const [excluindo, setExcluindo] = useState(null);
  // Erro da última ação de um cartão: `{ orcamentoId, info, acao }`.
  const [falha, setFalha] = useState(null);
  const [conflito, setConflito] = useState(false);
  const dados = query.data;
  // A lista esmaece ao chegar depois do esqueleto ou do estado vazio.
  const esperou = useEsperou(!dados?.itens.length);
  const ocupado = situacao.isPending || novaVersao.isPending || excluir.isPending;

  function abrirEditor(orcamento) {
    setConflito(false);
    setEditor((atual) => ({ aberto: true, orcamento, chave: String(Number(atual.chave) + 1) }));
  }

  /** Conflito de versão: avisa e a lista já foi relida pela mutação. */
  function avisarConflito() {
    setConflito(true);
  }

  async function mudarSituacao(orcamento, proxima, excederTeto = false) {
    setFalha(null);
    setConflito(false);

    try {
      await situacao.mutateAsync({
        orcamentoId: orcamento.id,
        corpo: {
          situacao: proxima,
          versao: orcamento.versao,
          ...(excederTeto ? { excederTeto: true } : {}),
        },
      });

      onAviso(TEXTOS_DA_SITUACAO[proxima](orcamento.numero));
    } catch (error) {
      const info = interpretarErro(error);

      if (info.conflito) {
        avisarConflito();
      } else {
        setFalha({ orcamentoId: orcamento.id, info, acao: { situacao: proxima } });
      }
    }
  }

  async function criarNovaVersao(orcamento) {
    setFalha(null);
    setConflito(false);

    try {
      const nova = await novaVersao.mutateAsync({ orcamentoId: orcamento.id });

      onAviso(`Orçamento ${nova.numero} criado como rascunho, a partir do ${orcamento.numero}.`);
    } catch (error) {
      setFalha({ orcamentoId: orcamento.id, info: interpretarErro(error), acao: null });
    }
  }

  async function confirmarExclusao() {
    const orcamento = excluindo;

    try {
      await excluir.mutateAsync({ orcamentoId: orcamento.id });
      onAviso(`Orçamento ${orcamento.numero} excluído.`);
    } catch (error) {
      throw new Error(interpretarErro(error).mensagem, { cause: error });
    }
  }

  let corpo;

  if (query.error && !dados) {
    corpo = (
      <div className="grid gap-2">
        <ApiErrorAlert error={query.error} title="Não foi possível carregar os orçamentos" />
        <div>
          <Button onClick={() => query.refetch()} type="button" variant="outline">
            Tentar de novo
          </Button>
        </div>
      </div>
    );
  } else if (!dados) {
    corpo = <FormSkeleton fields={2} label="Carregando orçamentos…" />;
  } else {
    corpo = (
      <>
        {!dados.teto.definido && (
          <p className="text-xs text-muted-foreground">{textoSemTeto(dados.podeExcederTeto)}</p>
        )}
        {conflito && (
          <Alert role="alert" variant="warning">
            <p className="font-medium">{MENSAGENS_ORCAMENTO.CONFLITO}</p>
          </Alert>
        )}
        {dados.itens.length === 0 ? (
          <EmptyState
            action={
              !somenteLeitura && (
                <Button onClick={() => abrirEditor(null)} type="button">
                  <Plus aria-hidden="true" />
                  Novo orçamento
                </Button>
              )
            }
            className="py-8"
            description="Monte o primeiro com itens do catálogo e defina a validade."
            icon={FileText}
            title="Nenhum orçamento ainda"
          />
        ) : (
          <ul
            aria-label="Orçamentos do negócio"
            className={cn('relative grid gap-3', esperou && 'flow-aparece')}
          >
            <PresencaDeItens>
              {dados.itens.map((orcamento) => (
                <CartaoDoOrcamento
                  acao={falha?.orcamentoId === orcamento.id ? falha.acao : null}
                  erro={falha?.orcamentoId === orcamento.id ? falha.info : null}
                  hoje={dados.hoje}
                  key={orcamento.id}
                  ocupado={ocupado}
                  onEditar={() => abrirEditor(orcamento)}
                  onExcluir={() => setExcluindo(orcamento)}
                  onNovaVersao={() => criarNovaVersao(orcamento)}
                  onSituacao={(proxima, exceder) => mudarSituacao(orcamento, proxima, exceder)}
                  oportunidadeId={oportunidadeId}
                  orcamento={orcamento}
                  podeExcederTeto={dados.podeExcederTeto}
                  somenteLeitura={somenteLeitura}
                />
              ))}
            </PresencaDeItens>
          </ul>
        )}
        {query.error && <ApiErrorAlert error={query.error} title="Não foi possível atualizar" />}
      </>
    );
  }

  return (
    <section aria-labelledby="orcamentos-titulo" className="grid gap-3" data-testid="orcamentos">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold" id="orcamentos-titulo">
          Orçamentos
        </h3>
        {dados && dados.itens.length > 0 && !somenteLeitura && (
          <Button onClick={() => abrirEditor(null)} size="sm" type="button" variant="outline">
            <Plus aria-hidden="true" />
            Novo orçamento
          </Button>
        )}
      </div>
      {corpo}

      {dados && (
        <OrcamentoEditor
          aberto={editor.aberto}
          chave={editor.chave}
          comCatalogo={comCatalogo}
          dados={dados}
          onConflito={avisarConflito}
          onFechar={() => setEditor((atual) => ({ ...atual, aberto: false }))}
          onSalvo={onAviso}
          oportunidadeId={oportunidadeId}
          orcamento={editor.orcamento}
        />
      )}
      <ModalPresence>
        {excluindo && (
          <ConfirmationDialog
            confirmLabel="Excluir orçamento"
            description={`O rascunho do orçamento ${excluindo.numero} (${excluindo.itens.length} ${
              excluindo.itens.length === 1 ? 'item' : 'itens'
            }) será excluído e não poderá ser recuperado. Orçamentos já enviados não são afetados.`}
            onClose={() => setExcluindo(null)}
            onConfirm={confirmarExclusao}
            title={`Excluir o orçamento ${excluindo.numero}?`}
          />
        )}
      </ModalPresence>
    </section>
  );
}

/**
 * Seção "Orçamentos" do painel do negócio; só existe com a flag `crm.orcamentos`.
 *
 * @param {{
 *   oportunidadeId: string,
 *   somenteLeitura?: boolean,
 *   onAviso: (texto: string) => void,
 * }} props
 */
export function OrcamentosSecao({ oportunidadeId, somenteLeitura = false, onAviso }) {
  const { user } = useAuth();

  if (!temFeature(user, CRM_FEATURES.ORCAMENTOS)) {
    return null;
  }

  return (
    <SecaoAberta
      comCatalogo={temFeature(user, CRM_FEATURES.CATALOGO)}
      onAviso={onAviso}
      oportunidadeId={oportunidadeId}
      somenteLeitura={somenteLeitura}
    />
  );
}
