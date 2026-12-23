/**
 * @file Busca de um lead ativo para escolher (mesclar, ligar um e-mail). O anonimizado fica fora:
 * o back recusaria.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Skeleton } from '@/components/ui/skeleton';

import { SITUACOES_LEAD } from '../constants';
import { useLeadsSearch } from '../hooks/use-leads-search';
import { FILTRO_VAZIO } from '../lib/filtro';
import { tituloDoLead } from '../lib/layout';
import { BuscaLeads } from './busca-leads';

const RESULTADOS = 10;

/**
 * @param {{
 *   onEscolher: (lead: import('../types').Lead) => void,
 *   idErro: string,
 *   buscaInicial?: string,
 *   ignorarId?: string,
 *   vazio?: string,
 * }} props
 */
export function EscolherLead({
  onEscolher,
  idErro,
  buscaInicial = '',
  ignorarId,
  vazio = 'Nenhum lead encontrado.',
}) {
  const [busca, setBusca] = useState(buscaInicial);
  const resultados = useLeadsSearch({
    busca,
    pagina: 1,
    tamanho: RESULTADOS,
    filtro: FILTRO_VAZIO,
    situacao: SITUACOES_LEAD.ATIVOS,
  });
  const leads = (resultados.data?.itens ?? []).filter(
    (item) => item.id !== ignorarId && !item.anonimizado_em,
  );

  return (
    <>
      <BuscaLeads
        busca={busca}
        onBuscaChange={setBusca}
        placeholder="Buscar por nome, e-mail ou telefone"
      />
      <ApiErrorAlert error={resultados.error} id={idErro} />

      {resultados.isPending ? (
        <Skeleton className="h-24" />
      ) : leads.length === 0 ? (
        !resultados.error && (
          <p className="text-sm text-muted-foreground" role="status">
            {vazio}
          </p>
        )
      ) : (
        <ul className="max-h-64 overflow-y-auto border border-border">
          {leads.map((item) => (
            <li className="border-b border-border last:border-b-0" key={item.id}>
              <button
                className="grid w-full gap-0.5 px-3 py-2 text-left text-sm outline-none hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring/50"
                onClick={() => onEscolher(item)}
                type="button"
              >
                <span className="font-medium">{tituloDoLead(item)}</span>
                <span className="text-xs text-muted-foreground">
                  {[item.email, item.telefone].filter(Boolean).join(' · ') ||
                    'Sem e-mail e telefone'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
