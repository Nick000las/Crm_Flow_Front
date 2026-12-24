/**
 * @file Árvore das páginas públicas: formulário (`/f/:token`), status da plataforma (`/status`),
 * descadastro dos lembretes de tarefa (`/lembretes/descadastro`) e convite para a equipe (`/convite`).
 * Sem `AuthProvider`, então sem restaurar sessão, sem `/auth/me` e sem redirecionar para o login.
 * Quem decide entre esta árvore e a do app é o `main.jsx` (`ehPaginaPublica`).
 */
import { Route, Routes } from 'react-router-dom';

import ConvitePage from '@/modules/auth/pages/convite-page';
import DescadastroLembretesPage from '@/modules/crm/pages/descadastro-lembretes-page';
import FormularioPublicoPage from '@/modules/crm/pages/formulario-publico-page';
import ConfirmarInscricaoPage from '@/modules/status/pages/confirmar-inscricao-page';
import DescadastroPage from '@/modules/status/pages/descadastro-page';
import IncidentePage from '@/modules/status/pages/incidente-page';
import StatusPage from '@/modules/status/pages/status-page';

export default function PaginaPublicaApp() {
  return (
    <Routes>
      <Route element={<FormularioPublicoPage />} path="/f/:token" />
      <Route element={<StatusPage />} path="/status" />
      <Route element={<IncidentePage />} path="/status/incidentes/:incidenteId" />
      {/* Links dos e-mails (M6): os caminhos são combinados com o back. */}
      <Route element={<ConfirmarInscricaoPage />} path="/status/confirmar" />
      <Route element={<DescadastroPage />} path="/status/descadastro" />
      {/* Caminho do M4, antes dos e-mails: segue funcionando. */}
      <Route element={<DescadastroPage />} path="/status/cancelar" />
      <Route element={<StatusPage />} path="/status/*" />
      {/* Link dos e-mails de lembrete de tarefa (M6.2): o caminho é combinado com o back. */}
      <Route element={<DescadastroLembretesPage />} path="/lembretes/descadastro" />
      {/* Link do e-mail de convite para a equipe (U1): o caminho é combinado com o back. */}
      <Route element={<ConvitePage />} path="/convite" />
    </Routes>
  );
}
