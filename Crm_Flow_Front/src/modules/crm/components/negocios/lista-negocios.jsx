/**
 * @file Visão Lista de Negócios: tabela paginada de oportunidades com busca, filtro por etapa,
 * status e responsável, e ordenação. Tudo mora na URL e o servidor filtra, ordena e pagina. Clicar
 * num negócio abre a ficha da pessoa por cima, como no quadro.
 */
import { useCallback, useMemo } from 'react';
import { SearchX, Table2 } from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
import { Button } from '@/components/ui/button';
import { usePontuacaoConfig } from '@/modules/atendimento/hooks/use-pontuacao';
import { isAccessError } from '@/services/api';

import { useCampos } from '../../hooks/use-campos';
import { useEstadoLista } from '../../hooks/use-estado-lista';
import { useNegocios } from '../../hooks/use-negocios';
import { useUsuarios } from '../../hooks/use-usuarios';
import {
  colunasDaLista,
  consultaDaLista,
  proximaOrdem,
  TAMANHO_MAXIMO_DA_LISTA,
  TAMANHOS_DA_LISTA,
} from '../../lib/negocios-lista';
import { escreverNegocios, lerFiltrosDaLista } from '../../lib/negocios-url';
import { caminhoDoPainel } from '../../lib/painel-negocio';
import { opcoesDeFaixa } from '../../lib/pontuacao';
import { idNegocioDaLista } from '../../rotas';
import { Paginacao } from '../paginacao';
import { FiltrosDaLista } from './filtros-da-lista';
import { TabelaDeNegocios } from './tabela-de-negocios';

const CAMPOS_VAZIOS = [];

/**
 * @param {{ funilId: string, pipeline: import('../../lib/pipelines').Pipeline | undefined }} props
 */
export function ListaNegocios({ funilId, pipeline }) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { estado, atualizar } = useEstadoLista();
  const filtros = useMemo(() => lerFiltrosDaLista(searchParams), [searchParams]);
  const camposQuery = useCampos();
  const { usuarios, nomePorId } = useUsuarios();
  const campos = camposQuery.data ?? CAMPOS_VAZIOS;
  // As faixas do filtro vêm da configuração (S2-E06). Quem não pode lê-la (403) fica só com
  // "todas"; com a pontuação desligada, a coluna e o filtro somem.
  const pontuacaoConfig = usePontuacaoConfig();
  const comPontuacao = pontuacaoConfig.data?.ativo !== false;
  const faixas = useMemo(
    () => (comPontuacao ? opcoesDeFaixa(pontuacaoConfig.data?.faixas) : []),
    [comPontuacao, pontuacaoConfig.data],
  );
  const colunas = useMemo(
    () => colunasDaLista(campos, { pontuacao: comPontuacao }),
    [campos, comPontuacao],
  );
  // Sem `/fields`, não se sabe o que o papel pode ordenar: a lista espera, em vez de levar 400.
  const consulta = camposQuery.data
    ? consultaDaLista({
        funilId,
        busca: estado.busca,
        pagina: estado.pagina,
        tamanho: estado.tamanho,
        etapa: filtros.etapa,
        categoria: filtros.categoria,
        responsavel: filtros.responsavel,
        faixaPontuacao: filtros.faixaPontuacao,
        ordem: filtros.ordem,
        direcao: filtros.direcao,
      })
    : null;
  const query = useNegocios(consulta);
  const etapas = useMemo(
    () =>
      (pipeline?.status ?? [])
        .filter((status) => status.ativo)
        .map((status) => ({ valor: status.key, rotulo: status.label })),
    [pipeline],
  );
  const comFiltro = Boolean(
    estado.busca ||
    filtros.etapa ||
    filtros.categoria ||
    filtros.responsavel ||
    filtros.faixaPontuacao,
  );

  const mudarFiltros = useCallback(
    (mudancas) => setSearchParams((atuais) => escreverNegocios(atuais, mudancas)),
    [setSearchParams],
  );
  const limpar = () =>
    setSearchParams((atuais) => {
      const proximos = escreverNegocios(atuais, {
        etapa: '',
        categoria: '',
        responsavel: '',
        faixaPontuacao: '',
      });

      proximos.delete('q');

      return proximos;
    });

  function abrir(negocio) {
    navigate(caminhoDoPainel(negocio.id, search), {
      state: { focoAoFechar: idNegocioDaLista(negocio.id) },
    });
  }

  const erro = camposQuery.error ?? query.error;
  const pagina = query.data;
  let conteudo;

  if (isAccessError(erro)) {
    conteudo = <AcessoIndisponivel error={erro} />;
  } else if (erro) {
    conteudo = <ApiErrorAlert error={erro} id="negocios-erro" />;
  } else if (!pagina) {
    conteudo = <TableSkeleton columns={colunas.length} label="Carregando negócios…" />;
  } else if (pagina.total === 0) {
    conteudo = comFiltro ? (
      <EmptyState
        description="Nenhum negócio deste funil corresponde à busca e aos filtros atuais."
        icon={SearchX}
        title="Nenhum negócio encontrado"
      >
        <Button onClick={limpar} variant="outline">
          Limpar busca e filtros
        </Button>
      </EmptyState>
    ) : (
      <EmptyState
        description="Os negócios deste funil aparecem aqui assim que forem criados."
        icon={Table2}
        title="Nenhum negócio neste funil"
      />
    );
  } else if (pagina.itens.length === 0) {
    conteudo = (
      <EmptyState
        description="A lista ficou menor do que a página pedida."
        icon={SearchX}
        title="Esta página não tem negócios"
      >
        <Button onClick={() => atualizar({ pagina: 1 })} variant="outline">
          Ir para a primeira página
        </Button>
      </EmptyState>
    );
  } else {
    conteudo = (
      <>
        <TabelaDeNegocios
          atualizando={query.isPlaceholderData}
          colunas={colunas}
          negocios={pagina.itens}
          nomePorId={nomePorId}
          onAbrir={abrir}
          onOrdenar={(campo) => {
            const proxima = proximaOrdem({ campo: filtros.ordem, direcao: filtros.direcao }, campo);

            mudarFiltros(proxima);
          }}
          ordem={{ campo: filtros.ordem, direcao: filtros.direcao }}
        />
        <Paginacao
          onChange={atualizar}
          pagina={estado.pagina}
          rotuloTamanho="Negócios por página"
          tamanho={Math.min(estado.tamanho, TAMANHO_MAXIMO_DA_LISTA)}
          tamanhos={TAMANHOS_DA_LISTA}
          total={pagina.total}
        />
      </>
    );
  }

  return (
    <>
      <FiltrosDaLista
        busca={estado.busca}
        categoria={filtros.categoria}
        comFiltro={comFiltro}
        etapa={filtros.etapa}
        etapas={etapas}
        faixaPontuacao={filtros.faixaPontuacao}
        faixas={faixas}
        onBusca={(busca) => atualizar({ busca, pagina: 1 })}
        onFiltro={mudarFiltros}
        onLimpar={limpar}
        responsavel={filtros.responsavel}
        usuarios={usuarios}
      />
      {conteudo}
    </>
  );
}
