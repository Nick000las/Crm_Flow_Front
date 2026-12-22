/**
 * @file Rotas autenticadas. O portão de acesso mora na rota-pai (AppLayout).
 */
import { Navigate } from 'react-router-dom';

import { ROTAS_AGENDA } from '@/modules/agenda/constants';
import AgendaCadastroRoute from '@/modules/agenda/pages/agenda-cadastro-route';
import AgendaRoute from '@/modules/agenda/pages/agenda-route';
import ListaDeEsperaRoute from '@/modules/agenda/pages/lista-de-espera-route';
import {
  ATENDIMENTO_FEATURES,
  PAPEIS_CANAIS,
  PAPEIS_GESTAO_BOT,
} from '@/modules/atendimento/constants';
import {
  PAPEIS_DO_INBOX,
  PAPEIS_QUE_GERENCIAM_ETIQUETAS,
} from '@/modules/atendimento/inbox/constants';
import { PAPEIS_QUE_GERENCIAM_RESPOSTAS } from '@/modules/atendimento/inbox/respostas-rapidas-constants';
import AtendimentoEntrada from '@/modules/atendimento/pages/atendimento-entrada';
import CanaisPage from '@/modules/atendimento/pages/canais-page';
import ConfiguracaoGuiadaPage from '@/modules/atendimento/pages/configuracao-guiada-page';
import EtiquetasPage from '@/modules/atendimento/pages/etiquetas-page';
import RespostasRapidasPage from '@/modules/atendimento/pages/respostas-rapidas-page';
import {
  ConfiguracoesAtendimentoRoute,
  FluxoDaRotinaRoute,
  InboxRoute,
  MetricasRoute,
  TemplatesRoute,
} from '@/modules/atendimento/pages/rotas-lazy';
import UsoIaPage from '@/modules/atendimento/pages/uso-ia-page';
import ConfiguracoesPage from '@/modules/configuracoes/pages/configuracoes-page';
import { LeadSheet } from '@/modules/crm/components/lead-sheet';
import {
  PainelNegocio,
  RedirecionarParaPainel,
} from '@/modules/crm/components/negocio/painel-negocio';
import { RedirecionarParaNegocios } from '@/modules/crm/components/redirecionar-para-negocios';
import { CRM_FEATURES, PAPEIS_GESTAO } from '@/modules/crm/constants';
import ConfiguracoesCrmPage from '@/modules/crm/pages/configuracoes-page';
import ForecastPage from '@/modules/crm/pages/forecast-page';
import FormulariosPage from '@/modules/crm/pages/formularios-page';
import ImportarPage from '@/modules/crm/pages/importar-page';
import LeadsPage from '@/modules/crm/pages/leads-page';
import NegociosPage from '@/modules/crm/pages/negocios-page';
import { ROTAS_CRM } from '@/modules/crm/rotas';
import DashboardPage from '@/modules/dashboard/pages/dashboard-page';
import BoardsManagementRoute from '@/modules/kanban/pages/boards-management-route';
import KanbanEntryPage from '@/modules/kanban/pages/kanban-entry-page';
import KanbanLayout from '@/modules/kanban/pages/kanban-layout';

import { RequireRole } from '../require-role';

