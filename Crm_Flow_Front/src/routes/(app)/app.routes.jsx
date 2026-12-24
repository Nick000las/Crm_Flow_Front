/**
 * @file Rotas autenticadas. O portão de acesso mora na rota-pai (AppLayout).
 */
import { Navigate } from 'react-router-dom';

import { PAPEIS_ALERTAS } from '@/modules/alertas/lib/alertas';
import AlertasPage from '@/modules/alertas/pages/alertas-page';
import AssinaturaPage from '@/modules/assinaturas/pages/assinatura-page';
import AssinaturasLayout from '@/modules/assinaturas/pages/assinaturas-layout';
import AssinaturasPage from '@/modules/assinaturas/pages/assinaturas-page';
import CatalogoPage from '@/modules/assinaturas/pages/catalogo-page';
import ClientePage from '@/modules/assinaturas/pages/cliente-page';
import ClientesPage from '@/modules/assinaturas/pages/clientes-page';
import CuponsPage from '@/modules/assinaturas/pages/cupons-page';
import FaturaPage from '@/modules/assinaturas/pages/fatura-page';
import MetricasPage from '@/modules/assinaturas/pages/metricas-page';
import MigracaoPage from '@/modules/assinaturas/pages/migracao-page';
import NotasPage from '@/modules/assinaturas/pages/notas-page';
import NovaAssinaturaPage from '@/modules/assinaturas/pages/nova-assinatura-page';
import RegrasDasAssinaturasPage from '@/modules/assinaturas/pages/regras-page';
import { ATENDIMENTO_FEATURES, PAPEIS_CANAIS } from '@/modules/atendimento/constants';
import { PAPEIS_DO_INBOX } from '@/modules/atendimento/inbox/constants';
import AtendimentoEntrada from '@/modules/atendimento/pages/atendimento-entrada';
import CanaisPage from '@/modules/atendimento/pages/canais-page';
import {
  ConfiguracoesAtendimentoRoute,
  InboxRoute,
  TemplatesRoute,
} from '@/modules/atendimento/pages/rotas-lazy';
import UsoIaPage from '@/modules/atendimento/pages/uso-ia-page';
import ConfiguracoesPage from '@/modules/configuracoes/pages/configuracoes-page';
import FaturaDaContaPage from '@/modules/configuracoes/pages/fatura-da-conta-page';
import { LeadSheet } from '@/modules/crm/components/lead-sheet';
import { CRM_FEATURES, PAPEIS_GESTAO } from '@/modules/crm/constants';
import ConfiguracoesCrmPage from '@/modules/crm/pages/configuracoes-page';
import ExportarPage from '@/modules/crm/pages/exportar-page';
import ForecastPage from '@/modules/crm/pages/forecast-page';
import FormulariosPage from '@/modules/crm/pages/formularios-page';
import FunilEntradaPage from '@/modules/crm/pages/funil-entrada-page';
import ImportarPage from '@/modules/crm/pages/importar-page';
import LeadsPage from '@/modules/crm/pages/leads-page';
import QuadroPage from '@/modules/crm/pages/quadro-page';
import TriagemEmailsPage from '@/modules/crm/pages/triagem-emails-page';
import { ROTAS_CRM } from '@/modules/crm/rotas';
import DashboardPage from '@/modules/dashboard/pages/dashboard-page';
import { PAPEIS_EQUIPE } from '@/modules/equipe/lib/equipe';
import EquipePage from '@/modules/equipe/pages/equipe-page';
import CategoriasPage from '@/modules/financeiro/pages/categorias-page';
import ComissoesPage from '@/modules/financeiro/pages/comissoes-page';
import ConciliacaoPage from '@/modules/financeiro/pages/conciliacao-page';
import ContasPage from '@/modules/financeiro/pages/contas-page';
import FinanceiroLayout from '@/modules/financeiro/pages/financeiro-layout';
import FluxoPage from '@/modules/financeiro/pages/fluxo-page';
import LancamentosPage from '@/modules/financeiro/pages/lancamentos-page';
import BoardsManagementRoute from '@/modules/kanban/pages/boards-management-route';
import KanbanEntryPage from '@/modules/kanban/pages/kanban-entry-page';
import KanbanLayout from '@/modules/kanban/pages/kanban-layout';
import GuiaPage from '@/modules/onboarding/pages/guia-page';
import RoteiroPage from '@/modules/onboarding/pages/roteiro-page';
import AcessosDoSuportePage from '@/modules/suporte/pages/acessos-do-suporte-page';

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
        // Quadro comercial: é do CRM, mas mora no Kanban. A ficha abre por cima.
        path: 'pipeline/:quadroRef',
        element: <QuadroPage />,
        children: [{ path: 'leads/:leadId', element: <LeadSheet /> }],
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
        path: 'funil',
        element: <FunilEntradaPage />,
      },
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
        path: 'emails/triagem',
        element: (
          <RequireRole
            roles={['DONO']}
            feature={CRM_FEATURES.EMAIL}
            foraDoSuporte
            fallback={ROTAS_CRM.LISTA}
          >
            <TriagemEmailsPage />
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
        path: 'configuracoes/:secao?',
        element: (
          <RequireRole
            roles={PAPEIS_CANAIS}
            feature={ATENDIMENTO_FEATURES.IA}
            fallback="/dashboard"
          >
            <ConfiguracoesAtendimentoRoute />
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
  {
    // M9.1: módulo `assinaturas` (DONO e OPERADOR); o portão mora no layout.
    path: 'assinaturas',
    element: <AssinaturasLayout />,
    children: [
      { index: true, element: <Navigate to="assinaturas" replace /> },
      { path: 'assinaturas', element: <AssinaturasPage /> },
      { path: 'assinaturas/nova', element: <NovaAssinaturaPage /> },
      { path: 'assinaturas/:assinaturaId', element: <AssinaturaPage /> },
      {
        path: 'assinaturas/:assinaturaId/cobrancas/:cobrancaId/fatura',
        element: <FaturaPage />,
      },
      { path: 'clientes', element: <ClientesPage /> },
      { path: 'clientes/:clienteId', element: <ClientePage /> },
      { path: 'planos', element: <CatalogoPage key="planos" tipo="planos" /> },
      { path: 'addons', element: <CatalogoPage key="addons" tipo="addons" /> },
      { path: 'cupons', element: <CuponsPage /> },
      { path: 'notas', element: <NotasPage /> },
      { path: 'metricas', element: <MetricasPage /> },
      { path: 'migracao', element: <MigracaoPage /> },
      { path: 'regras', element: <RegrasDasAssinaturasPage /> },
    ],
  },
  {
    // M7.1: módulo `financeiro`, só o DONO; o portão mora no layout.
    path: 'financeiro',
    element: <FinanceiroLayout />,
    children: [
      { index: true, element: <Navigate to="lancamentos" replace /> },
      { path: 'lancamentos', element: <LancamentosPage /> },
      { path: 'fluxo', element: <FluxoPage /> },
      { path: 'contas', element: <ContasPage /> },
      { path: 'conciliacao', element: <ConciliacaoPage /> },
      { path: 'comissoes', element: <ComissoesPage /> },
      { path: 'categorias', element: <CategoriasPage /> },
    ],
  },
  {
    // M8.3: alertas internos da equipe; a configuração é só do DONO.
    path: 'alertas',
    element: (
      <RequireRole roles={PAPEIS_ALERTAS} fallback="/dashboard">
        <AlertasPage />
      </RequireRole>
    ),
  },
  { path: 'configuracoes', element: <ConfiguracoesPage /> },
  { path: 'configuracoes/faturas/:faturaId', element: <FaturaDaContaPage /> },
  {
    // U1: equipe da empresa, só o DONO; na sessão de suporte, só leitura.
    path: 'configuracoes/equipe',
    element: (
      <RequireRole roles={PAPEIS_EQUIPE} fallback="/configuracoes">
        <EquipePage />
      </RequireRole>
    ),
  },
  // M3: só o DONO, enquanto o guia não foi dispensado; a própria página guarda.
  { path: 'guia', element: <GuiaPage /> },
  {
    // M8.4: roteiro do assistente; na sessão de suporte, só leitura.
    path: 'roteiro',
    element: (
      <RequireRole roles={['DONO']} fallback="/dashboard">
        <RoteiroPage />
      </RequireRole>
    ),
  },
  // M4: só o DONO (fora de sessão de suporte); a própria página guarda.
  { path: 'acessos-suporte', element: <AcessosDoSuportePage /> },
  // M5: quem pode exportar (`/crm/export/permissao`); a própria página guarda.
  { path: 'exportar', element: <ExportarPage /> },
  { path: '*', element: <Navigate to="dashboard" replace /> },
];
