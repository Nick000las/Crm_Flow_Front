/**
 * @file Editor de funil único: painel largo com as abas Etapas, Automações e Acesso. É o
 * mesmo componente no quadro (`?editar=funil`) e em Configurações → Funis. Fechar ou trocar de aba com alterações
 * não salvas pede confirmação (`useRascunhoConfig`); sem alterações, fecha direto.
 */
import { useRef, useState } from 'react';
import { CircleHelp, Copy, KanbanSquare, MoreHorizontal, Pencil } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { LoadingState } from '@/components/loading-state';
import { StatusToast } from '@/components/status-toast';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useEsperou } from '@/hooks/use-esperou';
import { useTour } from '@/hooks/use-tour';
import { cn } from '@/lib/utils';

import { useModelosDeFunil, usePipelines } from '../../hooks/use-pipelines';
import { useRascunhoConfig } from '../../hooks/use-rascunho-config';
import { ABAS_DO_EDITOR, ROTULOS_ABAS_DO_EDITOR } from '../../lib/funil-editor';
import { estadoDoLimite } from '../../lib/modelos-de-funil';
import { PipelineDialog } from '../config-pipelines/pipeline-dialog';
import { AbaEtapas } from './aba-etapas';
import { AbaAcesso, AbaAutomacoes, NotaDosCartoes } from './abas';
import { ConfirmarDuplicarFunil } from './botao-duplicar-funil';

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState somenteLeitor label="Carregando funil…" />
      {Array.from({ length: 4 }, (_, indice) => (
        <Skeleton className="h-11" key={indice} />
      ))}
    </div>
  );
}

/**
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   pipelines: import('../../api/pipelines.api').Pipeline[],
 *   podeEditar: boolean,
 *   entrar: boolean,
 *   descartes: number,
 * }} props  `entrar`: chegou depois do esqueleto, então esmaece; `descartes`: muda quando o rascunho
 *   foi descartado com o painel ainda aberto, e o conteúdo recomeça do que está salvo, na mesma aba
 */
function Abas({ pipeline, pipelines, podeEditar, entrar, descartes }) {
  const { confirmarDescarte } = useRascunhoConfig();
  const [aba, setAba] = useState(ABAS_DO_EDITOR.ETAPAS);

  return (
    <Tabs
      className={cn(
        'min-h-0 flex-1 [@media(max-height:500px)]:flex-none',
        entrar && 'flow-aparece',
      )}
      onValueChange={(proxima) => confirmarDescarte(() => setAba(proxima))}
      value={aba}
    >
      <TabsList className="shrink-0" data-tour="funil-editor-abas" variant="line">
        {ROTULOS_ABAS_DO_EDITOR.map(({ valor, rotulo }) => (
          <TabsTrigger
            data-tour={valor === ABAS_DO_EDITOR.ACESSO ? 'funil-editor-aba-acesso' : undefined}
            key={valor}
            value={valor}
          >
            {rotulo}
          </TabsTrigger>
        ))}
      </TabsList>
      {/* `scroll-pb`: o campo em foco não para embaixo da barra de salvar. */}
      <div
        key={descartes}
        className="min-h-0 flex-1 scroll-pb-28 overflow-y-auto pt-2 pb-2 [@media(max-height:500px)]:flex-none [@media(max-height:500px)]:overflow-visible"
      >
        <TabsContent value={ABAS_DO_EDITOR.ETAPAS}>
          <AbaEtapas pipeline={pipeline} podeEditar={podeEditar} />
          <NotaDosCartoes />
        </TabsContent>
        <TabsContent value={ABAS_DO_EDITOR.AUTOMACOES}>
          <AbaAutomacoes pipeline={pipeline} pipelines={pipelines} podeEditar={podeEditar} />
        </TabsContent>
        <TabsContent value={ABAS_DO_EDITOR.ACESSO}>
          <AbaAcesso pipeline={pipeline} podeEditar={podeEditar} />
        </TabsContent>
      </div>
    </Tabs>
  );
}

