/**
 * @file O painel do negócio (S2-013): o que abre ao clicar no card do quadro ou numa linha da
 * lista de Negócios. Sheet lateral em rota filha (`/crm/negocios/oportunidades/:id`, com o
 * `?pipeline=` e a visão na URL): link direto funciona, Esc e o voltar do navegador fecham e o
 * foco volta ao card. No topo, valor e etapa em destaque, com "Ganhou", "Perdeu", editar e
 * "Mover para…"; a próxima tarefa vem logo abaixo, e depois o resumo da pessoa com edição rápida e
 * o histórico recente. No "⋯": a ficha completa e "Novo negócio" (S2-006, a segunda venda para a
 * mesma pessoa, sem duplicá-la). "Ver no quadro" só aparece quando o quadro atrás não é o do
 * negócio (veio da lista, de um link ou ele mudou de funil).
 */
import { useState } from 'react';
import {
  ArrowRightLeft,
  ExternalLink,
  KanbanSquare,
  MoreHorizontal,
  Pencil,
  Plus,
  Shuffle,
} from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { FormSkeleton } from '@/components/loading-skeletons';
import { ModalPresence } from '@/components/motion/modal-presence';
import { StatusToast } from '@/components/status-toast';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useEsperou } from '@/hooks/use-esperou';
import { useAuth } from '@/hooks/useAuth';
import { podeVer, temFeature } from '@/lib/acesso';
import { cn } from '@/lib/utils';

import { CRM_FEATURES, ROTULO_SEM_RESPONSAVEL, ROTULO_USUARIO_REMOVIDO } from '../../constants';
import { useCampos } from '../../hooks/use-campos';
import { usePainelDoNegocio } from '../../hooks/use-painel-do-negocio';
import { usePipelines } from '../../hooks/use-pipelines';
import { useUsuarios } from '../../hooks/use-usuarios';
import {
  destinoDoCardNoQuadro,
  quadroMostraOCard,
  temCardNoQuadro,
} from '../../lib/card-no-quadro';
import { formatarMoeda } from '../../lib/formatadores';
import { colunasDoFunil, etapasFinais } from '../../lib/ganhou-perdeu';
import { negocioSemDados, podeAlterar, podeMudarStatus } from '../../lib/oportunidades';
import { destinoDaFichaCompleta, textoDaProbabilidade } from '../../lib/painel-negocio';
import { pipelinePrincipal } from '../../lib/pipelines';
import { funisDeDestino } from '../../lib/quadro';
import { idCardDoQuadro, ROTAS_CRM } from '../../rotas';
import { MudarStatusDialog } from '../oportunidades/mudar-status-dialog';
import { OportunidadeDialog } from '../oportunidades/oportunidade-dialog';
import { BotoesGanhouPerdeu } from '../quadro/botoes-ganhou-perdeu';
import { MoverFunilDialog } from '../quadro/mover-funil-dialog';
import { AgendamentosSecao } from './agendamentos-secao';
import { CriarTarefa } from './criar-tarefa';
import { OrcamentosSecao } from './orcamentos-secao';
import { ResumoDaPessoa } from './resumo-da-pessoa';
import { HistoricoRecente, ProximaTarefa } from './tarefa-e-historico';

// A cor do selo da etapa diz como o negócio está; em aberto, a cor neutra do sistema.
const SELO_DA_ETAPA = Object.freeze({ ganho: 'success', perdido: 'destructive' });

/** @param {{ rotulo: string, className?: string, children: import('react').ReactNode }} props */
function Dado({ rotulo, className, children }) {
  return (
    <div className={cn('grid content-start gap-0.5', className)}>
      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
      <dd className="min-w-0 break-words text-sm font-medium text-foreground">{children}</dd>
    </div>
  );
}

/**
 * Etapas para onde o negócio pode ir: as ativas do funil, menos a atual e as que os botões
 * "Ganhou" e "Perdeu" já cobrem.
 */
function etapasDeDestino(pipeline, atual) {
  const { ganho, perdido } = etapasFinais(colunasDoFunil(pipeline));
  const fora = new Set([atual, ganho?.ref, perdido?.ref]);

  return (pipeline?.status ?? []).filter((status) => status.ativo && !fora.has(status.key));
}

/**
 * O negócio: valor e etapa em destaque; embaixo, funil, responsável e probabilidade. O que o papel
 * não vê não vem do back e some daqui.
 */
