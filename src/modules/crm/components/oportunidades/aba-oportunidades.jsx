/**
 * @file Aba "Negócios" do drawer: uma pessoa pode ter várias, cada uma em um pipeline e
 * com o próprio status.
 */
import { useEffect, useId, useState } from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { LoadingState } from '@/components/loading-state';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api';

import { useCampos } from '../../hooks/use-campos';
import { useAcaoDaOportunidade, useOportunidades } from '../../hooks/use-oportunidades';
import { usePipelines } from '../../hooks/use-pipelines';
import { destinoDoCardNoQuadro, temCardNoQuadro } from '../../lib/card-no-quadro';
import { negocioSemDados, podeAlterar, podeMudarStatus } from '../../lib/oportunidades';
import { ItemOportunidade } from './item-oportunidade';
import { LixeiraOportunidades } from './lixeira-oportunidades';
import { MudarStatusDialog } from './mudar-status-dialog';
import { OportunidadeDialog } from './oportunidade-dialog';

const CAMPOS_VAZIOS = [];
const AVISO_DA_ACAO = Object.freeze({
  arquivar: 'Negócio arquivado.',
  desarquivar: 'Negócio desarquivado.',
  excluir: 'Negócio na lixeira.',
});

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState somenteLeitor label="Carregando negócios…" />
      {Array.from({ length: 2 }, (_, indice) => (
        <Skeleton className="h-20" key={indice} />
      ))}
    </div>
  );
}

/**
 * Aba "Negócios" do drawer: uma pessoa pode ter várias, cada uma em um
 * pipeline e com o próprio status. Os dados comerciais do lead vêm da
 * principal, que o back escolhe. Nomes e status vêm dos pipelines, liberados
 * a todos os papéis, e a permissão de cada campo, de `/fields` inteiro (não só
 * dos campos da Ficha).
 *
 * @param {{ lead: import('../../types').Lead, nomePorId: Map<string, string> }} props
 */
