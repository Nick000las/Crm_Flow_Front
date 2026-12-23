/**
 * @file Editor de funil único: painel largo com as abas Etapas, Automações e Acesso. É o
 * mesmo componente no quadro (`?editar=funil`) e em Configurações → Funis. Fechar com alterações
 * não salvas pede confirmação (`useRascunhoConfig`); sem alterações, fecha direto.
 */
import { useState } from 'react';
import { CircleHelp, KanbanSquare, Pencil } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { LoadingState } from '@/components/loading-state';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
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

import { usePipelines } from '../../hooks/use-pipelines';
import { useRascunhoConfig } from '../../hooks/use-rascunho-config';
import { ABAS_DO_EDITOR, ROTULOS_ABAS_DO_EDITOR } from '../../lib/funil-editor';
import { PipelineDialog } from '../config-pipelines/pipeline-dialog';
import { AbaEtapas } from './aba-etapas';
import { AbaAcesso, AbaAutomacoes, NotaDosCartoes } from './abas';
import { BotaoDuplicarFunil } from './botao-duplicar-funil';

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
 * }} props  `entrar`: chegou depois do esqueleto, então esmaece
 */
function Abas({ pipeline, pipelines, podeEditar, entrar }) {
  const [aba, setAba] = useState(ABAS_DO_EDITOR.ETAPAS);

  return (
    <Tabs
      className={cn(
        'min-h-0 flex-1 [@media(max-height:500px)]:flex-none',
        entrar && 'flow-aparece',
      )}
      onValueChange={setAba}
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
      <div className="min-h-0 flex-1 overflow-y-auto pt-2 pb-2 [@media(max-height:500px)]:flex-none [@media(max-height:500px)]:overflow-visible">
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
  const { confirmarDescarte } = useRascunhoConfig();
  const { startTour } = useTour();
  const pipelinesQuery = usePipelines({ enabled: open });
  const pipelines = pipelinesQuery.data;
  const esperou = useEsperou(open && !pipelines);
  const pipeline = pipelines?.find((item) => item.id === pipelineId);
  const [renomeando, setRenomeando] = useState(false);
  const [aviso, setAviso] = useState(null);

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
        size="xl"
      >
        <SheetHeader className="pr-14">
          <SheetTitle>{pipeline ? `Funil ${pipeline.nome}` : 'Funil'}</SheetTitle>
          <SheetDescription>
            {podeEditar
              ? 'Etapas, automações e acesso do funil.'
              : 'Etapas, automações e acesso do funil, somente leitura.'}
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col px-6 pb-6">
          <div className="mb-2 flex flex-wrap items-start gap-2">
            <Button
              data-tour="funil-editor-ajuda"
              onClick={startTour}
              size="sm"
              type="button"
              variant="ghost"
            >
              <CircleHelp aria-hidden="true" />
              Ver tutorial do editor
            </Button>
            {podeEditar && pipeline && (
              <Button
                onClick={() => {
                  setAviso(null);
                  setRenomeando(true);
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                <Pencil aria-hidden="true" />
                Renomear funil
              </Button>
            )}
            {podeEditar && onDuplicado && pipeline && (
              <BotaoDuplicarFunil onDuplicado={onDuplicado} pipeline={pipeline} />
            )}
          </div>
          <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
          {conteudo}
        </div>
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
