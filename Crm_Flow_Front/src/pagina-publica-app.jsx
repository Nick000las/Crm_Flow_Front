/**
 * @file Árvore das páginas públicas: formulário (`/f/:token`) e status da plataforma (`/status`).
 * Sem `AuthProvider`, então sem restaurar sessão, sem `/auth/me` e sem redirecionar para o login.
 * Quem decide entre esta árvore e a do app é o `main.jsx` (`ehPaginaPublica`).
 */
import { Route, Routes } from 'react-router-dom';

import FormularioPublicoPage from '@/modules/crm/pages/formulario-publico-page';
import CancelarInscricaoPage from '@/modules/status/pages/cancelar-inscricao-page';
import IncidentePage from '@/modules/status/pages/incidente-page';
import StatusPage from '@/modules/status/pages/status-page';

export default function PaginaPublicaApp() {
  return (
    <Routes>
      <Route element={<FormularioPublicoPage />} path="/f/:token" />
      <Route element={<StatusPage />} path="/status" />
      <Route element={<IncidentePage />} path="/status/incidentes/:incidenteId" />
      <Route element={<CancelarInscricaoPage />} path="/status/cancelar" />
      <Route element={<StatusPage />} path="/status/*" />
    </Routes>
  );
}
