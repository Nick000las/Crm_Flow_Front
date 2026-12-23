/**
 * @file Rota antiga de "Gerenciar quadros": a gestão ficou na própria tela de Quadros, no menu de
 * cada cartão. Links e favoritos antigos continuam abrindo.
 */
import { Navigate } from 'react-router-dom';

export default function BoardsManagementRoute() {
  return <Navigate replace to="/kanban" />;
}
