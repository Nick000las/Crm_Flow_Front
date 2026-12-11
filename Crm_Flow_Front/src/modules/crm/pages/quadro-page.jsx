/**
 * @file Apresenta o quadro comercial do CRM e coordena a movimentação de cards pelo provedor de
 * entidades.
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  closestCorners,
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { KanbanSquare } from 'lucide-react';
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { BoardSkeleton } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { canScrollDragArea, dragBoundsModifier } from '@/lib/drag-bounds';
import { isAccessError, toApiError } from '@/services/api';

import { FiltroComCampoOculto } from '../components/filtro-com-campo-oculto';
import { CamposObrigatoriosDialog } from '../components/quadro/campos-obrigatorios-dialog';
import { CardArrastado } from '../components/quadro/card-quadro';
import { ColunaEntrada } from '../components/quadro/coluna-entrada';
import { ColunaQuadro } from '../components/quadro/coluna-quadro';
import { FiltrosDoQuadro } from '../components/quadro/filtros-do-quadro';
import { NovoCardDialog } from '../components/quadro/novo-card-dialog';
import { useCampos } from '../hooks/use-campos';
import { useEstadoLista } from '../hooks/use-estado-lista';
import { useFiltroPermitido } from '../hooks/use-filtro-permitido';
import { useOrdemDoQuadro } from '../hooks/use-ordem-do-quadro';
import { usePipelines } from '../hooks/use-pipelines';
import { useCardsDaColuna, useColunasDoQuadro, useMoverCard } from '../hooks/use-quadro';
import { useTempoRealDoQuadro } from '../hooks/use-tempo-real-do-quadro';
import { useUsuarios } from '../hooks/use-usuarios';
import { ehColunaDeEntrada } from '../lib/entrada-do-quadro';
import { chavesComErro, chavesForaDosCampos, filtroSemChaves } from '../lib/filtro';
import { podeMudarStatus } from '../lib/oportunidades';
import { statusDoPipeline } from '../lib/pipelines';
import { CODIGO_CAMPOS_OBRIGATORIOS } from '../lib/quadro';
import { avisoDoMovimento, montarConsulta } from '../lib/quadro-consulta';
import { ABAS_LEAD, idCardDoQuadro, ROTAS_CRM } from '../rotas';

const CAMPOS_VAZIOS = [];
const STATUS_NAO_ENCONTRADO = 404;
// Distância curta para arraste ágil sem capturar cliques no título.
const DISTANCIA_MINIMA_PX = 5;

/** Prioriza a coluna sob o ponteiro e cai para `closestCorners` ao arrastar perto das bordas. */
function detectarColunaDeDestino(args) {
  const sobPonteiro = pointerWithin(args);

  return sobPonteiro.length > 0 ? sobPonteiro : closestCorners(args);
}

function Carregando() {
  return <BoardSkeleton label="Carregando quadro…" />;
}

function QuadroIndisponivel() {
  return (
    <EmptyState
      description="Este funil foi desativado ou não está disponível para você."
      icon={KanbanSquare}
      title="Quadro indisponível"
    >
      <Link className={buttonVariants({ variant: 'outline' })} to={ROTAS_CRM.NEGOCIOS}>
        Abrir o funil principal
      </Link>
    </EmptyState>
  );
}

/**
 * Quadro comercial: um funil, com cada etapa em uma coluna; é a visão Quadro de Negócios
 * (`negocios-page.jsx`, que cuida do cabeçalho, do seletor de funil, do editor e da ficha por
 * cima). Busca e filtro moram na URL, como na lista; quem filtra e ordena é o servidor. O socket
 * vem do `KanbanLayout`, pelo `Outlet`: o CRM não importa o Kanban.
 *
 * @param {{ quadroRef: string }} props `quadroRef`: o id do funil
 */
