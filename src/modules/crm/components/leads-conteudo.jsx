/**
 * @file Corpo da lista: escolhe entre erro, carregando, os estados vazios e a tabela paginada.
 * `acoesDeArquivo` só vem com `crm.arquivo`; `onMesclar`, com `crm.duplicidade` para
 * DONO/MASTER; `selecao`, com isso ou `crm.massa`.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { TabelaVazia, TableSkeleton } from '@/components/loading-skeletons';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { useEsperou } from '@/hooks/use-esperou';

import { SITUACOES_LEAD } from '../constants';
import { useModeloDosLeads } from '../hooks/use-modelo-dos-leads';
import { contarFiltros, FILTRO_VAZIO, filtroSemChaves } from '../lib/filtro';
import { FiltroComCampoOculto } from './filtro-com-campo-oculto';
import { LeadsTable } from './leads-table';
import { LeadsNaoEncontrados, LeadsVazio, PaginaSemLeads, SituacaoVazia } from './leads-vazio';
import { Paginacao } from './paginacao';

const LINHAS_SKELETON = 8;
const ERRO_ID = 'crm-leads-erro';
// Sem `situacao`: limpar a busca não troca de aba.
const SEM_FILTRO = Object.freeze({ busca: '', filtro: FILTRO_VAZIO, pagina: 1 });

/**
 * Corpo da lista: escolhe entre erro, carregando, os estados vazios e a
 * tabela paginada. `acoesDeArquivo` só vem com `crm.arquivo`; `onMesclar`,
 * com `crm.duplicidade` para DONO/MASTER; `selecao`, com isso ou `crm.massa`.
 *
 * @param {{
 *   atualizar: (mudancas: Partial<import('../lib/url-state').EstadoLista>) => void,
 *   botaoNovo: import('react').ReactNode,
 *   carregando: boolean,
 *   colunas: import('../lib/colunas').Coluna[],
 *   colunasProntas: boolean,
 *   erro: unknown,
 *   estado: import('../lib/url-state').EstadoLista,
 *   identificador: import('../lib/layout').ItemLayout | null,
 *   leadsQuery: import('@tanstack/react-query').UseQueryResult<import('../types').PaginaLeads>,
 *   nomePorId: Map<string, string>,
 *   onAbrir: (id: string, opcoes?: { editar?: boolean }) => void,
 *   onExcluir: (lead: import('../types').Lead) => void,
 *   podeImportar: boolean,
 *   situacao: 'ativos' | 'arquivados' | 'lixeira',
 *   acoesDeArquivo?: {
 *     onArquivar: (lead: import('../types').Lead) => void,
 *     onDesarquivar: (lead: import('../types').Lead) => void,
 *     onRestaurar: (lead: import('../types').Lead) => void,
 *     restaurandoId: string | null,
 *   },
 *   onMesclar?: (lead: import('../types').Lead) => void,
 *   onAnonimizar?: (lead: import('../types').Lead) => void,
 *   selecao?: import('./leads-table').SelecaoDaTabela | null,
 *   ocultosNoFiltro?: string[],
 * }} props `ocultosNoFiltro`: chaves do filtro que o usuário não vê (400 do back)
 */
export function LeadsConteudo({
  atualizar,
  botaoNovo,
  carregando,
  colunas,
  colunasProntas,
  erro,
  estado,
  identificador,
  leadsQuery,
  nomePorId,
  onAbrir,
  onExcluir,
  podeImportar,
  situacao,
  acoesDeArquivo,
  onMesclar,
  onAnonimizar,
  selecao,
  ocultosNoFiltro = [],
}) {
  // A tabela só anima a entrada se veio depois do esqueleto ou de um estado vazio. Daí em diante,
  // página, filtro e linhas são com a `ListaAnimada` da tabela.
  const esperou = useEsperou(
    Boolean(carregando || erro || !leadsQuery.data?.total || !leadsQuery.data.itens.length),
  );

  const lixeira = situacao === SITUACOES_LEAD.LIXEIRA;
  const modelo = useModeloDosLeads({
    prontas: colunasProntas,
    colunas,
    identificador,
    comSelecao: Boolean(selecao),
    lixeira,
  });
  const vazia = (aviso) => (
    <div className={esperou ? 'flow-aparece' : undefined}>
      <TabelaVazia modelo={modelo}>{aviso}</TabelaVazia>
    </div>
  );

  if (erro && ocultosNoFiltro.length > 0) {
    return (
      <FiltroComCampoOculto
        onTirar={() =>
          atualizar({ filtro: filtroSemChaves(estado.filtro, ocultosNoFiltro), pagina: 1 })
        }
      />
    );
  }

  if (erro) {
    return <ApiErrorAlert error={erro} id={ERRO_ID} />;
  }

  if (carregando) {
    return (
      <TableSkeleton label="Carregando leads…" modelo={modelo} paginacao rows={LINHAS_SKELETON} />
    );
  }

  const { itens, total } = leadsQuery.data;

  if (total === 0) {
    const consultaRestrita = estado.busca || contarFiltros(estado.filtro) > 0;

    if (consultaRestrita) {
      return vazia(<LeadsNaoEncontrados onLimpar={() => atualizar(SEM_FILTRO)} />);
    }

    if (situacao !== SITUACOES_LEAD.ATIVOS) {
      return vazia(<SituacaoVazia situacao={situacao} />);
    }

    return vazia(<LeadsVazio acaoNovo={botaoNovo} podeImportar={podeImportar} />);
  }

  if (itens.length === 0) {
    return vazia(<PaginaSemLeads onPrimeiraPagina={() => atualizar({ pagina: 1 })} />);
  }

  return (
    <div className={esperou ? 'flow-entra' : undefined}>
      {/* Ligar ou desligar uma coluna move as outras: a tabela nova esmaece. */}
      <TrocaDeConteudo chave={colunas.map((coluna) => coluna.id).join()} deslocar={false}>
        <LeadsTable
          atualizando={leadsQuery.isPlaceholderData}
          colunas={colunas}
          identificador={identificador}
          leads={itens}
          lixeira={lixeira}
          modelo={modelo}
          nomePorId={nomePorId}
          onAbrir={onAbrir}
          onEditar={(id) => onAbrir(id, { editar: true })}
          onExcluir={onExcluir}
          {...acoesDeArquivo}
          onAnonimizar={onAnonimizar}
          onMesclar={onMesclar}
          selecao={selecao}
        />
      </TrocaDeConteudo>
      <Paginacao
        onChange={atualizar}
        pagina={estado.pagina}
        tamanho={estado.tamanho}
        total={total}
      />
    </div>
  );
}
