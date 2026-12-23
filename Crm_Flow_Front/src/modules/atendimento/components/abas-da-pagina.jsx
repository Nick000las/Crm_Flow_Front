/**
 * @file Abas no topo das páginas que dividem um item do menu lateral. São links: cada aba é uma
 * rota própria. Com uma aba só (as outras sem papel ou flag), não há o que mostrar.
 */
import { NavLink, Outlet } from 'react-router-dom';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { cn } from '@/lib/utils';

/** @param {{ rotulo: string, abas: readonly import('../lib/abas-do-menu').AbaDoMenu[] }} props */
export function AbasDaPagina({ rotulo, abas }) {
  const { user } = useAuth();
  const visiveis = abas.filter((aba) => podeVer(aba, user));

  return (
    <>
      {visiveis.length > 1 && (
        <nav aria-label={rotulo} className="mb-5 border-b border-border">
          <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
            {visiveis.map((aba) => (
              <li key={aba.key}>
                <NavLink
                  className={({ isActive }) =>
                    cn(
                      '-mb-px block border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset',
                      isActive
                        ? 'border-primary text-foreground'
                        : 'border-transparent text-muted-foreground hover:text-foreground',
                    )
                  }
                  to={aba.path}
                >
                  {aba.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <Outlet />
    </>
  );
}
