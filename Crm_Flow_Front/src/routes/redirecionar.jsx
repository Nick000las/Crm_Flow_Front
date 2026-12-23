/**
 * @file Redireciona uma rota antiga para a nova, mantendo a busca, a âncora e o estado do link.
 */
import { Navigate, useLocation } from 'react-router-dom';

/** @param {{ para: string }} props */
export function Redirecionar({ para }) {
  const { search, hash, state } = useLocation();

  return <Navigate replace state={state} to={{ pathname: para, search, hash }} />;
}
