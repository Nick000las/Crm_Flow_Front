/**
 * @file Busca, etapa, status e responsável da lista de Negócios. Cada controle é um parâmetro da
 * URL; o servidor filtra.
 */
import { FilterX } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { OPCOES_DE_STATUS } from '../../lib/negocios-lista';
import { TEXTOS_PONTUACAO } from '../../lib/pontuacao-textos';
import { BuscaLeads } from '../busca-leads';
import { SelectSimples } from '../select-simples';

/**
 * @param {{
 *   busca: string,
 *   etapa: string,
 *   categoria: string,
 *   responsavel: string,
 *   faixaPontuacao?: string,
 *   faixas?: { valor: string, rotulo: string }[],
 *   etapas: { valor: string, rotulo: string }[],
 *   usuarios: { id: string, nome: string }[],
 *   onBusca: (busca: string) => void,
 *   onFiltro: (mudancas: { etapa?: string, categoria?: string, responsavel?: string, faixaPontuacao?: string }) => void,
 *   onLimpar: () => void,
 *   comFiltro: boolean,
 * }} props
 */
export function FiltrosDaLista({
  busca,
  etapa,
  categoria,
  responsavel,
  faixaPontuacao = '',
  faixas = [],
  etapas,
  usuarios,
  onBusca,
  onFiltro,
  onLimpar,
  comFiltro,
}) {
  const responsaveis = usuarios.map((usuario) => ({ valor: usuario.id, rotulo: usuario.nome }));

  return (
    <section
      aria-label="Busca e filtros da lista de negócios"
      className="flex flex-wrap items-center gap-2"
      data-tour="crm-negocios-filtros"
    >
      <BuscaLeads
        busca={busca}
        onBuscaChange={onBusca}
        placeholder="Buscar por negócio ou pessoa…"
      />
      <SelectSimples
        aria-label="Filtrar por etapa"
        className="w-44 text-sm"
        onChange={(valor) => onFiltro({ etapa: valor })}
        opcoes={etapas}
        size="sm"
        value={etapa}
        vazio="Todas as etapas"
      />
      <SelectSimples
        aria-label="Filtrar por status"
        className="w-40 text-sm"
        onChange={(valor) => onFiltro({ categoria: valor })}
        opcoes={OPCOES_DE_STATUS}
        size="sm"
        value={categoria}
        vazio="Todos os status"
      />
      <SelectSimples
        aria-label="Filtrar por responsável"
        className="w-48 text-sm"
        onChange={(valor) => onFiltro({ responsavel: valor })}
        opcoes={responsaveis}
        size="sm"
        value={responsavel}
        vazio="Todos os responsáveis"
      />
      {faixas.length > 0 && (
        <SelectSimples
          aria-label={TEXTOS_PONTUACAO.filtroRotulo}
          className="w-44 text-sm"
          onChange={(valor) => onFiltro({ faixaPontuacao: valor })}
          opcoes={faixas}
          size="sm"
          value={faixaPontuacao}
          vazio={TEXTOS_PONTUACAO.filtroTodas}
        />
      )}
      {comFiltro && (
        <Button onClick={onLimpar} size="sm" type="button" variant="ghost">
          <FilterX aria-hidden="true" />
          Limpar filtros
        </Button>
      )}
    </section>
  );
}
