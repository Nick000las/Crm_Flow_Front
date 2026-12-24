/**
 * @file Uma oportunidade. Toda chave comercial é opcional: campo oculto para o papel não vem.
 * Sem um handler (arquivada, lead anonimizado, sem permissão), o botão dele some.
 */
import {
  Archive,
  ArchiveRestore,
  ArrowRightLeft,
  KanbanSquare,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { textoDaOrigem } from '@/lib/origem-whatsapp';
import { cn } from '@/lib/utils';

import { ROTULO_USUARIO_REMOVIDO } from '../../constants';
import { formatarData, formatarMoeda } from '../../lib/formatadores';
import { humanizar, rotuloOpcao } from '../../lib/opcoes';
import { campoDoMotivo } from '../../lib/oportunidades';
import { statusDoPipeline } from '../../lib/pipelines';
import { textoDaProbabilidade } from '../../lib/probabilidade';
import { BotaoIcone } from '../botao-icone';
import { OpcaoBadge } from '../opcao-badge';

const DADO = 'tabular-nums';

function Detalhe({ rotulo, children }) {
  return (
    <>
      <dt className="text-muted-foreground">{rotulo}</dt>
      <dd>{children}</dd>
    </>
  );
}

/**
 * Uma oportunidade. Toda chave comercial é opcional: campo oculto para o papel
 * não vem. Sem um handler (arquivada, lead anonimizado, sem permissão), o botão
 * dele some.
 *
 * @param {{
 *   oportunidade: import('../../api/oportunidades.api').Oportunidade,
 *   pipelines: import('../../api/pipelines.api').Pipeline[],
 *   campos: import('../../types').Campo[],
 *   nomePorId: Map<string, string>,
 *   onEditar?: () => void,
 *   onMudarStatus?: () => void,
 *   onArquivar?: () => void,
 *   onDesarquivar?: () => void,
 *   onExcluir?: () => void,
 *   destinoNoQuadro?: { to: { pathname: string, search: string }, state: object } | null,
 * }} props `destinoNoQuadro` (S2-006): o link "Ver no quadro", que leva ao card no funil dele
 */
export function ItemOportunidade({
  oportunidade,
  pipelines,
  campos,
  nomePorId,
  destacada = false,
  onEditar,
  onMudarStatus,
  onArquivar,
  onDesarquivar,
  onExcluir,
  destinoNoQuadro = null,
}) {
  const pipeline = pipelines.find((item) => item.id === oportunidade.pipelineId);
  const pipelineNome = pipeline?.nome ?? 'Funil removido';
  const titulo = oportunidade.titulo || 'Negócio sem título';
  const status = oportunidade.status
    ? (statusDoPipeline(pipelines, oportunidade.pipelineId, oportunidade.status) ?? {
        label: humanizar(oportunidade.status),
        color: null,
        category: oportunidade.categoria,
        ativo: true,
      })
    : null;
  const valor = formatarMoeda(oportunidade.valor);
  const probabilidade = textoDaProbabilidade(oportunidade);
  const previsao = formatarData(oportunidade.dataPrevistaFechamento);
  const ganhaEm = formatarData(oportunidade.ganhaEm);
  const perdidaEm = formatarData(oportunidade.perdidaEm);
  const motivo = oportunidade.motivoPerda
    ? rotuloOpcao(oportunidade.motivoPerda, campoDoMotivo(campos) ?? undefined)
    : null;
  const origem = textoDaOrigem(oportunidade.origemCodigo, oportunidade.origemDetalhe);
  const responsavel = oportunidade.responsavelId
    ? (nomePorId.get(oportunidade.responsavelId) ?? ROTULO_USUARIO_REMOVIDO)
    : null;

  const temMenuSecundario = Boolean(onArquivar || onDesarquivar || onExcluir);

  return (
    <ItemRecolhivel
      as="li"
      className="pb-2.5"
      data-item-animado={oportunidade.id}
      id={`oportunidade-item-${oportunidade.id}`}
    >
      <div
        className={cn(
          'surface-subtle p-3.5 transition-colors hover:border-border-strong',
          destacada && 'border-primary/45 bg-primary/5',
        )}
      >
        {/* Ganhar, perder ou editar muda as linhas do cartão: a altura vai junto. */}
        <AlturaNaTroca chave={oportunidade.atualizadaEm ?? ''} className="grid gap-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="grid min-w-0 grow basis-full gap-1 sm:basis-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-sm font-medium break-words">{titulo}</p>
                {destacada && (
                  <span className="inline-flex items-center rounded-md border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-3xs font-semibold text-primary">
                    Negócio aberto
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {status && <OpcaoBadge opcao={status} />}
                <span className="text-xs text-muted-foreground">{pipelineNome}</span>
                {oportunidade.arquivadaEm && (
                  <span className="text-xs text-muted-foreground">· Arquivado</span>
                )}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1">
              {destinoNoQuadro && (
                <Link
                  aria-label={`Ver ${titulo} no quadro`}
                  className={buttonVariants({ size: 'xs', variant: 'outline' })}
                  state={destinoNoQuadro.state}
                  to={destinoNoQuadro.to}
                >
                  <KanbanSquare className="size-3.5" aria-hidden="true" />
                  Ver no quadro
                </Link>
              )}
              {onMudarStatus && (
                <Button
                  aria-label={`Mudar etapa de ${titulo}`}
                  onClick={onMudarStatus}
                  size="xs"
                  type="button"
                  variant="outline"
                >
                  <ArrowRightLeft className="size-3.5" aria-hidden="true" />
                  Mudar etapa
                </Button>
              )}
              {onEditar && (
                <BotaoIcone icone={Pencil} onClick={onEditar} rotulo={`Editar ${titulo}`} />
              )}
              {temMenuSecundario && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label={`Mais ações de ${titulo}`}
                    className={buttonVariants({ variant: 'ghost', size: 'icon-xs' })}
                  >
                    <MoreHorizontal className="size-4" aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44 ring-border">
                    {onArquivar && (
                      <DropdownMenuItem onClick={onArquivar}>
                        <Archive aria-hidden="true" />
                        Arquivar
                      </DropdownMenuItem>
                    )}
                    {onDesarquivar && (
                      <DropdownMenuItem onClick={onDesarquivar}>
                        <ArchiveRestore aria-hidden="true" />
                        Desarquivar
                      </DropdownMenuItem>
                    )}
                    {onExcluir && (
                      <DropdownMenuItem onClick={onExcluir} variant="destructive">
                        <Trash2 aria-hidden="true" />
                        Mover para a lixeira
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>

          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-sm">
            {valor && (
              <Detalhe rotulo="Valor">
                <span className={DADO}>{valor}</span>
              </Detalhe>
            )}
            {probabilidade && (
              <Detalhe rotulo="Probabilidade">
                <span className={DADO}>{probabilidade.valor}</span>
                {probabilidade.doStatus && (
                  <span className="text-muted-foreground"> (padrão da etapa)</span>
                )}
              </Detalhe>
            )}
            {responsavel && <Detalhe rotulo="Responsável">{responsavel}</Detalhe>}
            {origem && (
              <Detalhe rotulo="Origem">
                <span data-testid="origem-da-oportunidade">{origem}</span>
              </Detalhe>
            )}
            {previsao && (
              <Detalhe rotulo="Previsão">
                <span className={DADO}>{previsao}</span>
              </Detalhe>
            )}
            {ganhaEm && (
              <Detalhe rotulo="Ganho em">
                <span className={DADO}>{ganhaEm}</span>
              </Detalhe>
            )}
            {perdidaEm && (
              <Detalhe rotulo="Perdido em">
                <span className={DADO}>{perdidaEm}</span>
              </Detalhe>
            )}
            {motivo && <Detalhe rotulo="Motivo">{motivo}</Detalhe>}
          </dl>

          {oportunidade.origemReabertaEm && (
            <p className="rounded-lg border border-border bg-surface px-3 py-2 text-sm">
              A venda que originou este atendimento foi reaberta.
            </p>
          )}
        </AlturaNaTroca>
      </div>
    </ItemRecolhivel>
  );
}
