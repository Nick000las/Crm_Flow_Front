/**
 * @file Apresenta o quadro comercial do CRM e coordena a movimentação de cards pelo provedor de
 * entidades.
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  closestCenter,
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { KanbanSquare } from 'lucide-react';
import {
  Link,
  useLocation,
  useNavigate,
  useOutletContext,
  useSearchParams,
} from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { BoardSkeleton } from '@/components/loading-skeletons';
import { useDestaque } from '@/components/motion/use-destaque';
import { StatusToast } from '@/components/status-toast';
import { buttonVariants } from '@/components/ui/button';
import { useEsperou } from '@/hooks/use-esperou';
import { useAuth } from '@/hooks/useAuth';
import { canScrollDragArea, dragBoundsModifier } from '@/lib/drag-bounds';
import { cn } from '@/lib/utils';
import { isAccessError, toApiError } from '@/services/api';

import { FiltroComCampoOculto } from '../components/filtro-com-campo-oculto';
import { CamposObrigatoriosDialog } from '../components/quadro/campos-obrigatorios-dialog';
import { CardArrastado } from '../components/quadro/card-quadro';
import { ColunaEntrada } from '../components/quadro/coluna-entrada';
import { ColunaQuadro } from '../components/quadro/coluna-quadro';
import { FaixasGanhouPerdeu } from '../components/quadro/faixas-ganhou-perdeu';
import { FiltrosDoQuadro } from '../components/quadro/filtros-do-quadro';
import { NovoCardDialog } from '../components/quadro/novo-card-dialog';
import { PerdeuDialog } from '../components/quadro/perdeu-dialog';
import {
  AVISOS_DO_ARRASTE,
  colisaoDoTeclado,
  coordenadasDoTeclado,
  INSTRUCOES_DO_ARRASTE,
} from '../components/quadro/teclado-do-quadro';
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
import {
  avisoDaFaixa,
  colunasDaVisao,
  consultaDaVisao,
  faixasDoQuadro,
  pedeListaDeMotivos,
} from '../lib/ganhou-perdeu';
import { escreverNegocios, lerFechados } from '../lib/negocios-url';
import { campoDoMotivo, podeMudarStatus } from '../lib/oportunidades';
import { caminhoDoPainel } from '../lib/painel-negocio';
import { statusDoPipeline } from '../lib/pipelines';
import { juntarAvisos } from '../lib/probabilidade';
import { CODIGO_CAMPOS_OBRIGATORIOS } from '../lib/quadro';
import { avisoDoMovimento, montarConsulta } from '../lib/quadro-consulta';
import { idCardDoQuadro, ROTAS_CRM } from '../rotas';

const CAMPOS_VAZIOS = [];
const STATUS_NAO_ENCONTRADO = 404;
// Distância curta para arraste ágil sem capturar cliques no título.
const DISTANCIA_MINIMA_PX = 5;

/** O realce vale para o card naquela coluna: se o servidor recusar, ele volta à origem sem realce. */
const chaveDoRealce = (colunaRef, card) => `${colunaRef}:${card.entidadeId}`;

/**
 * Prioriza o destino sob o ponteiro e cai para `closestCorners` ao arrastar perto das bordas. Sem
 * ponteiro (arraste pelo teclado), vale o destino de centro mais próximo.
 */