export function AbaOportunidades({ lead, nomePorId, oportunidadeDestacada = null }) {
  const oportunidadesQuery = useOportunidades(lead.id);
  const pipelinesQuery = usePipelines();
  const camposQuery = useCampos();
  // `undefined` = fechado; `null` = criando; objeto = editando.
  const [emEdicao, setEmEdicao] = useState(undefined);
  const [mudandoStatus, setMudandoStatus] = useState(null);
  const [aArquivar, setAArquivar] = useState(null);
  const [aExcluir, setAExcluir] = useState(null);
  const [verArquivadas, setVerArquivadas] = useState(false);
  const [comLixeira, setComLixeira] = useState(false);
  const [aviso, setAviso] = useState(null);
  const acao = useAcaoDaOportunidade(lead.id);
  const idLixeira = useId();
  // A aba já esmaece: só anima de novo o que chegou depois do esqueleto.
  const [esperou] = useState(oportunidadesQuery.isPending || pipelinesQuery.isPending);

  useEffect(() => {
    if (!oportunidadeDestacada || !oportunidadesQuery.data) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      document
        .getElementById(`oportunidade-item-${oportunidadeDestacada}`)
        ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });

    return () => cancelAnimationFrame(frame);
  }, [oportunidadeDestacada, oportunidadesQuery.data]);

  const erro = oportunidadesQuery.error ?? pipelinesQuery.error;

  if (isAccessError(erro)) {
    return <AcessoIndisponivel error={erro} />;
  }

  if (erro) {
    return <ApiErrorAlert error={erro} id="oportunidades-erro" />;
  }

  if (oportunidadesQuery.isPending || pipelinesQuery.isPending) {
    return <Carregando />;
  }

  const oportunidades = oportunidadesQuery.data;
  const pipelines = pipelinesQuery.data;
  const campos = camposQuery.data ?? CAMPOS_VAZIOS;
  const anonimizado = Boolean(lead.anonimizado_em);
  const comStatus = podeMudarStatus(campos);

  function abrir(acao) {
    setAviso(null);
    acao();
  }

  function aplicar(id, nome) {
    setAviso(null);
    acao.mutate({ id, acao: nome }, { onSuccess: () => setAviso(AVISO_DA_ACAO[nome]) });
  }

  const semDados = oportunidades.find(negocioSemDados);
  const botaoNovo = !anonimizado && (
    <Button
      className="ml-auto"
      onClick={() => abrir(() => setEmEdicao(semDados ?? null))}
      size="sm"
    >
      <Plus aria-hidden="true" />
      {semDados ? 'Preencher negócio' : 'Novo negócio'}
    </Button>
  );

  const ativas = oportunidades.filter((item) => !item.arquivadaEm);
  const arquivadas = oportunidades.filter((item) => Boolean(item.arquivadaEm));
  const destacadaArquivada = arquivadas.some((item) => item.id === oportunidadeDestacada);
  const mostrarArquivadas = verArquivadas || ativas.length === 0 || destacadaArquivada;

  const renderItem = (oportunidade) => {
    const alteravel = podeAlterar(oportunidade, lead);
    const arquivada = Boolean(oportunidade.arquivadaEm);
    const { id } = oportunidade;

    return (
      <ItemOportunidade
        campos={campos}
        destacada={id === oportunidadeDestacada}
        destinoNoQuadro={
          temCardNoQuadro(oportunidade, pipelines) ? destinoDoCardNoQuadro(oportunidade) : null
        }
        key={oportunidade.id}
        nomePorId={nomePorId}
        onArquivar={alteravel ? () => setAArquivar(oportunidade) : undefined}
        onDesarquivar={arquivada && !anonimizado ? () => aplicar(id, 'desarquivar') : undefined}
        onEditar={alteravel ? () => abrir(() => setEmEdicao(oportunidade)) : undefined}
        onExcluir={anonimizado ? undefined : () => setAExcluir(oportunidade)}
        onMudarStatus={
          alteravel && comStatus ? () => abrir(() => setMudandoStatus(oportunidade)) : undefined
        }
        oportunidade={oportunidade}
        pipelines={pipelines}
      />
    );
  };

  return (
    <div className={cn('flex flex-col gap-4', esperou && 'flow-entra')}>
      {/* Uma linha só: o botão não troca de lugar quando o primeiro negócio chega. */}
      {(botaoNovo || oportunidades.length === 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Recolhivel aberto={oportunidades.length === 0} className="min-w-0 flex-1 basis-56">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Nenhum negócio ainda.</span>{' '}
              <span>Registre as negociações e os atendimentos deste lead.</span>
            </p>
          </Recolhivel>
          {botaoNovo}
        </div>
      )}

      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
      <Surge visivel={Boolean(acao.error)}>
        <ApiErrorAlert
          error={acao.error}
          id="oportunidades-acao-erro"
          title="Não foi possível alterar o negócio"
        />
      </Surge>

      <Surge visivel={ativas.length > 0}>
        <ListaQueAbre className="-mb-2.5" ordem={ativas.map((item) => item.id)}>
          {ativas.map(renderItem)}
        </ListaQueAbre>
      </Surge>
      <Surge visivel={arquivadas.length > 0}>
        <section>
          <Button
            aria-expanded={mostrarArquivadas}
            className="eyebrow w-fit gap-1.5 px-1 text-muted-foreground"
            onClick={() => setVerArquivadas((atual) => !atual)}
            size="xs"
            type="button"
            variant="ghost"
          >
            <ChevronDown
              aria-hidden="true"
              className={`size-3.5 transition-transform ${mostrarArquivadas ? 'rotate-180' : ''}`}
            />
            Arquivados ({arquivadas.length})
          </Button>
          <Recolhivel aberto={mostrarArquivadas}>
            <div className="pt-2">
              <ListaQueAbre className="-mb-2.5" ordem={arquivadas.map((item) => item.id)}>
                {arquivadas.map(renderItem)}
              </ListaQueAbre>
            </div>
          </Recolhivel>
        </section>
      </Surge>

      <div className="border-t border-border pt-3">
        <Button
          aria-controls={comLixeira ? idLixeira : undefined}
          aria-expanded={comLixeira}
          className="w-fit"
          onClick={() => setComLixeira((atual) => !atual)}
          size="sm"
          type="button"
          variant="ghost"
        >
          <Trash2 aria-hidden="true" />
          {comLixeira ? 'Esconder a lixeira' : 'Ver a lixeira'}
        </Button>
        <Recolhivel aberto={comLixeira} id={idLixeira}>
          <div className="pt-2">
            <LixeiraOportunidades
              leadId={lead.id}
              onRestaurada={() => setAviso('Negócio restaurado.')}
              pipelines={pipelines}
              podeRestaurar={!anonimizado}
            />
          </div>
        </Recolhivel>
      </div>

      <OportunidadeDialog
        campos={campos}
        lead={lead}
        onOpenChange={(aberto) => !aberto && setEmEdicao(undefined)}
        onSalvo={(texto) => texto && setAviso(texto)}
        open={emEdicao !== undefined}
        oportunidade={emEdicao}
        pipelines={pipelines}
      />
      <MudarStatusDialog
        campos={campos}
        leadId={lead.id}
        onOpenChange={(aberto) => !aberto && setMudandoStatus(null)}
        onSalvo={setAviso}
        oportunidade={mudandoStatus}
        pipelines={pipelines}
      />
      <ModalPresence>
        {aArquivar && (
          <ConfirmationDialog
            confirmLabel="Arquivar negócio"
            description="Ele sai do quadro, mas pode ser desarquivado a qualquer momento nesta aba."
            onClose={() => setAArquivar(null)}
            onConfirm={async () => {
              await acao.mutateAsync({ id: aArquivar.id, acao: 'arquivar' });
              setAviso(AVISO_DA_ACAO.arquivar);
            }}
            pendingLabel="Arquivando…"
            title="Arquivar este negócio?"
          />
        )}
      </ModalPresence>
      <ModalPresence>
        {aExcluir && (
          <ConfirmationDialog
            confirmLabel="Mover para a lixeira"
            description="Ele sai da ficha e do quadro. Dá para restaurar pela lixeira desta aba."
            onClose={() => setAExcluir(null)}
            onConfirm={async () => {
              await acao.mutateAsync({ id: aExcluir.id, acao: 'excluir' });
              setAviso(AVISO_DA_ACAO.excluir);
            }}
            pendingLabel="Movendo…"
            title="Mover este negócio para a lixeira?"
          />
        )}
      </ModalPresence>
    </div>
  );
}