function DadosDoNegocio({ oportunidade, pipeline, nomePorId }) {
  const probabilidade = textoDaProbabilidade(oportunidade);
  const responsavelId = oportunidade.responsavelId;
  const responsavel = responsavelId
    ? (nomePorId.get(responsavelId) ?? ROTULO_USUARIO_REMOVIDO)
    : ROTULO_SEM_RESPONSAVEL;
  const temValor = 'valor' in oportunidade;
  const temEtapa = 'etapaNome' in oportunidade;
  const selo = SELO_DA_ETAPA[oportunidade.categoria] ?? 'info';

  return (
    <div className="grid gap-4 rounded-xl border border-border bg-surface/60 p-4">
      {oportunidade.arquivadaEm && <Badge variant="outline">Arquivado</Badge>}
      {(temValor || temEtapa) && (
        <dl className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          {temValor && (
            <div className="grid min-w-0 gap-0.5">
              <dt className="text-xs text-muted-foreground">Valor</dt>
              <dd className="text-3xl leading-tight font-semibold tracking-tight break-words text-foreground tabular-nums">
                {formatarMoeda(oportunidade.valor) ?? '—'}
              </dd>
            </div>
          )}
          {temEtapa && (
            <div className="grid min-w-0 justify-items-start gap-1.5">
              <dt className="text-xs text-muted-foreground">Etapa</dt>
              <dd className="max-w-full">
                <Badge
                  className="h-auto min-h-7 max-w-full px-3 text-sm font-semibold wrap-anywhere whitespace-normal"
                  variant={selo}
                >
                  {oportunidade.etapaNome ?? '—'}
                </Badge>
              </dd>
            </div>
          )}
        </dl>
      )}
      <dl
        className={cn(
          'grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3',
          (temValor || temEtapa) && 'border-t border-border/60 pt-3',
        )}
      >
        <Dado rotulo="Funil">{pipeline?.nome ?? oportunidade.funilNome}</Dado>
        <Dado rotulo="Responsável">{responsavel}</Dado>
        {probabilidade && <Dado rotulo="Probabilidade">{probabilidade}</Dado>}
      </dl>
    </div>
  );
}

