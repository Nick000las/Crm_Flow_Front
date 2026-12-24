/**
 * @file Configurações › Funis: a lista de funis. Tudo de um funil se edita no editor, que abre pela
 * URL (`?pipeline=&editar=funil`). Todos leem; alterar, só gestão.
 */
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api';

import { PAPEIS_GESTAO } from '../../constants';
import { useEditorDeFunil } from '../../hooks/use-editor-de-funil';
import { useModelosDeFunil, usePipelines } from '../../hooks/use-pipelines';
import { avisoDeFunilDuplicado, searchDaCopia } from '../../lib/duplicar-funil';
import { estadoDoLimite, searchDoFunilCriado } from '../../lib/modelos-de-funil';
import { idEditarFunil } from '../../rotas';
import { ControleTravado } from '../controle-travado';
import { FunilEditor } from '../funil-editor/funil-editor';
import { LinhaFunil } from './linha-funil';
import { NovoFunilDialog } from './novo-funil-dialog';

const PARAM_PIPELINE = 'pipeline';

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState somenteLeitor label="Carregando funis…" />
      {Array.from({ length: 5 }, (_, indice) => (
        <Skeleton className="h-11" key={indice} />
      ))}
    </div>
  );
}

/**
 * Configurações › Funis: a lista de funis e o editor de cada um. Todos leem;
 * alterar, só gestão.
 */
export function SecaoPipelines() {
  const { user } = useAuth();
  const podeEditar = podeVer({ roles: PAPEIS_GESTAO }, user);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const pipelinesQuery = usePipelines();
  const modelosQuery = useModelosDeFunil({ enabled: podeEditar });
  const [criando, setCriando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const editor = useEditorDeFunil();
  // Só o que chegou depois do esqueleto esmaece: com o cache, a troca de seção já anima.
  const [esperou] = useState(pipelinesQuery.isPending);

  if (isAccessError(pipelinesQuery.error)) {
    return <AcessoIndisponivel error={pipelinesQuery.error} />;
  }

  if (pipelinesQuery.error) {
    return <ApiErrorAlert error={pipelinesQuery.error} id="config-pipelines-carregar-erro" />;
  }

  if (pipelinesQuery.isPending) {
    return <Carregando />;
  }

  const pipelines = pipelinesQuery.data;
  const atual =
    pipelines.find((pipeline) => pipeline.id === searchParams.get(PARAM_PIPELINE)) ?? pipelines[0];
  const limite = estadoDoLimite(modelosQuery.data);
  const motivoNovo = limite.motivo;

  function aoDuplicar(copia) {
    setAviso(avisoDeFunilDuplicado(copia.nome));
    navigate({ search: searchDaCopia(searchParams.toString(), copia.id) });
  }

  return (
    <div className={cn('flex flex-col gap-4', esperou && 'flow-aparece')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        {podeEditar && (
          <p className="max-w-2xl text-sm text-muted-foreground">
            Edite um funil para mudar nome, etapas, automações e acesso.
          </p>
        )}
        {podeEditar && (
          <div className="flex items-center gap-3">
            {limite.resumo && (
              <span className="flow-aparece text-xs text-muted-foreground">{limite.resumo}</span>
            )}
            <ControleTravado motivo={motivoNovo} motivoId="pipeline-novo-motivo">
              <Button
                aria-describedby={motivoNovo ? 'pipeline-novo-motivo' : undefined}
                className={motivoNovo ? 'pointer-events-none' : undefined}
                disabled={limite.noLimite}
                onClick={() => {
                  setAviso(null);
                  setCriando(true);
                }}
              >
                <Plus aria-hidden="true" />
                Novo funil
              </Button>
            </ControleTravado>
          </div>
        )}
      </div>

      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />

      <ListaQueAbre aria-label="Funis" className="-mb-3" ordem={pipelines.map(({ id }) => id)}>
        {pipelines.map((pipeline) => (
          <ItemRecolhivel as="li" data-item-animado={pipeline.id} key={pipeline.id}>
            <div className="pb-3">
              <LinhaFunil
                onAviso={setAviso}
                onDuplicado={aoDuplicar}
                onEditar={() => {
                  setAviso(null);
                  editor.abrirFunil(pipeline.id);
                }}
                pipeline={pipeline}
                pipelines={pipelines}
                podeEditar={podeEditar}
              />
            </div>
          </ItemRecolhivel>
        ))}
      </ListaQueAbre>

      <FunilEditor
        focoAoFechar={atual ? idEditarFunil(atual.id) : undefined}
        onClose={editor.fechar}
        onDuplicado={aoDuplicar}
        open={editor.aberto && Boolean(atual)}
        pipelineId={atual?.id}
        podeEditar={podeEditar}
      />

      <NovoFunilDialog
        onCriado={(criado, nome) => {
          setAviso(`Funil "${nome}" criado.`);
          navigate({ search: searchDoFunilCriado(searchParams.toString(), criado.id) });
        }}
        onOpenChange={setCriando}
        open={criando}
      />
    </div>
  );
}
