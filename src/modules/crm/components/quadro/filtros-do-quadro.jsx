/**
 * @file A barra de Negócios (Quadro e Lista): busca, filtros, views, Ganhos / Perdidos e ordem: as mesmas peças da lista de leads, e a mesma
 * view vale nas duas telas. O quadro só tem cards ativos, então a `situacao` de uma view não se
 * aplica aqui.
 */
import { useId, useState } from 'react';
import { ArrowDownWideNarrow, ArrowUpNarrowWide, SlidersHorizontal, Trophy } from 'lucide-react';

import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { SelectSimples } from '@/components/select-simples';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { SITUACOES_LEAD } from '../../constants';
import { useLayoutEfetivo } from '../../hooks/use-layout';
import { useFaixasScore } from '../../hooks/use-score';
import { chipsDoFiltro, FILTRO_VAZIO } from '../../lib/filtro';
import { placeholderDaBusca } from '../../lib/layout';
import { DIRECAO, opcoesDeOrdem } from '../../lib/quadro-consulta';
import { estadoDaVisao, visaoDoEstado } from '../../lib/url-state';
import { BuscaLeads } from '../busca-leads';
import { ChipsFiltro } from '../chips-filtro';
import { ConstrutorFiltro } from '../construtor-filtro';
import { ViewsMenu } from '../views-menu';

/**
 * Busca, filtros, views e ordem do quadro: as mesmas peças da lista de leads,
 * e a mesma view vale nas duas telas. O quadro só tem cards ativos, então a
 * `situacao` de uma view não se aplica aqui.
 *
 * @param {{
 *   estado: import('../../lib/url-state').EstadoLista,
 *   atualizar: (mudancas: Partial<import('../../lib/url-state').EstadoLista>) => void,
 *   campos: import('../../types').Campo[],
 *   camposDoFiltro: import('../../types').Campo[],
 *   comValor: boolean,
 *   chavesComErro: Set<string>,
 *   usuarios: { id: string, nome: string }[],
 *   nomePorId: Map<string, string>,
 *   fechados: boolean,
 *   onFechados: () => void,
 *   ordem?: import('../../lib/quadro-consulta').OrdemDoQuadro,
 *   onOrdem?: (ordem: import('../../lib/quadro-consulta').OrdemDoQuadro) => void,
 *   placeholder?: string,
 *   children?: import('react').ReactNode,
 * }} props `campos`: todos os de `/fields`; `camposDoFiltro`: os do construtor. A Lista usa a
 *   mesma barra sem a ordem (ordena pelo título da coluna) e põe os filtros só dela em `children`
 */
export function FiltrosDoQuadro({
  estado,
  atualizar,
  campos,
  camposDoFiltro,
  comValor,
  chavesComErro,
  usuarios,
  nomePorId,
  fechados,
  onFechados,
  ordem,
  onOrdem,
  placeholder,
  children,
}) {
  const idOpcoes = useId();
  const [opcoesAbertas, setOpcoesAbertas] = useState(Boolean(fechados));
  const layout = useLayoutEfetivo();
  const faixasScore = useFaixasScore();
  const crescente = ordem?.direcao === DIRECAO.ASC;
  const IconeDaDirecao = crescente ? ArrowUpNarrowWide : ArrowDownWideNarrow;

  const chips = chipsDoFiltro(estado.filtro, campos, nomePorId, faixasScore);

  return (
    <section aria-label="Busca e filtros dos negócios" data-tour="crm-pipeline-filters">
      {/* "Mais opções" e os chips mudam a altura da barra: o quadro desce e sobe junto. */}
      <AlturaNaTroca chave={`${opcoesAbertas} ${chips.length}`}>
        <div className="flex flex-wrap items-center gap-2">
          <BuscaLeads
            busca={estado.busca}
            onBuscaChange={(busca) => atualizar({ busca })}
            placeholder={placeholder ?? placeholderDaBusca(layout?.identificador ?? null)}
          />
          <ConstrutorFiltro
            campos={camposDoFiltro}
            chavesComErro={chavesComErro}
            comValor={comValor}
            filtro={estado.filtro}
            onAplicar={(filtro) => atualizar({ filtro })}
            titulo="Filtrar negócios"
            usuarios={usuarios}
          />
          <Button
            aria-controls={idOpcoes}
            aria-expanded={opcoesAbertas}
            className="sm:hidden"
            onClick={() => setOpcoesAbertas((aberto) => !aberto)}
            size="sm"
            type="button"
            variant="ghost"
          >
            <SlidersHorizontal aria-hidden="true" />
            Mais opções
          </Button>
          {/* No celular, o secundário fica recolhido para o quadro aparecer na primeira tela. */}
          <div
            className={cn(
              'contents',
              opcoesAbertas
                ? 'max-sm:*:animate-[flow-aparece_var(--motion-duration-fast)_backwards]'
                : 'max-sm:hidden',
            )}
            id={idOpcoes}
          >
            <ViewsMenu
              onAplicar={(filtros) =>
                atualizar({ ...estadoDaVisao(filtros), situacao: SITUACOES_LEAD.ATIVOS })
              }
              visaoAtual={visaoDoEstado({ ...estado, situacao: SITUACOES_LEAD.ATIVOS })}
            />
            <Button
              aria-pressed={fechados}
              onClick={onFechados}
              size="sm"
              type="button"
              variant={fechados ? 'secondary' : 'outline'}
            >
              <Trophy aria-hidden="true" />
              Ganhos / Perdidos
            </Button>
            {children}
            {onOrdem && (
              <div className="flex items-center gap-1.5 sm:ml-auto">
                <SelectSimples
                  aria-label="Ordenar por"
                  className="w-48 text-sm"
                  size="sm"
                  onChange={(campo) => campo && onOrdem({ ...ordem, campo })}
                  opcoes={opcoesDeOrdem(campos)}
                  value={ordem.campo}
                />
                <Button
                  aria-label={
                    crescente
                      ? 'Ordem crescente. Mudar para decrescente'
                      : 'Ordem decrescente. Mudar para crescente'
                  }
                  className="size-8"
                  onClick={() =>
                    onOrdem({ ...ordem, direcao: crescente ? DIRECAO.DESC : DIRECAO.ASC })
                  }
                  size="icon"
                  title={crescente ? 'Crescente' : 'Decrescente'}
                  type="button"
                  variant="outline"
                >
                  <IconeDaDirecao className="size-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className={chips.length > 0 ? 'mt-2' : undefined}>
          <ChipsFiltro
            chavesComErro={chavesComErro}
            chips={chips}
            onLimpar={() => atualizar({ filtro: FILTRO_VAZIO })}
            onRemover={(chip) => atualizar({ filtro: chip.remover() })}
          />
        </div>
      </AlturaNaTroca>
    </section>
  );
}