function detectarColunaDeDestino(args, alvoDoTeclado) {
  if (!args.pointerCoordinates) {
    return colisaoDoTeclado(args, alvoDoTeclado, closestCenter);
  }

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
 * @param {{ quadroRef: string, entrar?: boolean }} props `quadroRef`: o id do funil; `entrar`: o
 *   quadro substituiu outra tela
 */
export default function QuadroPage({ quadroRef, entrar = false }) {
  const boardBoundary = useRef(null);
  // O destino que as setas escolheram no arraste pelo teclado (`teclado-do-quadro.js`).
  const alvoDoTeclado = useRef(null);
  const coordenadas = useCallback(
    (event, args) =>
      coordenadasDoTeclado((id) => {
        alvoDoTeclado.current = id;
      })(event, args),
    [],
  );
  const limitDrag = useCallback(
    (args) => dragBoundsModifier(() => boardBoundary.current)(args),
    [],
  );
  const { user } = useAuth();
  const { state, search } = useLocation();
  const socket = useOutletContext()?.socket;
  const navigate = useNavigate();
  const colunasQuery = useColunasDoQuadro(quadroRef);
  const esperou = useEsperou(colunasQuery.isPending);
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
  const [searchParams, setSearchParams] = useSearchParams();
  const fechados = lerFechados(searchParams);
  const consulta = camposQuery.data
    ? consultaDaVisao(montarConsulta(estado, ordem), fechados)
    : null;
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
  const [perdendo, setPerdendo] = useState(null);
  const [realce, realcar] = useDestaque();

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: DISTANCIA_MINIMA_PX } }),
    useSensor(KeyboardSensor, { coordinateGetter: coordenadas }),
  );

  // Ganho e perdido são faixas (S2-014); só a visão "Ganhos / Perdidos" as mostra como colunas.
  const todasAsColunas = colunasQuery.data;
  const colunas = todasAsColunas && colunasDaVisao(todasAsColunas, fechados);
  const faixas = todasAsColunas ? faixasDoQuadro(todasAsColunas) : [];
  // A mesma query da primeira coluna, sem outra requisição: um filtro recusado
  // vem igual em todas, e vira um aviso só.
  const erroDosCards = useCardsDaColuna(quadroRef, colunas?.[0]?.ref, consulta).error;
  const errosDeFiltro = chavesComErro(erroDosCards?.fields);
  const ocultosNoFiltro = chavesForaDosCampos(erroDosCards?.fields, campos);
  const pipeline = pipelinesQuery.data?.find((item) => item.id === quadroRef);
  // Criar na coluna escolhe um status. Arrastar é por card (`podeMover`).
  const podeAdicionar = podeMudarStatus(campos);

  function moverCard(card, de, destino, { devolverFoco = false, faixa } = {}) {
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
        onSuccess: (resposta) =>
          setAviso(
            juntarAvisos(
              faixa && avisoDaFaixa(faixa, card.titulo, destino.nome),
              avisoDoMovimento(resposta, padraoDoDestino),
            ),
          ),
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

    realcar(chaveDoRealce(destino.ref, card));

    if (devolverFoco) {
      // O card remontou na outra coluna: o foco iria para o `body`.
      requestAnimationFrame(() =>
        document.getElementById(idCardDoQuadro(card.entidadeId))?.focus(),
      );
    }
  }

  /** Para "Perdeu" (faixa ou menu), a lista de motivos abre antes; nos demais, o mover vai direto. */
  function pedirMover(card, de, destino, opcoes) {
    if (destino.categoria === 'perdido' && pedeListaDeMotivos(campoDoMotivo(campos))) {
      setAviso(null);
      setErroAoMover(null);
      setPerdendo({ card, de, destino });

      return;
    }

    moverCard(card, de, destino, opcoes);
  }

  /** Confirmou o motivo: move com ele. `CAMPOS_OBRIGATORIOS` de outro campo cai no formulário. */
  async function perderComMotivo({ card, de, destino }, motivoPerda) {
    try {
      const resposta = await mover.mutateAsync({
        card,
        de,
        para: destino.ref,
        campos: { motivoPerda },
      });
      const padrao = statusDoPipeline(pipelinesQuery.data ?? [], quadroRef, destino.ref);

      setAviso(
        juntarAvisos(
          avisoDaFaixa('perdeu', card.titulo, destino.nome),
          avisoDoMovimento(resposta, padrao?.probabilidadePadrao),
        ),
      );

      setPerdendo(null);
      // Só agora: antes, o card estava atrás da janela.
      realcar(chaveDoRealce(destino.ref, card));
    } catch (error) {
      const erro = toApiError(error);

      if (erro.code !== CODIGO_CAMPOS_OBRIGATORIOS) {
        throw erro;
      }

      setPerdendo(null);

      setPendencia({
        card,
        de,
        destino,
        erro,
        padraoDoDestino: statusDoPipeline(pipelinesQuery.data ?? [], quadroRef, destino.ref)
          ?.probabilidadePadrao,
      });
    }
  }

  function fecharPerdeu() {
    const card = perdendo?.card;

    setPerdendo(null);
    requestAnimationFrame(() => document.getElementById(idCardDoQuadro(card?.entidadeId))?.focus());
  }

  function aoSoltar({ active, over }) {
    setArrastado(null);

    const alvo = over?.data.current;
    const destino = alvo?.coluna;
    const { card, colunaRef } = active.data.current;

    if (!destino || destino.ref === colunaRef) {
      return;
    }

    pedirMover(card, colunaRef, destino, { faixa: alvo.faixa });
  }

  const trocouFechados = useEsperou(fechados);

  function alternarFechados() {
    setSearchParams(escreverNegocios(searchParams, { fechados: !fechados }), { replace: true });
  }

  function abrirCard(card) {
    // S2-013: o painel do negócio por cima do quadro; a ficha completa é um clique adiante.
    navigate(caminhoDoPainel(card.entidadeId, search), {
      state: { focoAoFechar: idCardDoQuadro(card.entidadeId) },
    });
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
        collisionDetection={(args) => detectarColunaDeDestino(args, alvoDoTeclado.current)}
        modifiers={[limitDrag]}
        accessibility={{
          announcements: AVISOS_DO_ARRASTE,
          screenReaderInstructions: { draggable: INSTRUCOES_DO_ARRASTE },
        }}
        autoScroll={{ canScroll: (element) => canScrollDragArea(element, boardBoundary.current) }}
        onDragCancel={() => setArrastado(null)}
        onDragEnd={aoSoltar}
        onDragStart={({ active }) => {
          alvoDoTeclado.current = null;
          setArrastado(active.data.current.card);
        }}
        sensors={sensores}
      >
        {/* A área do arraste inclui as faixas Ganhou e Perdeu, que ficam por cima do quadro. */}
        {/* A chave reinicia a entrada ao trocar de funil ou entre abertos e fechados. */}
        {/* `basis-0`: o quadro ocupa o que sobra da tela, e não a altura dos cards, que rolam por dentro. */}
        <div
          className={cn(
            'relative flex min-h-[min(24rem,calc(100dvh-7rem))] min-w-0 flex-1 basis-0 flex-col',
            (entrar || esperou || trocouFechados) && 'flow-aparece',
          )}
          key={`${quadroRef}:${fechados}`}
          data-drag-boundary
          ref={boardBoundary}
        >
          <div
            data-tour="crm-pipeline-board"
            className="relative flex min-h-0 min-w-0 flex-1 items-stretch gap-4 overflow-x-auto pb-2"
          >
            {colunas.length === 0 && (
              <p className="m-auto text-sm text-muted-foreground">
                {fechados
                  ? 'Este funil não tem etapas de ganho ou perda.'
                  : 'Este funil não tem etapas abertas.'}
              </p>
            )}
            {colunas.map((coluna) =>
              ehColunaDeEntrada(pipeline, coluna.ref) ? (
                <ColunaEntrada
                  campos={campos}
                  coluna={coluna}
                  colunas={todasAsColunas}
                  consulta={consulta}
                  ehRealcado={(card) => realce === chaveDoRealce(coluna.ref, card)}
                  key={coluna.ref}
                  nomePorId={nomePorId}
                  onAbrir={abrirCard}
                  onAviso={setAviso}
                  onMover={(card, de, destino) =>
                    pedirMover(card, de, destino, { devolverFoco: true })
                  }
                  pipeline={pipeline}
                  quadroRef={quadroRef}
                />
              ) : (
                <ColunaQuadro
                  campos={campos}
                  coluna={coluna}
                  colunas={todasAsColunas}
                  consulta={consulta}
                  ehRealcado={(card) => realce === chaveDoRealce(coluna.ref, card)}
                  key={coluna.ref}
                  nomePorId={nomePorId}
                  onAbrir={abrirCard}
                  onAdicionar={
                    podeAdicionar && !fechados ? () => setAdicionandoEm(coluna) : undefined
                  }
                  onMover={(card, de, destino) =>
                    pedirMover(card, de, destino, { devolverFoco: true })
                  }
                  quadroRef={quadroRef}
                />
              ),
            )}
          </div>
          <FaixasGanhouPerdeu faixas={faixas} visivel={Boolean(arrastado)} />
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
        fechados={fechados}
        onFechados={alternarFechados}
        onOrdem={escolherOrdem}
        ordem={ordem}
        usuarios={usuarios}
      />

      <ApiErrorAlert
        error={erroAoMover}
        id="quadro-mover-erro"
        title="Não foi possível mover o negócio"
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
          realcar(chaveDoRealce(pendencia.destino.ref, pendencia.card));
        }}
        pendencia={pendencia}
      />
      <PerdeuDialog
        aberto={Boolean(perdendo)}
        campoMotivo={campoDoMotivo(campos)}
        etapa={perdendo?.destino.nome ?? ''}
        onConfirmar={(motivo) => perderComMotivo(perdendo, motivo)}
        onFechar={fecharPerdeu}
        titulo={perdendo?.card.titulo ?? ''}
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
