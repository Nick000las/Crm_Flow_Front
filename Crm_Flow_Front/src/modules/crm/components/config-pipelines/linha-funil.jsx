/**
 * @file Um funil na lista de Configurações › Funis: resumo, Editar, Duplicar, Ativo e Excluir. As
 * etapas, o nome, a automação e o acesso se editam só no editor do funil.
 */
import { useState } from 'react';
import { Eye, Pencil, Trash2 } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';

import { ROTULOS_TIPO_PIPELINE } from '../../constants';
import { useAtualizarPipeline } from '../../hooks/use-pipelines';
import { motivoNaoDesativa, motivoNaoExclui } from '../../lib/pipelines';
import { idEditarFunil } from '../../rotas';
import { BotaoIcone } from '../botao-icone';
import { ControleTravado } from '../controle-travado';
import { BotaoDuplicarFunil } from '../funil-editor/botao-duplicar-funil';
import { ExcluirPipelineDialog } from './excluir-pipeline-dialog';

const contagem = (total) =>
  total === 1 ? '1 negócio' : `${total.toLocaleString('pt-BR')} negócios`;

/** Desativar mantém os negócios e impede criar novos; excluir, só sem negócios. */
function AtivoEExcluir({ pipeline, pipelines, onAviso }) {
  const atualizar = useAtualizarPipeline();
  const [desativando, setDesativando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const motivoAtivo = motivoNaoDesativa(pipeline);
  const motivoExcluir = motivoNaoExclui(pipeline, pipelines);
  const ativo = atualizar.isPending ? atualizar.variables.parcial.ativo : pipeline.ativo;
  const idBase = `pipeline-${pipeline.id}`;

  return (
    <>
      <ControleTravado motivo={motivoAtivo} motivoId={`${idBase}-ativo-motivo`}>
        <label className="flex items-center gap-2 text-sm" htmlFor={`${idBase}-ativo`}>
          <Switch
            aria-describedby={motivoAtivo ? `${idBase}-ativo-motivo` : undefined}
            checked={ativo}
            className={motivoAtivo ? 'pointer-events-none' : undefined}
            disabled={atualizar.isPending || Boolean(motivoAtivo)}
            id={`${idBase}-ativo`}
            onCheckedChange={(proximo) =>
              proximo
                ? atualizar.mutate({ id: pipeline.id, parcial: { ativo: true } })
                : setDesativando(true)
            }
          />
          Ativo<span className="sr-only">: {pipeline.nome}</span>
        </label>
      </ControleTravado>
      <ControleTravado motivo={motivoExcluir} motivoId={`${idBase}-excluir-motivo`}>
        <BotaoIcone
          aria-describedby={motivoExcluir ? `${idBase}-excluir-motivo` : undefined}
          className={motivoExcluir ? 'pointer-events-none' : undefined}
          disabled={Boolean(motivoExcluir)}
          icone={Trash2}
          onClick={() => setExcluindo(true)}
          rotulo={`Excluir funil ${pipeline.nome}`}
          variant="destructive"
        />
      </ControleTravado>

      <ApiErrorAlert
        className="basis-full"
        error={atualizar.error}
        id={`${idBase}-ativo-erro`}
        title="Não foi possível mudar o funil"
      />

      {desativando && (
        <ConfirmationDialog
          confirmLabel="Desativar funil"
          description="Os negócios existentes são mantidos, mas não será possível criar novos neste funil até reativá-lo."
          onClose={() => setDesativando(false)}
          onConfirm={async () => {
            await atualizar.mutateAsync({ id: pipeline.id, parcial: { ativo: false } });
            onAviso('Funil desativado.');
          }}
          pendingLabel="Desativando…"
          title={`Desativar “${pipeline.nome}”?`}
        />
      )}
      <ExcluirPipelineDialog
        onExcluido={(nome) => onAviso(`Funil "${nome}" excluído.`)}
        onOpenChange={setExcluindo}
        open={excluindo}
        pipeline={pipeline}
      />
    </>
  );
}

/**
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   pipelines: import('../../api/pipelines.api').Pipeline[],
 *   podeEditar: boolean,
 *   onAviso: (texto: string | null) => void,
 *   onEditar: () => void,
 *   onDuplicado: (copia: import('../../api/pipelines.api').Pipeline) => void,
 * }} props
 */
export function LinhaFunil({ pipeline, pipelines, podeEditar, onAviso, onEditar, onDuplicado }) {
  const Icone = podeEditar ? Pencil : Eye;

  return (
    <Card
      as="li"
      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
      layout="plain"
    >
      <div className="grid min-w-0 gap-0.5">
        <h3 className="text-sm font-semibold break-words">{pipeline.nome}</h3>
        <p className="text-sm text-muted-foreground">
          {ROTULOS_TIPO_PIPELINE[pipeline.tipo]}
          {pipeline.padrao && ' · Padrão'}
          {!pipeline.ativo && ' · Inativo'}
          {!pipeline.visivelOperador && ' · Oculto para operadores'}
          {' · '}
          <span className="tabular-nums">{contagem(pipeline.oportunidades)}</span>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          id={idEditarFunil(pipeline.id)}
          onClick={onEditar}
          size="sm"
          type="button"
          variant="outline"
        >
          <Icone aria-hidden="true" />
          {podeEditar ? 'Editar' : 'Ver'}
          <span className="sr-only"> funil {pipeline.nome}</span>
        </Button>
        {podeEditar && (
          <>
            <BotaoDuplicarFunil comNome onDuplicado={onDuplicado} pipeline={pipeline} />
            <AtivoEExcluir onAviso={onAviso} pipeline={pipeline} pipelines={pipelines} />
          </>
        )}
      </div>
    </Card>
  );
}
