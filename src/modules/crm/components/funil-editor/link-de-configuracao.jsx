/**
 * @file Links de dentro do editor de funil. Com rascunho aberto, pedem confirmação antes de sair.
 */
import { Link, useNavigate } from 'react-router-dom';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { useRascunhoConfig } from '../../hooks/use-rascunho-config';
import { ROTAS_CRM } from '../../rotas';

export const CLASSE_LINK = 'font-medium text-primary underline-offset-4 hover:underline';

/** @param {{ to: string, children: import('react').ReactNode }} props */
export function LinkDoEditor({ to, children }) {
  const { confirmarDescarte } = useRascunhoConfig();
  const navigate = useNavigate();

  return (
    <Link
      className={CLASSE_LINK}
      onClick={(event) => {
        // Em outra aba do navegador, o rascunho continua nesta.
        if (event.ctrlKey || event.metaKey || event.shiftKey) {
          return;
        }

        event.preventDefault();
        confirmarDescarte(() => navigate(to));
      }}
      to={to}
    >
      {children}
    </Link>
  );
}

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

  return <LinkDoEditor to={ROTAS_CRM.secaoDeConfiguracao(secao)}>{children}</LinkDoEditor>;
}