/** Rotas autenticadas. O portão de acesso mora na rota-pai (AppLayout). */
export const appRoutes = [
  { index: true, element: <Navigate to="dashboard" replace /> },
  { path: 'dashboard', element: <DashboardPage /> },
  {
    path: 'kanban',
    element: <KanbanLayout />,
    children: [
      { index: true, element: <KanbanEntryPage /> },
      { path: 'quadros', element: <BoardsManagementRoute /> },
      {
        // Rota antiga do quadro comercial (S2-012): vira CRM › Negócios, com search e state.
        path: 'pipeline',
        children: [
          { index: true, element: <RedirecionarParaNegocios /> },
          { path: ':quadroRef', element: <RedirecionarParaNegocios /> },
          { path: ':quadroRef/leads/:leadId', element: <RedirecionarParaNegocios /> },
        ],
      },
    ],
  },
  {
    path: 'crm',
    children: [
      {
        // A lista é layout: o Sheet do lead abre por cima, sem desmontá-la.
        element: <LeadsPage />,
        children: [
          { index: true, element: null },
          { path: 'leads/:leadId', element: <LeadSheet /> },
        ],
      },
      {
        // Negócios (S2-012): o quadro e a lista de oportunidades. O socket do quadro vem do
        // `KanbanLayout`, que só se reaproveita aqui como pai da rota; a ficha abre por cima.
        element: <KanbanLayout />,
        children: [
          {
            path: 'negocios',
            element: <NegociosPage />,
            children: [
              { path: 'leads/:leadId', element: <LeadSheet /> },
              // S2-013: o painel do negócio, por cima do quadro e da lista.
              { path: 'oportunidades/:oportunidadeId', element: <PainelNegocio /> },
            ],
          },
        ],
      },
      // A `rotaFicha` do card no back: abre o painel dentro de Negócios.
      { path: 'oportunidades/:oportunidadeId', element: <RedirecionarParaPainel /> },
      // Rota antiga: abre o funil principal em Negócios.
      { path: 'funil', element: <RedirecionarParaNegocios /> },
      {
        // FC2: atrás de `crm.forecast` no menu; o 403 vira estado da página.
        path: 'forecast',
        element: <ForecastPage />,
        children: [{ path: 'leads/:leadId', element: <LeadSheet /> }],
      },
      {
        path: 'formularios',
        element: (
          <RequireRole
            roles={PAPEIS_GESTAO}
            feature={CRM_FEATURES.FORMULARIOS}
            fallback={ROTAS_CRM.LISTA}
          >
            <FormulariosPage />
          </RequireRole>
        ),
      },
      {
        path: 'importar',
        element: (
          <RequireRole roles={PAPEIS_GESTAO} fallback={ROTAS_CRM.LISTA}>
            <ImportarPage />
          </RequireRole>
        ),
      },
      // A antiga página Campos virou Configurações › Campos; links velhos seguem.
      { path: 'campos', element: <Navigate to={ROTAS_CRM.CONFIGURACOES} replace /> },
      {
        // Sem `:secao` (ou com uma oculta), a página leva à primeira visível.
        path: 'configuracoes/:secao?',
        // Papel por subseção (o OPERADOR edita o próprio layout): a página decide.
        element: <ConfiguracoesCrmPage />,
      },
    ],
  },
  {
    // S2-B03: a agenda da equipe (módulo `agenda` + flag `agenda.base`; o 403 do back vira estado da página).
    path: ROTAS_AGENDA.RAIZ.slice(1),
    element: <AgendaRoute />,
  },
  {
    // S3-A01: o cadastro da agenda (recursos, serviços, expediente, bloqueios e regras).
    path: ROTAS_AGENDA.CADASTRO.slice(1),
    element: <AgendaCadastroRoute />,
  },
  {
    // S3-B02: a lista de espera (a equipe vê e remove; o DONO configura os avisos).
    path: ROTAS_AGENDA.LISTA_DE_ESPERA.slice(1),
    element: <ListaDeEsperaRoute />,
  },
  {
    path: 'atendimento',
    children: [
      { index: true, element: <AtendimentoEntrada /> },
      {
        path: 'inbox',
        element: (
          <RequireRole
            roles={PAPEIS_DO_INBOX}
            feature={ATENDIMENTO_FEATURES.INBOX}
            fallback="/dashboard"
          >
            <InboxRoute />
          </RequireRole>
        ),
        // Ficha do lead por cima da caixa (`?conversa=` segue na URL): fechar volta à conversa.
        children: [{ path: 'leads/:leadId', element: <LeadSheet /> }],
      },
      {
        path: 'templates',
        element: (
          <RequireRole
            roles={PAPEIS_CANAIS}
            feature={ATENDIMENTO_FEATURES.CANAL_WHATSAPP}
            fallback="/dashboard"
          >
            <TemplatesRoute />
          </RequireRole>
        ),
      },
      {
        // Sem `:secao` (ou com um inexistente), a página leva à primeira seção.
        // Sem flag na rota: a página filtra as seções (Privacidade vale sem a IA).
        path: 'configuracoes/:secao?',
        element: (
          <RequireRole roles={PAPEIS_CANAIS} fallback="/dashboard">
            <ConfiguracoesAtendimentoRoute />
          </RequireRole>
        ),
      },
      {
        // Canvas de uma rotina (S3-E03): as mesmas permissões das rotinas.
        path: 'configuracoes/rotinas/:id/fluxo',
        element: (
          <RequireRole
            roles={PAPEIS_GESTAO_BOT}
            feature={ATENDIMENTO_FEATURES.IA}
            fallback="/dashboard"
          >
            <FluxoDaRotinaRoute />
          </RequireRole>
        ),
      },
      {
        // Configuração guiada do bot (S2-G10): só o DONO liga, com a flag da IA.
        path: 'configuracao-guiada',
        element: (
          <RequireRole
            roles={PAPEIS_GESTAO_BOT}
            feature={ATENDIMENTO_FEATURES.IA}
            fallback="/dashboard"
          >
            <ConfiguracaoGuiadaPage />
          </RequireRole>
        ),
      },
      {
        path: 'canais',
        element: (
          <RequireRole
            roles={PAPEIS_CANAIS}
            feature={ATENDIMENTO_FEATURES.CANAL_WHATSAPP}
            fallback="/dashboard"
          >
            <CanaisPage />
          </RequireRole>
        ),
      },
      {
        // Catálogo de etiquetas de conversa (S2-A07): só o DONO gerencia; a equipe etiqueta no inbox.
        path: 'etiquetas',
        element: (
          <RequireRole
            roles={PAPEIS_QUE_GERENCIAM_ETIQUETAS}
            feature={ATENDIMENTO_FEATURES.INBOX}
            fallback="/dashboard"
          >
            <EtiquetasPage />
          </RequireRole>
        ),
      },
      {
        // Respostas rápidas do "/" (S2-G03): só o DONO cadastra; a equipe usa no inbox.
        path: 'respostas-rapidas',
        element: (
          <RequireRole
            roles={PAPEIS_QUE_GERENCIAM_RESPOSTAS}
            feature={ATENDIMENTO_FEATURES.INBOX}
            fallback="/dashboard"
          >
            <RespostasRapidasPage />
          </RequireRole>
        ),
      },
      {
        path: 'metricas',
        element: (
          <RequireRole
            roles={PAPEIS_CANAIS}
            feature={ATENDIMENTO_FEATURES.INBOX}
            fallback="/dashboard"
          >
            <MetricasRoute />
          </RequireRole>
        ),
      },
      {
        path: 'uso-ia',
        element: (
          <RequireRole
            roles={PAPEIS_CANAIS}
            feature={ATENDIMENTO_FEATURES.IA}
            fallback="/dashboard"
          >
            <UsoIaPage />
          </RequireRole>
        ),
      },
    ],
  },
  { path: 'configuracoes', element: <ConfiguracoesPage /> },
  { path: '*', element: <Navigate to="dashboard" replace /> },
];
