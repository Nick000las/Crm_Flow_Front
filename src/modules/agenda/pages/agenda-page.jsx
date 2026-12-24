/**
 * @file A tela da Agenda (S2-B03): a equipe vê os agendamentos do dia ou da semana por recurso,
 * cria, remarca (arrastando ou pelo diálogo) e cancela sem precisar do bot. A data, a visão e o
 * recurso moram na URL (`?data=&visao=&recurso=`). No celular a grade vira lista do dia.
 */
import { useState } from 'react';
import { CalendarDays, Ellipsis, Hourglass, Plus, Settings2 } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { AgendaSkeleton } from '@/components/loading-skeletons-telas';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { useDestaque } from '@/components/motion/use-destaque';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api';

import { BarraDaAgenda } from '../components/barra-da-agenda';
import { CancelarNaAgendaDialog } from '../components/cancelar-na-agenda-dialog';
import { DetalheDaReservaDialog } from '../components/detalhe-da-reserva-dialog';
import { GradeDaAgenda } from '../components/grade-da-agenda';
import { ListaDaAgenda } from '../components/lista-da-agenda';
import { MoverNaAgendaDialog } from '../components/mover-na-agenda-dialog';
import { NovoAgendamentoDialog } from '../components/novo-agendamento-dialog';
import { RemarcarNaAgendaDialog } from '../components/remarcar-na-agenda-dialog';
import { PARAMETROS_DA_AGENDA as P, ROTAS_AGENDA } from '../constants';
import { useAtalhosDaAgenda } from '../hooks/use-atalhos-da-agenda';
import { useQuadro } from '../hooks/use-quadro';
import { useRecursosDaAgenda } from '../hooks/use-reservas';
import { podeEditarNaAgenda } from '../lib/acesso-da-agenda';
import { podeConfigurarAAgenda } from '../lib/acesso-do-cadastro';
import { TEXTOS_AGENDA as T } from '../lib/agenda-textos';
import { TEXTOS_CADASTRO } from '../lib/cadastro-textos';
import {
  dataValida,
  deslocarPeriodo,
  hojeNoFuso,
  janelaDaVisao,
  rotuloDoPeriodo,
  VISOES,
} from '../lib/calendario';
import { colunasDaVisao, reservaAtiva } from '../lib/grade';
import { TEXTOS_LISTA_DE_ESPERA } from '../lib/lista-de-espera-textos';