export default function QuadroPage({ quadroRef }) {
  const boardBoundary = useRef(null);
  const limitDrag = useCallback(
    (args) => dragBoundsModifier(() => boardBoundary.current)(args),
    [],
  );
  const { user } = useAuth();
  const { state, search } = useLocation();
  const socket = useOutletContext()?.socket;
  const navigate = useNavigate();
  const colunasQuery = useColunasDoQuadro(quadroRef);
  const pipelinesQuery = usePipelines();
  const camposQuery = useCampos();
  const { estado: estadoDaUrl, atualizar } = useEstadoLista();
  const { filtro, comValor, camposDoFiltro } = useFiltroPermitido(
    estadoDaUrl.filtro,
    camposQuery.data,
  );
  const campos = camposQuery.data ?? CAMPOS_VAZIOS;
  const { ordem, escolher: escolherOrdem } = useOrdemDoQuadro(user?.tenantId, quadroRef, campos);
  const estado = useMemo(() => ({ ...estadoDaUrl, filtro }), [estadoDaUrl, filtro]);
  // Sem `/fields`, não se sabe o que o papel pode pedir: as colunas esperam, em
  // vez de buscar duas vezes ou levar um 400 pela ordem salva.
  const consulta = camposQuery.data ? montarConsulta(estado, ordem) : null;
  const { usuarios, nomePorId } = useUsuarios();
  const mover = useMoverCard(quadroRef, consulta);
  const [arrastado, setArrastado] = useState(null);
  const { semAcesso } = useTempoRealDoQuadro({
    socket,
    quadroRef,
    consulta,
    ocupado: Boolean(arrastado) || mover.isPending,
  });
  const [pendencia, setPendencia] = useState(null);
  const [adicionandoEm, setAdicionandoEm] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [erroAoMover, setErroAoMover] = useState(null);

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: DISTANCIA_MINIMA_PX } }),
  );

  const colunas = colunasQuery.data;
  // A mesma query da primeira coluna, sem outra requisição: um filtro recusado
  // vem igual em todas, e vira um aviso só.
  const erroDosCards = useCardsDaColuna(quadroRef, colunas?.[0]?.ref, consulta).error;
  const errosDeFiltro = chavesComErro(erroDosCards?.fields);
  const ocultosNoFiltro = chavesForaDosCampos(erroDosCards?.fields, campos);
  const pipeline = pipelinesQuery.data?.find((item) => item.id === quadroRef);
  // Criar na coluna escolhe um status. Arrastar é por card (`podeMover`).
  const podeAdicionar = podeMudarStatus(campos);

  function moverCard(card, de, destino, { devolverFoco = false } = {}) {
    setAviso(null);
    setErroAoMover(null);

    // O ref da coluna é a key do status, e o quadro é o pipeline.
    const padraoDoDestino = statusDoPipeline(
      pipelinesQuery.data ?? [],
      quadroRef,
      destino.ref,
    )?.probabilidadePadrao;

    mover.mutate(
      { card, de, para: destino.ref },
      {
        onSuccess: (resposta) => setAviso(avisoDoMovimento(resposta, padraoDoDestino)),
        onError: (error) => {
          const erro = toApiError(error);

          if (erro.code === CODIGO_CAMPOS_OBRIGATORIOS) {
            setPendencia({ card, de, destino, erro, padraoDoDestino });
          } else {
            setErroAoMover(erro);
          }
        },
      },
    );

    if (devolverFoco) {
      // O card remontou na outra coluna: o foco iria para o `body`.
      requestAnimationFrame(() =>
        document.getElementById(idCardDoQuadro(card.entidadeId))?.focus(),
      );
    }
  }

  function aoSoltar({ active, over }) {
    setArrastado(null);

    const destino = over?.data.current?.coluna;
    const { card, colunaRef } = active.data.current;

    if (destino && destino.ref !== colunaRef) {
      moverCard(card, colunaRef, destino);
    }
  }

  function abrirCard(card) {
    navigate(
      { pathname: `${ROTAS_CRM.NEGOCIOS}/leads/${encodeURIComponent(card.leadId)}`, search },
      {
        state: {
          aba: ABAS_LEAD.OPORTUNIDADES,
          oportunidadeId: card.entidadeId,
          focoAoFechar: idCardDoQuadro(card.entidadeId),
        },
      },
    );
  }

  const erroDoFiltro = errosDeFiltro.size > 0 ? erroDosCards : null;
  const erro = colunasQuery.error ?? camposQuery.error ?? erroDoFiltro;

  let conteudo;

  if (isAccessError(erro)) {
    conteudo = <AcessoIndisponivel error={erro} />;
  } else if (semAcesso || erro?.status === STATUS_NAO_ENCONTRADO) {
    conteudo = <QuadroIndisponivel />;
  } else if (ocultosNoFiltro.length > 0) {
    conteudo = (
      <FiltroComCampoOculto
        onTirar={() => atualizar({ filtro: filtroSemChaves(estado.filtro, ocultosNoFiltro) })}
      />
    );
  } else if (erro) {
    conteudo = <ApiErrorAlert error={erro} id="quadro-erro" />;
  } else if (colunasQuery.isPending) {
    conteudo = <Carregando />;
  } else {
    conteudo = (
      <DndContext
        collisionDetection={detectarColunaDeDestino}
        modifiers={[limitDrag]}
        autoScroll={{ canScroll: (element) => canScrollDragArea(element, boardBoundary.current) }}
        onDragCancel={() => setArrastado(null)}
        onDragEnd={aoSoltar}
        onDragStart={({ active }) => setArrastado(active.data.current.card)}
        sensors={sensores}
      >
        <div
          ref={boardBoundary}
          data-drag-boundary
          data-tour="crm-pipeline-board"
          className="flex min-h-0 min-w-0 flex-1 items-stretch gap-4 overflow-x-auto pb-2"
        >
          {colunas.map((coluna) =>
            ehColunaDeEntrada(pipeline, coluna.ref) ? (
              <ColunaEntrada
                campos={campos}
                coluna={coluna}
                colunas={colunas}
                consulta={consulta}
                key={coluna.ref}
                nomePorId={nomePorId}
                onAbrir={abrirCard}
                onAviso={setAviso}
                onMover={(card, de, destino) =>
                  moverCard(card, de, destino, { devolverFoco: true })
                }
                pipeline={pipeline}
                quadroRef={quadroRef}
              />
            ) : (
              <ColunaQuadro
                campos={campos}
                coluna={coluna}
                colunas={colunas}
                consulta={consulta}
                key={coluna.ref}
                nomePorId={nomePorId}
                onAbrir={abrirCard}
                onAdicionar={podeAdicionar ? () => setAdicionandoEm(coluna) : undefined}
                onMover={(card, de, destino) =>
                  moverCard(card, de, destino, { devolverFoco: true })
                }
                quadroRef={quadroRef}
              />
            ),
          )}
        </div>
        <DragOverlay dropAnimation={null}>
          {arrastado && <CardArrastado campos={campos} card={arrastado} nomePorId={nomePorId} />}
        </DragOverlay>
      </DndContext>
    );
  }

  return (
    <>
      <FiltrosDoQuadro
        atualizar={atualizar}
        campos={campos}
        camposDoFiltro={camposDoFiltro}
        chavesComErro={errosDeFiltro}
        comValor={comValor}
        estado={estado}
        nomePorId={nomePorId}
        onOrdem={escolherOrdem}
        ordem={ordem}
        usuarios={usuarios}
      />

      <ApiErrorAlert
        error={erroAoMover}
        id="quadro-mover-erro"
        title="Não foi possível mover o card"
      />

      {conteudo}

      <StatusToast message={aviso ?? state?.aviso} onDismiss={() => setAviso(null)} />

      <CamposObrigatoriosDialog
        campos={campos}
        onFechar={() => setPendencia(null)}
        onMover={({ card, de, destino }, extras) =>
          mover.mutateAsync({ card, de, para: destino.ref, ...extras })
        }
        onRecusado={(erro) => setPendencia((atual) => atual && { ...atual, erro })}
        onSalvo={(texto) => {
          setPendencia(null);
          setAviso(texto);
        }}
        pendencia={pendencia}
      />
      <NovoCardDialog
        campos={campos}
        coluna={adicionandoEm}
        onFechar={() => setAdicionandoEm(null)}
        onSalvo={setAviso}
        quadroRef={quadroRef}
      />
    </>
  );
}
