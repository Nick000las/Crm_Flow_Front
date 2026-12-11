/**
 * @file Alternância Quadro | Lista de Negócios. São links (a visão mora na URL e o voltar do
 * navegador funciona); busca e filtros seguem como estão.
 */
import { KanbanSquare, List } from 'lucide-react';
import { Link } from 'react-router-dom';

import { cn } from '@/lib/utils';

import { searchDaVisao, VISOES } from '../../lib/negocios-url';
import { ROTAS_CRM } from '../../rotas';

const ITENS = Object.freeze([
  { visao: VISOES.QUADRO, rotulo: 'Quadro', icone: KanbanSquare },
  { visao: VISOES.LISTA, rotulo: 'Lista', icone: List },
]);

/**
 * @param {{ visao: string, search: string }} props `search`: o `?…` atual da localização
 */
export function AlternanciaVisao({ visao, search }) {
  return (
    <nav
      aria-label="Visão dos negócios"
      className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-muted/40 p-0.5"
      data-tour="crm-negocios-visao"
    >
      {ITENS.map(({ visao: valor, rotulo, icone: Icone }) => {
        const ativa = valor === visao;

        return (
          <Link
            aria-current={ativa ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50',
              ativa
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
            key={valor}
            to={{ pathname: ROTAS_CRM.NEGOCIOS, search: searchDaVisao(search, valor) }}
          >
            <Icone className="size-3.5" aria-hidden="true" />
            {rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