export default function AgendaPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const podeEditar = podeEditarNaAgenda(user);
  const podeConfigurar = podeConfigurarAAgenda(user);
  const [comCanceladas, setComCanceladas] = useState(false);
  const [aviso, setAviso] = useState('');
  const [detalheId, setDetalheId] = useState(null);
  const [remarcandoId, setRemarcandoId] = useState(null);
  const [cancelandoId, setCancelandoId] = useState(null);
  const [movendo, setMovendo] = useState(null);
  const [novo, setNovo] = useState({ aberto: false, sugestao: null });
  const [fusoConhecido, setFusoConhecido] = useState(undefined);
  const [destacado, destacar] = useDestaque();

  const visao = params.get(P.VISAO) === VISOES.SEMANA ? VISOES.SEMANA : VISOES.DIA;
  const hoje = hojeNoFuso(fusoConhecido);
  const dataDaUrl = params.get(P.DATA);
  const data = dataValida(dataDaUrl) ? dataDaUrl : hoje;
  const recursoDaUrl = params.get(P.RECURSO) ?? '';
  const recursos = useRecursosDaAgenda();
  const lista = recursos.data?.itens ?? [];
  // A semana mostra um recurso por vez: o escolhido, senão o primeiro da lista.
  const recursoId =
    visao === VISOES.SEMANA
      ? (lista.find((item) => item.id === recursoDaUrl)?.id ?? lista[0]?.id ?? '')
      : recursoDaUrl;
  const janela = janelaDaVisao(visao, data);
  const quadro = useQuadro(
    { ...janela, recursoId },
    { enabled: visao === VISOES.DIA || Boolean(recursoId) },
  );
  const dados = quadro.data;

  if (dados?.fuso && dados.fuso !== fusoConhecido) {
    setFusoConhecido(dados.fuso);
  }

  /**
   * Muda a URL a partir do que ela tem AGORA (não do último render): duas teclas seguidas, como
   * J e K, enxergam a navegação que acabou de acontecer.
   */
  function mudarParametros(mudancas) {
    const proximos = new URLSearchParams(window.location.search);

    for (const [chave, valor] of Object.entries(mudancas)) {
      if (valor) {
        proximos.set(chave, valor);
      } else {
        proximos.delete(chave);
      }
    }

    setParams(proximos, { replace: true });
  }

  const irPara = (novaData) => mudarParametros({ [P.DATA]: novaData });
  const reservaDe = (id) => dados?.reservas.find((reserva) => reserva.id === id) ?? null;
  const fuso = dados?.fuso;

  /** O dia e a visão da URL neste instante. */
  function periodoDaUrl() {
    const atuais = new URLSearchParams(window.location.search);
    const dia = atuais.get(P.DATA);

    return {
      visaoAtual: atuais.get(P.VISAO) === VISOES.SEMANA ? VISOES.SEMANA : VISOES.DIA,
      dataAtual: dataValida(dia) ? dia : hoje,
    };
  }

  const andar = (sentido) => {
    const { visaoAtual, dataAtual } = periodoDaUrl();

    irPara(deslocarPeriodo(visaoAtual, dataAtual, sentido));
  };

  useAtalhosDaAgenda({
    hoje: () => irPara(hoje),
    proximo: () => andar(1),
    anterior: () => andar(-1),
    dia: () => mudarParametros({ [P.VISAO]: '' }),
    semana: () => mudarParametros({ [P.VISAO]: VISOES.SEMANA }),
    novo: podeEditar ? () => setNovo({ aberto: true, sugestao: null }) : undefined,
  });

  /**
   * Os diálogos só avisam depois de o quadro ser relido: o realce começa com o bloco já no lugar.
   * Fora do período à vista não há o que realçar.
   */
  function concluir(mensagem, reservaId) {
    setAviso(mensagem);

    if (reservaId) {
      destacar(reservaId);
    }
  }

  function abrirRemarcar(reserva) {
    setDetalheId(null);
    setRemarcandoId(reserva.id);
  }

  function abrirCancelar(reserva) {
    setDetalheId(null);
    setCancelandoId(reserva.id);
  }

  const colunas = dados
    ? colunasDaVisao({ visao, dias: dados.dias, recursos: dados.recursos, recursoId })
    : [];
  const semReservas = dados
    ? !dados.reservas.some((reserva) => comCanceladas || reservaAtiva(reserva))
    : false;
  // A semana espera a lista de recursos para saber qual mostrar (o quadro só sai com ele).
  const esperandoRecurso = visao === VISOES.SEMANA && !recursoId;
  const carregando = esperandoRecurso ? recursos.isPending : quadro.isPending;
  let conteudo;

  if (isAccessError(quadro.error) || isAccessError(recursos.error)) {
    return (
      <>
        <PageHeader description={T.descricao} title={T.titulo} />
        <AcessoIndisponivel error={quadro.error ?? recursos.error} />
      </>
    );
  }

  if (quadro.error && !dados) {
    conteudo = (
      <div className="grid gap-2">
        <ApiErrorAlert error={quadro.error} title={T.erro} />
        <Button
          className="w-fit"
          onClick={() => void quadro.refetch()}
          size="sm"
          type="button"
          variant="outline"
        >
          {T.tentarDeNovo}
        </Button>
      </div>
    );
  } else if ((dados && dados.recursos.length === 0) || (esperandoRecurso && recursos.isSuccess)) {
    conteudo = (
      <EmptyState
        action={
          podeConfigurar && (
            <Link className={buttonVariants()} to={ROTAS_AGENDA.CADASTRO}>
              {TEXTOS_CADASTRO.configurar}
            </Link>
          )
        }
        description={T.vazioDescricao}
        icon={CalendarDays}
        title={T.vazioTitulo}
      />
    );
  } else if (dados) {
    conteudo = (
      <div className="flex min-w-0 flex-col gap-3">
        {quadro.error && <ApiErrorAlert error={quadro.error} title={T.erro} />}
        {dados.truncado && (
          <Alert variant="warning">
            <p className="text-foreground">{T.truncado}</p>
          </Alert>
        )}
        <Recolhivel aberto={semReservas} className="-mb-3">
          <div className="pb-3">
            <p
              className="rounded-lg border border-dashed border-border-strong/70 px-3 py-3 text-center text-xs text-muted-foreground"
              data-sem-reservas=""
            >
              <span className="font-medium text-foreground">{T.semReservasTitulo}.</span>{' '}
              {T.semReservasDescricao}
            </p>
          </div>
        </Recolhivel>
        <div className="hidden md:block">
          <GradeDaAgenda
            colunas={colunas}
            comCanceladas={comCanceladas}
            destacado={destacado}
            hoje={hoje}
            onAbrir={(reserva) => setDetalheId(reserva.id)}
            onCancelar={abrirCancelar}
            onMover={(reserva, destino) => setMovendo({ reserva, destino })}
            onNovo={(sugestao) => podeEditar && setNovo({ aberto: true, sugestao })}
            onRemarcar={abrirRemarcar}
            podeEditar={podeEditar}
            quadro={dados}
            visao={visao}
          />
        </div>
        <div className="md:hidden">
          <ListaDaAgenda
            colunas={colunas}
            comCanceladas={comCanceladas}
            onAbrir={(reserva) => setDetalheId(reserva.id)}
            onNovo={(sugestao) => podeEditar && setNovo({ aberto: true, sugestao })}
            podeEditar={podeEditar}
            quadro={dados}
            visao={visao}
          />
        </div>
      </div>
    );
  }

  const atalhosDaTela = [
    { to: ROTAS_AGENDA.CADASTRO, rotulo: TEXTOS_CADASTRO.abrir, icon: Settings2 },
    { to: ROTAS_AGENDA.LISTA_DE_ESPERA, rotulo: TEXTOS_LISTA_DE_ESPERA.abrir, icon: Hourglass },
  ];

  return (
    <div className="min-w-0 space-y-4" data-agenda-page="">
      <PageHeader
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {atalhosDaTela.map(({ to, rotulo, icon: Icon }) => (
              <Link
                className={cn(buttonVariants({ variant: 'outline' }), 'hidden md:inline-flex')}
                key={to}
                to={to}
              >
                <Icon aria-hidden="true" />
                {rotulo}
              </Link>
            ))}
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button className="md:hidden" variant="outline" />}>
                <Ellipsis aria-hidden="true" />
                {T.mais}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                {atalhosDaTela.map(({ to, rotulo, icon: Icon }) => (
                  <DropdownMenuItem key={to} onClick={() => navigate(to)}>
                    <Icon aria-hidden="true" />
                    {rotulo}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            {podeEditar && (
              <Button onClick={() => setNovo({ aberto: true, sugestao: null })} type="button">
                <Plus aria-hidden="true" />
                {T.novo}
              </Button>
            )}
          </div>
        }
        className="mb-4"
        description={<span className="hidden md:inline">{T.descricao}</span>}
        title={T.titulo}
      />

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      {!podeEditar && (
        <Alert variant="info">
          <p className="text-foreground">{T.semPermissao}</p>
        </Alert>
      )}

      <BarraDaAgenda
        comCanceladas={comCanceladas}
        data={data}
        onAnterior={() => andar(-1)}
        onCanceladas={setComCanceladas}
        onData={irPara}
        onHoje={() => irPara(hoje)}
        onProximo={() => andar(1)}
        onRecurso={(id) => mudarParametros({ [P.RECURSO]: id })}
        onVisao={(proxima) =>
          mudarParametros({ [P.VISAO]: proxima === VISOES.SEMANA ? VISOES.SEMANA : '' })
        }
        recursoId={recursoId}
        recursos={lista}
        visao={visao}
      />

      <h2
        aria-live="polite"
        className="text-base font-semibold first-letter:uppercase"
        data-periodo=""
      >
        {rotuloDoPeriodo(visao, data)}
      </h2>

      <AsyncContent loading={carregando} skeleton={<AgendaSkeleton label={T.carregando} />}>
        {/* A chave vem do que está desenhado: a grade anterior fica à vista até a nova chegar. */}
        <TrocaDeConteudo
          chave={`${comCanceladas}|${colunas.map((coluna) => coluna.chave).join()}`}
          deslocar={false}
        >
          {conteudo}
        </TrocaDeConteudo>
      </AsyncContent>

      <DetalheDaReservaDialog
        fuso={fuso}
        onAbertoChange={(aberto) => !aberto && setDetalheId(null)}
        onCancelar={abrirCancelar}
        onRemarcar={abrirRemarcar}
        podeEditar={podeEditar}
        reserva={reservaDe(detalheId)}
      />
      <RemarcarNaAgendaDialog
        fuso={fuso}
        onAbertoChange={(aberto) => !aberto && setRemarcandoId(null)}
        onConcluido={(mensagem) => concluir(mensagem, remarcandoId)}
        reserva={reservaDe(remarcandoId)}
      />
      <CancelarNaAgendaDialog
        fuso={fuso}
        onAbertoChange={(aberto) => !aberto && setCancelandoId(null)}
        onConcluido={setAviso}
        reserva={reservaDe(cancelandoId)}
      />
      <MoverNaAgendaDialog
        fuso={fuso}
        onAbertoChange={(aberto) => !aberto && setMovendo(null)}
        onConcluido={(mensagem) => concluir(mensagem, movendo?.reserva.id)}
        onEscolherOutro={abrirRemarcar}
        pedido={movendo}
      />
      <NovoAgendamentoDialog
        aberto={novo.aberto}
        onAbertoChange={(aberto) => !aberto && setNovo({ aberto: false, sugestao: null })}
        onConcluido={concluir}
        fuso={fuso}
        sugestao={novo.sugestao}
      />
    </div>
  );
}
