/**
 * @file Tela inicial: saudação, ações mais comuns do dia, retomada do último trabalho e acesso
 * direto aos quadros. A navegação entre módulos fica só na barra lateral.
 */
import { useMemo } from 'react';
import { ArrowRight, Clock, Eye, FileUp, KanbanSquare, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { TextoCortado } from '@/components/texto-cortado';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { modulosVisiveis } from '@/lib/modules-registry';
import { readRecentDestinations } from '@/lib/recent-destinations';
import { cn } from '@/lib/utils';
import { CartaoConfiguracaoGuiada } from '@/modules/atendimento/components/configuracao-guiada/cartao-de-entrada';
import { PAPEIS_GESTAO } from '@/modules/crm/constants';
import { ROTAS_CRM } from '@/modules/crm/rotas';
import { ehQuadroDeEntidade, rotaDoQuadro } from '@/modules/kanban/lib/board-modo';

import { useQuadrosDoDashboard } from '../hooks/use-quadros-do-dashboard';

const LIMITE_QUADROS = 6;
const DATA_DE_HOJE = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

function temPagina(modules, moduleKey, pageKey) {
  return Boolean(
    modules.find((entry) => entry.key === moduleKey)?.pages.some((page) => page.key === pageKey),
  );
}

function Secao({ id, titulo, acao, children }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className="text-sm font-semibold text-foreground">
          {titulo}
        </h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

function LinhaDeQuadro({ to, titulo, detalhe, icon: Icon }) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-2xs outline-none transition-colors hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span
        className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
        aria-hidden="true"
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <TextoCortado className="block truncate text-sm font-medium text-foreground">
          {titulo}
        </TextoCortado>
        {detalhe && (
          <TextoCortado className="block truncate text-xs text-muted-foreground">
            {detalhe}
          </TextoCortado>
        )}
      </span>
      <ArrowRight
        className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
        aria-hidden="true"
      />
    </Link>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const modules = useMemo(() => modulosVisiveis(user), [user]);
  const scopeKey = user ? `${user.tenantId ?? 'global'}:${user.id ?? user.email ?? ''}` : '';
  const recentes = useMemo(() => readRecentDestinations(scopeKey).slice(0, 3), [scopeKey]);

  const temKanban = modules.some((entry) => entry.key === 'kanban');
  const gestao = podeVer({ roles: PAPEIS_GESTAO }, user);
  const podeGerirQuadros = temKanban && gestao;
  const temLeads = temPagina(modules, 'crm', 'leads');
  const quadros = useQuadrosDoDashboard(temKanban);

  const primeiroNome = user?.nome ? String(user.nome).trim().split(/\s+/)[0] : null;
  const dataPorExtenso = DATA_DE_HOJE.format(new Date());
  const hoje = dataPorExtenso.charAt(0).toLocaleUpperCase('pt-BR') + dataPorExtenso.slice(1);
  const acoes = [
    temLeads && { to: ROTAS_CRM.NOVO_LEAD, label: 'Novo lead', icon: Plus, primaria: true },
    temLeads && gestao && { to: ROTAS_CRM.IMPORTAR, label: 'Importar leads', icon: FileUp },
  ].filter(Boolean);
  // Quem já está em "Continue de onde parou" não se repete em "Seus quadros".
  const retomados = new Set(recentes.map((item) => item.path));
  const outrosQuadros = (quadros.data ?? []).filter((board) => !retomados.has(rotaDoQuadro(board)));
  const listaQuadros = outrosQuadros.slice(0, LIMITE_QUADROS);
  const totalQuadros = quadros.data?.length ?? 0;
  const todosRetomados = totalQuadros > 0 && outrosQuadros.length === 0;

  return (
    <div className="mx-auto w-full max-w-painel space-y-8">
      <PageHeader
        className="theme-dashboard-welcome border-b-0 pb-0"
        eyebrow={hoje}
        title={primeiroNome ? `Olá, ${primeiroNome}` : 'Início'}
        actions={
          acoes.length > 0 && (
            <div className="flex flex-wrap gap-2" data-tour="dashboard-modules">
              {acoes.map(({ to, label, icon: Icon, primaria }) => (
                <Link
                  key={to}
                  to={to}
                  className={cn(
                    buttonVariants({ variant: primaria ? 'default' : 'outline', size: 'sm' }),
                    'gap-1.5',
                  )}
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

      {recentes.length > 0 && (
        <Secao id="dashboard-recentes" titulo="Continue de onde parou">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recentes.map((item) => (
              <LinhaDeQuadro
                key={item.id}
                to={item.path}
                titulo={item.label}
                detalhe={item.kind === 'pipeline' ? 'Funil comercial' : 'Quadro de tarefas'}
                icon={Clock}
              />
            ))}
          </div>
        </Secao>
      )}

      {temKanban && !todosRetomados && (
        <Secao
          id="dashboard-quadros"
          titulo={outrosQuadros.length < totalQuadros ? 'Outros quadros' : 'Seus quadros'}
          acao={
            outrosQuadros.length > LIMITE_QUADROS && (
              <Link
                to="/kanban"
                className={cn(buttonVariants({ variant: 'ghost', size: 'xs' }), 'gap-1')}
              >
                Ver todos ({totalQuadros})
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            )
          }
        >
          {quadros.isPending ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
              {[0, 1, 2].map((key) => (
                <Skeleton key={key} className="h-15 rounded-xl" />
              ))}
            </div>
          ) : quadros.isError ? (
            <p className="text-sm text-muted-foreground">
              Não foi possível carregar seus quadros.{' '}
              <Link
                to="/kanban"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Abrir Kanban
              </Link>
            </p>
          ) : listaQuadros.length === 0 ? (
            <EmptyState
              icon={KanbanSquare}
              title="Nenhum quadro ainda"
              description={
                podeGerirQuadros
                  ? 'Crie o primeiro quadro para organizar o trabalho da equipe.'
                  : 'Quando alguém incluir você em um quadro, ele aparece aqui.'
              }
              action={
                podeGerirQuadros && (
                  <Link to="/kanban?novo=1" className={buttonVariants({ size: 'sm' })}>
                    Criar quadro
                  </Link>
                )
              }
            />
          ) : (
            <div className="flow-entra grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {listaQuadros.map((board) => (
                <LinhaDeQuadro
                  key={board.id ?? board.quadroRef}
                  to={rotaDoQuadro(board)}
                  titulo={board.nome}
                  detalhe={
                    ehQuadroDeEntidade(board)
                      ? 'Funil comercial'
                      : board.canEdit === false
                        ? 'Somente leitura'
                        : `${board.totalParticipantes ?? 0} ${board.totalParticipantes === 1 ? 'participante' : 'participantes'}`
                  }
                  icon={board.canEdit === false ? Eye : KanbanSquare}
                />
              ))}
            </div>
          )}
        </Secao>
      )}
    </div>
  );
}
