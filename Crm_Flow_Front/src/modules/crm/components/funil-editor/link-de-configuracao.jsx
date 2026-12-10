/**
 * @file Link para uma subseção de Configurações dentro do editor de funil.
 */
import { Link } from 'react-router-dom';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { ROTAS_CRM } from '../../rotas';

export const CLASSE_LINK = 'font-medium text-primary underline-offset-4 hover:underline';

/**
 * Link para uma subseção de Configurações; sem a flag ligada, só o nome (a seção não abriria).
 *
 * @param {{ secao: string, feature?: string, children: import('react').ReactNode }} props
 */
export function LinkDeConfiguracao({ secao, feature, children }) {
  const { user } = useAuth();

  if (feature && !podeVer({ feature }, user)) {
    return <strong className="font-medium text-foreground">{children}</strong>;
  }

  return (
    <Link className={CLASSE_LINK} to={ROTAS_CRM.secaoDeConfiguracao(secao)}>
      {children}
    </Link>
  );
}