/** Ações do funil inteiro; as que não valem para quem está vendo não aparecem. */
function MenuDoFunil({ onRenomear, onDuplicar, onTutorial }) {
  const limite = estadoDoLimite(useModelosDeFunil({ enabled: Boolean(onDuplicar) }).data);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Mais ações do funil"
        className={cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), 'alvo-de-toque')}
        data-tour="funil-editor-ajuda"
        title="Mais ações"
      >
        <MoreHorizontal aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        {onRenomear && (
          <DropdownMenuItem onClick={onRenomear}>
            <Pencil aria-hidden="true" />
            Renomear funil
          </DropdownMenuItem>
        )}
        {onDuplicar && (
          <>
            <DropdownMenuItem disabled={limite.noLimite} onClick={onDuplicar}>
              <Copy aria-hidden="true" />
              Duplicar funil
            </DropdownMenuItem>
            {limite.motivo && (
              <p className="px-1.5 py-1 text-xs text-muted-foreground">{limite.motivo}</p>
            )}
          </>
        )}
        <DropdownMenuItem onClick={onTutorial}>
          <CircleHelp aria-hidden="true" />
          Ver tutorial do editor
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * @param {{
 *   pipelineId: string | undefined,
 *   open: boolean,
 *   onClose: () => void,
 *   podeEditar: boolean,
 *   focoAoFechar?: string,
 *   onDuplicado?: (copia: import('../../api/pipelines.api').Pipeline) => void,
 * }} props  `focoAoFechar`: id do botão que abriu, para devolver o foco quando a abertura veio da URL;
 *   `onDuplicado`: com ele (e `podeEditar`), o painel oferece "Duplicar funil" e entrega a cópia
 */
export function FunilEditor({ pipelineId, open, onClose, podeEditar, focoAoFechar, onDuplicado }) {
  const { confirmarDescarte, temRascunho } = useRascunhoConfig();
  const { startTour } = useTour();
  const pipelinesQuery = usePipelines({ enabled: open });
  const pipelines = pipelinesQuery.data;
  const esperou = useEsperou(open && !pipelines);
  const pipeline = pipelines?.find((item) => item.id === pipelineId);
  const painelRef = useRef(null);
  const [renomeando, setRenomeando] = useState(false);
  const [duplicando, setDuplicando] = useState(false);
  const [descartes, setDescartes] = useState(0);
  const [aviso, setAviso] = useState(null);

  /** A cópia abre no lugar deste funil: o que não foi salvo aqui se perderia. */
  function pedirCopia() {
    confirmarDescarte(() => {
      if (temRascunho) {
        setDescartes((atual) => atual + 1);
      }

      setDuplicando(true);
    });
  }

  let conteudo;

  if (pipelinesQuery.error) {
    conteudo = <ApiErrorAlert error={pipelinesQuery.error} id="funil-editor-erro" />;
  } else if (!pipelines) {
    conteudo = <Carregando />;
  } else if (!pipeline) {
    conteudo = (
      <EmptyState
        description="Este funil foi excluído ou não está disponível para você."
        icon={KanbanSquare}
        title="Funil indisponível"
      />
    );
  } else {
    conteudo = (
      <Abas
        descartes={descartes}
        entrar={esperou}
        key={pipeline.id}
        pipeline={pipeline}
        pipelines={pipelines}
        podeEditar={podeEditar}
      />
    );
  }

  return (
    <Sheet onOpenChange={(proximo) => !proximo && confirmarDescarte(onClose)} open={open}>
      <SheetContent
        className="sm:max-w-3xl"
        finalFocus={() => (focoAoFechar ? document.getElementById(focoAoFechar) : true)}
        // O primeiro controle é o menu "⋯": com o foco nele, o painel abriria com o anel no lugar errado.
        initialFocus={painelRef}
        ref={painelRef}
        size="xl"
      >
        <SheetHeader className="pr-14 pb-0">
          <div className="flex min-w-0 items-center gap-2">
            <SheetTitle className="min-w-0 wrap-anywhere">
              {pipeline ? `Funil ${pipeline.nome}` : 'Funil'}
            </SheetTitle>
            <MenuDoFunil
              onDuplicar={podeEditar && onDuplicado && pipeline && pedirCopia}
              onRenomear={
                podeEditar &&
                pipeline &&
                (() => {
                  setAviso(null);
                  setRenomeando(true);
                })
              }
              onTutorial={startTour}
            />
          </div>
          <SheetDescription>
            {podeEditar
              ? 'Etapas, automações e acesso do funil.'
              : 'Etapas, automações e acesso do funil, somente leitura.'}
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col px-6 pb-6">
          <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
          {conteudo}
        </div>
        {podeEditar && onDuplicado && pipeline && (
          <ConfirmarDuplicarFunil
            aberta={duplicando}
            onClose={() => setDuplicando(false)}
            onDuplicado={onDuplicado}
            pipeline={pipeline}
          />
        )}
        {podeEditar && pipeline && (
          <PipelineDialog
            onOpenChange={setRenomeando}
            onSalvo={(nome) => setAviso(`Funil renomeado para "${nome}".`)}
            open={renomeando}
            pipeline={pipeline}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
