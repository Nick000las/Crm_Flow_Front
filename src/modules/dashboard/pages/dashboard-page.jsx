/**
 * @file Tela inicial: o painel do dia. Mostra o que espera a pessoa (conversas, negócios atrasados e
 * leads esfriando) e o que situa o dia (agenda, funil e quadros), só do que ela pode abrir.
 */
import { Fragment, useMemo } from 'react';
import { CalendarClock, CalendarDays, FileUp, Filter, Inbox, Plus, Snowflake } from 'lucide-react';
import { Link } from 'react-router-dom';

import { PageHeader } from '@/components/page-header';
import { buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { modulosVisiveis } from '@/lib/modules-registry';
import { readRecentDestinations } from '@/lib/recent-destinations';
import { cn } from '@/lib/utils';
import { ROTAS_AGENDA } from '@/modules/agenda/constants';
import { formatarHora } from '@/modules/agenda/lib/agendamentos';
import { CartaoConfiguracaoGuiada } from '@/modules/atendimento/components/configuracao-guiada/cartao-de-entrada';
import { ROTAS_ATENDIMENTO } from '@/modules/atendimento/constants';
import { FILTROS_DA_LISTA } from '@/modules/atendimento/inbox/constants';
import { caminhoDaLista } from '@/modules/atendimento/inbox/lib/filtros';
import { BLOCOS_FORECAST, PAPEIS_GESTAO } from '@/modules/crm/constants';
import { FILTRO_VAZIO } from '@/modules/crm/lib/filtro';
import { escreverConsulta } from '@/modules/crm/lib/forecast';
import { escreverEstadoLista } from '@/modules/crm/lib/url-state';
import { ROTAS_CRM } from '@/modules/crm/rotas';

import { IndicadoresDoDia } from '../components/indicadores-do-dia';
import {
  PainelDaAgenda,
  PainelDeConversas,
  PainelDeEsfriando,
  PainelDeQuadros,
  PainelDeVencidos,
  PainelDoFunil,
} from '../components/paineis-do-dia';
import { useAgora } from '../hooks/use-agora';
import {
  LINHAS_POR_PAINEL,
  useAgendaDoInicio,
  useConversasDoInicio,
  useEsfriandoDoInicio,
  useFunilDoInicio,
  useVencidosDoInicio,
} from '../hooks/use-painel-do-dia';
import { useQuadrosDoDashboard } from '../hooks/use-quadros-do-dashboard';
import { TEXTOS_INICIO as T } from '../lib/inicio-textos';
import {
  acessosDoInicio,
  distribuirPaineis,
  quadrosDoInicio,
  responsavelDoRecorte,
} from '../lib/painel-do-dia';

const LIMITE_DE_INDICADORES = 4;
/** Quando os quadros são o único painel, cabem mais deles. */
const QUADROS_SOZINHOS = 18;
const DATA_DE_HOJE = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/** Com número ímpar de painéis, o primeiro ocupa a linha inteira e os outros ficam aos pares. */
const larguraDoPainel = (indice, quantos) =>
  indice === 0 && quantos % 2 === 1 ? 'col-span-full' : undefined;

export default function DashboardPage() {
  const { user } = useAuth();
  const agora = useAgora();
  const modulos = useMemo(() => modulosVisiveis(user), [user]);
  const acessos = acessosDoInicio(modulos, user);
  const gestao = podeVer({ roles: PAPEIS_GESTAO }, user);
  const responsavelId = responsavelDoRecorte(user);
  const soMeus = Boolean(responsavelId);

  const filtroEsfriando = {
    ...FILTRO_VAZIO,
    esfriando: true,
    ...(responsavelId && { usuarioResponsavelId: responsavelId }),
  };
  const conversas = useConversasDoInicio(acessos.conversas);
  const vencidos = useVencidosDoInicio(acessos.vencidos, responsavelId);
  const esfriando = useEsfriandoDoInicio(acessos.esfriando, filtroEsfriando);
  const agenda = useAgendaDoInicio(acessos.agenda, agora);
  const funil = useFunilDoInicio(acessos.funil);
  const consultaDosQuadros = useQuadrosDoDashboard(acessos.quadros);

  const escopo = user ? `${user.tenantId ?? 'global'}:${user.id ?? user.email ?? ''}` : '';
  const recentes = useMemo(() => readRecentDestinations(escopo), [escopo]);
  const soQuadros = !Object.entries(acessos).some(
    ([chave, tem]) => tem && chave !== 'quadros' && chave !== 'leads',
  );
  const quadros = quadrosDoInicio(
    recentes,
    consultaDosQuadros.data,
    soQuadros ? QUADROS_SOZINHOS : LINHAS_POR_PAINEL,
  );

  const paraVencidos = `${ROTAS_CRM.FORECAST}?${escreverConsulta(new URLSearchParams(), {
    lista: { bloco: BLOCOS_FORECAST.ATRASADAS },
    responsavelId,
  })}`;
  const paraEsfriando = `${ROTAS_CRM.LISTA}?${escreverEstadoLista(new URLSearchParams(), { filtro: filtroEsfriando })}`;

  const primeiroNome = user?.nome ? String(user.nome).trim().split(/\s+/)[0] : null;
  const dataPorExtenso = DATA_DE_HOJE.format(agora);
  const hoje = dataPorExtenso.charAt(0).toLocaleUpperCase('pt-BR') + dataPorExtenso.slice(1);
  const acoes = [
    acessos.leads && { to: ROTAS_CRM.NOVO_LEAD, label: 'Novo lead', icon: Plus, primaria: true },
    acessos.leads && gestao && { to: ROTAS_CRM.IMPORTAR, label: 'Importar leads', icon: FileUp },
  ].filter(Boolean);

  const { contagens, prioridade } = conversas;
  const filtroDasConversas = prioridade?.filtro ?? FILTROS_DA_LISTA.AGUARDANDO_HUMANO;
  const [proxima] = agenda.proximas;
  const indicadores = [
    acessos.conversas && {
      chave: 'conversas',
      rotulo: T.conversas.indicador[filtroDasConversas],
      // Sem repetir o número quando as sem responsável já são o destaque.
      detalhe:
        contagens?.semDono > 0 && filtroDasConversas !== FILTROS_DA_LISTA.SEM_DONO
          ? T.conversas.detalheSemDono(contagens.semDono)
          : contagens && T.conversas.detalheMinhas(contagens.minhas ?? 0),
      valor: contagens && (prioridade?.quantidade ?? 0),
      carregando: conversas.carregando,
      icone: Inbox,
      to: caminhoDaLista(ROTAS_ATENDIMENTO.INBOX, prioridade?.filtro ?? null),
      alerta: true,
    },
    acessos.vencidos && {
      chave: 'vencidos',
      rotulo: soMeus ? T.vencidos.tituloMeus : T.vencidos.titulo,
      detalhe: T.vencidos.detalhe,
      valor: vencidos.total,
      carregando: vencidos.carregando,
      icone: CalendarClock,
      to: paraVencidos,
      alerta: true,
    },
    acessos.esfriando && {
      chave: 'esfriando',
      rotulo: soMeus ? T.esfriando.tituloMeus : T.esfriando.titulo,
      detalhe: T.esfriando.detalhe,
      valor: esfriando.total,
      carregando: esfriando.carregando,
      icone: Snowflake,
      to: paraEsfriando,
      alerta: true,
    },
    acessos.agenda && {
      chave: 'agenda',
      rotulo: T.agenda.titulo,
      detalhe: proxima
        ? proxima.emAndamento
          ? T.agenda.detalheEmAndamento
          : T.agenda.proximo(formatarHora(proxima.inicio, agenda.fuso))
        : undefined,
      valor: agenda.erro ? undefined : agenda.proximas.length,
      carregando: agenda.carregando,
      icone: CalendarDays,
      to: ROTAS_AGENDA.RAIZ,
    },
    acessos.funil && {
      chave: 'funil',
      rotulo: T.funil.indicador,
      detalhe: funil.funil?.nome,
      valor: funil.erro ? undefined : funil.total,
      carregando: funil.carregando,
      icone: Filter,
      to: ROTAS_CRM.NEGOCIOS,
    },
  ]
    .filter(Boolean)
    .slice(0, LIMITE_DE_INDICADORES);

  const { principal, lateral } = distribuirPaineis({
    ...acessos,
    quadros: acessos.quadros || quadros.length > 0,
  });

  const paineis = {
    conversas: (props) => <PainelDeConversas {...props} agora={agora} leitura={conversas} />,
    vencidos: (props) => (
      <PainelDeVencidos
        {...props}
        agora={agora}
        leitura={vencidos}
        soMeus={soMeus}
        to={paraVencidos}
      />
    ),
    esfriando: (props) => (
      <PainelDeEsfriando
        {...props}
        agora={agora}
        leitura={esfriando}
        soMeus={soMeus}
        to={paraEsfriando}
      />
    ),
    agenda: (props) => <PainelDaAgenda {...props} leitura={agenda} linhas={LINHAS_POR_PAINEL} />,
    funil: (props) => <PainelDoFunil {...props} leitura={funil} />,
    quadros: (props) => (
      <PainelDeQuadros
        {...props}
        leitura={{
          carregando: consultaDosQuadros.isLoading,
          erro: consultaDosQuadros.data ? null : consultaDosQuadros.error,
          recarregar: consultaDosQuadros.refetch,
        }}
        podeCriar={acessos.quadros && gestao}
        quadros={quadros}
      />
    ),
  };

  return (
    <div className="@container mx-auto w-full max-w-painel">
      <div className="grid grid-cols-1 gap-4">
        <PageHeader
          className="theme-dashboard-welcome mb-1 border-b-0 pb-0"
          eyebrow={hoje}
          title={primeiroNome ? `Olá, ${primeiroNome}` : 'Início'}
          actions={
            acoes.length > 0 && (
              <div className="flex flex-wrap gap-2" data-tour="dashboard-modules">
                {acoes.map(({ to, label, icon: Icon, primaria }) => (
                  <Link
                    key={to}
                    to={to}
                    className={buttonVariants({ variant: primaria ? 'default' : 'outline' })}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {label}
                  </Link>
                ))}
              </div>
            )
          }
        />

        <CartaoConfiguracaoGuiada />

        {indicadores.length > 1 && <IndicadoresDoDia itens={indicadores} />}

        <div
          className={cn(
            'grid grid-cols-1 items-start gap-4',
            lateral.length > 0 &&
              '@3xl:grid-cols-[minmax(0,1fr)_19rem] @6xl:grid-cols-[minmax(0,1fr)_24rem]',
          )}
        >
          <div
            className={cn(
              'grid min-w-0 grid-cols-1 gap-4',
              lateral.length > 0 ? '@6xl:grid-cols-2' : '@3xl:grid-cols-2',
            )}
          >
            {principal.map((chave, indice) => (
              <Fragment key={chave}>
                {paineis[chave]({ className: larguraDoPainel(indice, principal.length) })}
              </Fragment>
            ))}
          </div>
          {lateral.length > 0 && (
            <div className="grid min-w-0 grid-cols-1 gap-4">
              {lateral.map((chave) => (
                <Fragment key={chave}>{paineis[chave]({})}</Fragment>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
