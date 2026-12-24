/**
 * @file Rotas autenticadas. O portão de acesso mora na rota-pai (AppLayout).
 */
import { Navigate } from 'react-router-dom';

import { Tela } from '@/components/tela';
import { TELAS } from '@/lib/telas';
import { PortaoDaAgenda } from '@/modules/agenda/components/portao-da-agenda';
import { ROTAS_AGENDA } from '@/modules/agenda/constants';
import { AbasDaPagina } from '@/modules/atendimento/components/abas-da-pagina';
import {
  ATENDIMENTO_FEATURES,
  PAPEIS_CANAIS,
  PAPEIS_GESTAO_BOT,
  ROTAS_ATENDIMENTO,
} from '@/modules/atendimento/constants';
import { PAPEIS_DO_INBOX } from '@/modules/atendimento/inbox/constants';
import { PAPEIS_QUE_GERENCIAM_RESPOSTAS } from '@/modules/atendimento/inbox/respostas-rapidas-constants';
import { ABAS_DE_MENSAGENS, ABAS_DE_RESULTADOS } from '@/modules/atendimento/lib/abas-do-menu';
import AtendimentoEntrada from '@/modules/atendimento/pages/atendimento-entrada';
import {
  RedirecionarParaNegocios,
  RedirecionarParaPainel,
} from '@/modules/crm/components/redirecionar-para-negocios';
import { CRM_FEATURES, PAPEIS_GESTAO } from '@/modules/crm/constants';
import { ROTAS_CRM } from '@/modules/crm/rotas';
import DashboardPage from '@/modules/dashboard/pages/dashboard-page';
import { MODULO_KANBAN } from '@/modules/kanban/constants';
import BoardsManagementRoute from '@/modules/kanban/pages/boards-management-route';
import KanbanEntryPage from '@/modules/kanban/pages/kanban-entry-page';
import KanbanLayout from '@/modules/kanban/pages/kanban-layout';

import { Redirecionar } from '../redirecionar';
import { RequireRole } from '../require-role';