/** O "Mover para…" do card, no painel: as mesmas etapas e "Mover para outro funil…". */
function MenuMoverDoPainel({ etapas, temOutroFunil, onEtapa, onOutroFunil }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={buttonVariants({ variant: 'outline' })} title="Mover para…">
        <ArrowRightLeft aria-hidden="true" />
        Mover para…
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {etapas.map((etapa) => (
          <DropdownMenuItem key={etapa.key} onClick={() => onEtapa(etapa.key)}>
            {etapa.label}
          </DropdownMenuItem>
        ))}
        {temOutroFunil && (
          <>
            {etapas.length > 0 && <DropdownMenuSeparator />}
            <DropdownMenuItem onClick={onOutroFunil}>
              <Shuffle aria-hidden="true" />
              Mover para outro funil…
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SheetDoNegocio({ oportunidadeId }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [aberto, setAberto] = useState(true);
  const [editando, setEditando] = useState(false);
  const [sujo, setSujo] = useState(false);
  const [descartando, setDescartando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [mudandoEtapa, setMudandoEtapa] = useState(null);
  const [movendoFunil, setMovendoFunil] = useState(false);
  // `undefined` = fechado; `null` = criando outro; objeto = editando.
  const [noDialog, setNoDialog] = useState(undefined);
  const query = usePainelDoNegocio(oportunidadeId);
  const camposQuery = useCampos();
  const pipelinesQuery = usePipelines();
  const { usuarios, nomePorId } = useUsuarios();
  const painel = query.data;
  const esperou = useEsperou(!painel);
  const oportunidade = painel?.oportunidade;
  const pipelines = pipelinesQuery.data ?? [];
  const pipeline = pipelines.find((item) => item.id === oportunidade?.pipelineId);
  const campos = camposQuery.data ?? [];
  const podeMover =
    Boolean(oportunidade) &&
    !oportunidade.arquivadaEm &&
    'etapaNome' in oportunidade &&
    podeMudarStatus(campos);
  const etapas = podeMover ? etapasDeDestino(pipeline, oportunidade.status) : [];
  const temOutroFunil = podeMover && funisDeDestino(pipelines, oportunidade.pipelineId).length > 0;
  // Segunda venda: outra oportunidade para a mesma pessoa (pessoa anonimizada não ganha nenhuma).
  const podeCriarOutra =
    Boolean(painel?.pessoa) && !painel.pessoa.anonimizado_em && Boolean(camposQuery.data);
  const podeCriarTarefa =
    temFeature(user, CRM_FEATURES.ATIVIDADES) &&
    Boolean(painel?.pessoa) &&
    !painel.pessoa.anonimizado_em;
  // Este ainda está vazio: completa ele antes de abrir outro.
  const semDados = Boolean(oportunidade) && negocioSemDados(oportunidade);
  const podeEditar =
    Boolean(painel?.pessoa) &&
    Boolean(camposQuery.data) &&
    podeAlterar(oportunidade, painel.pessoa);
  // "Ver no quadro" só quando o quadro atrás não mostra este card: fechar já leva até ele.
  const verNoQuadro =
    podeVer({ moduleKey: 'kanban_universal' }, user) &&
    temCardNoQuadro(oportunidade, pipelines) &&
    !quadroMostraOCard(location.search, oportunidade, pipelinePrincipal(pipelines)?.id)
      ? destinoDoCardNoQuadro(oportunidade)
      : null;
  // Aberto pelo card ou pela linha (a rota guarda o foco): fechar volta uma entrada, e o voltar
  // do navegador faz o mesmo. Link direto não tem para onde voltar: vai para Negócios.
  const abertoPorDentro = Boolean(location.state?.focoAoFechar);

  function pedirFechar() {
    if (editando && sujo) {
      setDescartando(true);
    } else {
      setAberto(false);
    }
  }

  function aoFechar() {
    if (abertoPorDentro) {
      navigate(-1);
    } else {
      navigate({ pathname: ROTAS_CRM.NEGOCIOS, search: location.search }, { replace: true });
    }
  }

  function abrirFicha() {
    const { to, state } = destinoDaFichaCompleta({
      leadId: oportunidade.leadId,
      oportunidadeId,
      search: location.search,
      focoAoFechar: location.state?.focoAoFechar,
    });

    navigate(to, { state, replace: true });
  }

  function irParaOQuadro() {
    navigate(verNoQuadro.to, { state: verNoQuadro.state, replace: true });
  }

  const erro = query.error ?? camposQuery.error;
  let corpo;

  if (erro) {
    corpo = <ApiErrorAlert className="mx-6 mt-4" error={erro} id="painel-negocio-erro" />;
  } else if (!painel) {
    corpo = (
      <div className="px-6 py-5">
        <FormSkeleton fields={5} label="Carregando negócio…" />
      </div>
    );
  } else {
    corpo = (
      <div
        className={cn(
          // Uma linha separa cada assunto do painel.
          'grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-6 py-5',
          '[&>section]:border-t [&>section]:border-border/70 [&>section]:pt-5',
          esperou && 'flow-aparece',
        )}
      >
        <DadosDoNegocio nomePorId={nomePorId} oportunidade={oportunidade} pipeline={pipeline} />
        {/* O respiro menor dos botões deixa todos numa linha só no computador. */}
        <div className="flex flex-wrap gap-2 sm:gap-1.5 sm:[&_button]:px-2.5">
          {podeMover && (
            <BotoesGanhouPerdeu
              className="w-full sm:w-auto"
              negocio={{
                entidadeId: oportunidade.id,
                leadId: oportunidade.leadId,
                titulo: oportunidade.titulo || oportunidade.pessoaNome,
                atualizadoEm: oportunidade.atualizadaEm,
                colunaRef: oportunidade.status,
                valor: oportunidade.valor,
              }}
              onConcluido={(texto) => {
                setAviso(texto);
                query.refetch();
              }}
              quadroRef={oportunidade.pipelineId}
            />
          )}
          {podeEditar && (
            <Button
              onClick={() => setNoDialog(oportunidade)}
              type="button"
              variant={semDados ? 'default' : 'outline'}
            >
              <Pencil aria-hidden="true" />
              {semDados ? 'Preencher negócio' : 'Editar negócio'}
            </Button>
          )}
          {(etapas.length > 0 || temOutroFunil) && (
            <MenuMoverDoPainel
              etapas={etapas}
              onEtapa={(key) => setMudandoEtapa(key)}
              onOutroFunil={() => setMovendoFunil(true)}
              temOutroFunil={temOutroFunil}
            />
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Mais ações do negócio"
              className={buttonVariants({ variant: 'ghost', size: 'icon' })}
            >
              <MoreHorizontal aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onClick={abrirFicha}>
                <ExternalLink aria-hidden="true" />
                Abrir ficha completa
              </DropdownMenuItem>
              {podeCriarOutra && !semDados && (
                <DropdownMenuItem onClick={() => setNoDialog(null)}>
                  <Plus aria-hidden="true" />
                  Novo negócio
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          {verNoQuadro && (
            <Button onClick={irParaOQuadro} type="button" variant="outline">
              <KanbanSquare aria-hidden="true" />
              Ver no quadro
            </Button>
          )}
        </div>
        <ProximaTarefa
          acao={
            podeCriarTarefa && (
              <CriarTarefa
                leadId={oportunidade.leadId}
                onCriada={(texto) => {
                  setAviso(texto);
                  query.refetch();
                }}
              />
            )
          }
          tarefa={painel.proximaTarefa}
        />
        <ResumoDaPessoa
          editando={editando}
          nomePorId={nomePorId}
          onEditar={() => {
            setAviso(null);
            setEditando(true);
          }}
          onFecharEdicao={() => {
            setEditando(false);
            setSujo(false);
          }}
          onSalvo={async (texto) => {
            await query.refetch();
            setAviso(texto);
          }}
          onSujo={setSujo}
          pessoa={painel.pessoa}
          responsavelDoNegocio={oportunidade.responsavelId ?? null}
          usuarios={usuarios}
        />
        <AgendamentosSecao oportunidadeId={oportunidadeId} />
        <OrcamentosSecao
          onAviso={setAviso}
          oportunidadeId={oportunidadeId}
          somenteLeitura={Boolean(oportunidade.arquivadaEm)}
        />
        <HistoricoRecente historico={painel.historico} />
      </div>
    );
  }

  return (
    <Sheet
      onOpenChange={(proximo) => !proximo && pedirFechar()}
      onOpenChangeComplete={(proximo) => !proximo && aoFechar()}
      open={aberto}
    >
      <SheetContent
        className="gap-0 p-0"
        data-testid="painel-negocio"
        // Devolve o foco ao card ou à linha; por link direto, ao card do negócio se o quadro atrás o
        // mostra; se sumiu (o negócio mudou de funil), o padrão.
        finalFocus={() =>
          document.getElementById(location.state?.focoAoFechar ?? idCardDoQuadro(oportunidadeId)) ??
          true
        }
        size="lg"
      >
        <SheetHeader className="border-b border-border pr-14">
          <SheetTitle className="wrap-anywhere">
            {oportunidade?.titulo || oportunidade?.pessoaNome || 'Negócio'}
          </SheetTitle>
          <SheetDescription className="wrap-anywhere">
            {oportunidade
              ? oportunidade.titulo
                ? oportunidade.pessoaNome
                : 'Resumo do negócio e do lead.'
              : 'Resumo do negócio e do lead.'}
          </SheetDescription>
        </SheetHeader>
        <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
        {corpo}
      </SheetContent>

      {oportunidade && (
        <>
          <MudarStatusDialog
            campos={campos}
            leadId={oportunidade.leadId}
            onOpenChange={(open) => !open && setMudandoEtapa(null)}
            onSalvo={setAviso}
            oportunidade={mudandoEtapa ? oportunidade : null}
            pipelines={pipelines}
            statusInicial={mudandoEtapa ?? undefined}
          />
          {(podeEditar || podeCriarOutra) && (
            <OportunidadeDialog
              campos={campos}
              lead={painel.pessoa}
              onOpenChange={(open) => !open && setNoDialog(undefined)}
              onSalvo={(texto) => {
                if (texto) {
                  setAviso(texto);
                  query.refetch();
                }
              }}
              open={noDialog !== undefined}
              oportunidade={noDialog}
              pipelineInicial={oportunidade.pipelineId}
              pipelines={pipelines}
            />
          )}
          {temOutroFunil && (
            <MoverFunilDialog
              aberto={movendoFunil}
              aoMover={() => query.refetch()}
              card={{
                entidadeId: oportunidade.id,
                leadId: oportunidade.leadId,
                titulo: oportunidade.titulo || oportunidade.pessoaNome,
                atualizadoEm: oportunidade.atualizadaEm,
              }}
              colunaRef={oportunidade.status}
              onOpenChange={setMovendoFunil}
              quadroRef={oportunidade.pipelineId}
            />
          )}
        </>
      )}

      <ModalPresence>
        {descartando && (
          <ConfirmationDialog
            cancelLabel="Continuar editando"
            confirmLabel="Descartar alterações"
            pendingLabel="Descartando…"
            description="As alterações não salvas deste lead serão perdidas."
            onClose={() => setDescartando(false)}
            onConfirm={() => {
              setDescartando(false);
              setSujo(false);
              setAberto(false);
            }}
            title="Descartar alterações?"
          />
        )}
      </ModalPresence>
    </Sheet>
  );
}

/** O painel do negócio: um Sheet por negócio (`key`), recomeçando o estado ao trocar de id. */
export function PainelNegocio() {
  const { oportunidadeId } = useParams();

  return <SheetDoNegocio key={oportunidadeId} oportunidadeId={oportunidadeId} />;
}