/** Rotas autenticadas. O portão de acesso mora na rota-pai (AppLayout). */
export const appRoutes = [
  { index: true, element: <Navigate to="dashboard" replace /> },
  { path: 'dashboard', element: <DashboardPage /> },
  {
    path: 'kanban',
    element: <KanbanLayout />,
    children: [
      {
        index: true,
        element: (
          <RequireRole fallback="/dashboard" moduleKey={MODULO_KANBAN}>
            <KanbanEntryPage />
          </RequireRole>
        ),
      },
      { path: 'quadros', element: <BoardsManagementRoute /> },
      {
        // Sem o portão do Kanban: é do CRM. Rota antiga do quadro comercial (S2-012): vira CRM › Negócios, com search e state.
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
        element: <Tela de={TELAS.leads} />,
        children: [
          { index: true, element: null },
          { path: 'leads/:leadId', element: <Tela de={TELAS.ficha} /> },
        ],
      },
      {
        // Negócios (S2-012): o quadro e a lista de oportunidades. O socket do quadro vem do
        // `KanbanLayout`, que só se reaproveita aqui como pai da rota; a ficha abre por cima.
        element: <KanbanLayout />,
        children: [
          {
            path: 'negocios',
            element: <Tela de={TELAS.negocios} />,
            children: [
              { path: 'leads/:leadId', element: <Tela de={TELAS.ficha} /> },
              // S2-013: o painel do negócio, por cima do quadro e da lista.
              { path: 'oportunidades/:oportunidadeId', element: <Tela de={TELAS.painel} /> },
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
        element: <Tela de={TELAS.previsao} />,
        children: [{ path: 'leads/:leadId', element: <Tela de={TELAS.ficha} /> }],
      },
      {
        path: 'formularios',
        element: (
          <RequireRole
            roles={PAPEIS_GESTAO}
            feature={CRM_FEATURES.FORMULARIOS}
            fallback={ROTAS_CRM.LISTA}
          >
            <Tela de={TELAS.formularios} />
          </RequireRole>
        ),
      },
      {
        path: 'importar',
        element: (
          <RequireRole roles={PAPEIS_GESTAO} fallback={ROTAS_CRM.LISTA}>
            <Tela de={TELAS.importar} />
          </RequireRole>
        ),
      },
      // A antiga página Campos virou Configurações › Campos; links velhos seguem.
      { path: 'campos', element: <Navigate to={ROTAS_CRM.CONFIGURACOES} replace /> },
      {
        // Sem `:secao` (ou com uma oculta), a página leva à primeira visível.
        path: 'configuracoes/:secao?',
        // Papel por subseção (o OPERADOR edita o próprio layout): a página decide.
        element: <Tela de={TELAS.configuracoesDoCrm} />,
      },
    ],
  },
  {
    // S2-B03: a agenda da equipe (módulo `agenda` + flag `agenda.base`; o 403 do back vira estado da página).
    path: ROTAS_AGENDA.RAIZ.slice(1),
    element: (
      <PortaoDaAgenda>
        <Tela de={TELAS.agenda} />
      </PortaoDaAgenda>
    ),
  },
  {
    // S3-A01: o cadastro da agenda (recursos, serviços, expediente, bloqueios e regras).
    path: ROTAS_AGENDA.CADASTRO.slice(1),
    element: (
      <PortaoDaAgenda>
        <Tela de={TELAS.cadastroDaAgenda} />
      </PortaoDaAgenda>
    ),
  },
  {
    // S3-B02: a lista de espera (a equipe vê e remove; o DONO configura os avisos).
    path: ROTAS_AGENDA.LISTA_DE_ESPERA.slice(1),
    element: (
      <PortaoDaAgenda>
        <Tela de={TELAS.listaDeEspera} />
      </PortaoDaAgenda>
    ),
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
            <Tela de={TELAS.conversas} />
          </RequireRole>
        ),
        // Ficha do lead por cima da caixa (`?conversa=` segue na URL): fechar volta à conversa.
        children: [{ path: 'leads/:leadId', element: <Tela de={TELAS.ficha} /> }],
      },
      {
        // Sem `:secao` (ou com um inexistente), a página leva à primeira seção.
        // Sem flag na rota: a página filtra as seções (Privacidade vale sem a IA).
        path: 'configuracoes/:secao?',
        element: (
          <RequireRole roles={PAPEIS_CANAIS} fallback="/dashboard">
            <Tela de={TELAS.configuracoesDoAtendimento} />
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
            <Tela de={TELAS.fluxoDaRotina} />
          </RequireRole>
        ),
      },
      // Rotas antigas: viraram abas das Configurações (a página confere papel e flag).
      {
        path: 'configuracao-guiada',
        element: <Redirecionar para={ROTAS_ATENDIMENTO.CONFIGURACAO_GUIADA} />,
      },
      { path: 'canais', element: <Redirecionar para={ROTAS_ATENDIMENTO.CANAIS} /> },
      { path: 'etiquetas', element: <Redirecionar para={ROTAS_ATENDIMENTO.ETIQUETAS} /> },
      {
        element: <AbasDaPagina abas={ABAS_DE_MENSAGENS} rotulo="Mensagens prontas" />,
        children: [
          {
            // Respostas rápidas do "/" (S2-G03): só o DONO cadastra; a equipe usa no inbox.
            path: 'respostas-rapidas',
            element: (
              <RequireRole
                roles={PAPEIS_QUE_GERENCIAM_RESPOSTAS}
                feature={ATENDIMENTO_FEATURES.INBOX}
                fallback="/dashboard"
              >
                <Tela de={TELAS.respostasRapidas} />
              </RequireRole>
            ),
          },
          {
            path: 'templates',
            element: (
              <RequireRole
                roles={PAPEIS_CANAIS}
                feature={ATENDIMENTO_FEATURES.CANAL_WHATSAPP}
                fallback="/dashboard"
              >
                <Tela de={TELAS.templates} />
              </RequireRole>
            ),
          },
        ],
      },
      {
        element: <AbasDaPagina abas={ABAS_DE_RESULTADOS} descricoesCurtas rotulo="Resultados" />,
        children: [
          {
            path: 'metricas',
            element: (
              <RequireRole
                roles={PAPEIS_CANAIS}
                feature={ATENDIMENTO_FEATURES.INBOX}
                fallback="/dashboard"
              >
                <Tela de={TELAS.metricas} />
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
                <Tela de={TELAS.usoDeIa} />
              </RequireRole>
            ),
          },
        ],
      },
    ],
  },
  { path: 'configuracoes', element: <Tela de={TELAS.conta} /> },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
];
