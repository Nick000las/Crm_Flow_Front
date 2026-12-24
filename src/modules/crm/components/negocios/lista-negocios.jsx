/**
 * @file Visão Lista de Negócios: tabela paginada de oportunidades, com a mesma barra do quadro
 * (busca, filtro, visões e Ganhos / Perdidos) e ordem pelo título da coluna. Tudo mora na URL e o
 * servidor filtra, ordena e pagina. Clicar num negócio abre a ficha da pessoa por cima.
 */
import { useCallback, useMemo } from 'react';
import { SearchX, Table2 } from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { TabelaVazia, TableSkeleton } from '@/components/loading-skeletons';
import { SelectSimples } from '@/components/select-simples';
import { Button } from '@/components/ui/button';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';
import { usePontuacaoConfig } from '@/modules/atendimento/hooks/use-pontuacao';
import { isAccessError } from '@/services/api';

import { CATEGORIAS_STATUS } from '../../constants';
import { useCampos } from '../../hooks/use-campos';
import { useEstadoLista } from '../../hooks/use-estado-lista';
import { useFiltroPermitido } from '../../hooks/use-filtro-permitido';
import { useModeloDosNegocios } from '../../hooks/use-modelo-dos-negocios';
import { useNegocios } from '../../hooks/use-negocios';
import { useUsuarios } from '../../hooks/use-usuarios';
import {
  chavesComErro,
  chavesForaDosCampos,
  FILTRO_VAZIO,
  filtroSemChaves,
} from '../../lib/filtro';
import {
  consultaDaLista,
  proximaOrdem,
  TAMANHO_MAXIMO_DA_LISTA,
  TAMANHOS_DA_LISTA,
} from '../../lib/negocios-lista';
import { escreverNegocios, lerFechados, lerFiltrosDaLista } from '../../lib/negocios-url';
import { caminhoDoPainel } from '../../lib/painel-negocio';
import { opcoesDeFaixa } from '../../lib/pontuacao';
import { TEXTOS_PONTUACAO } from '../../lib/pontuacao-textos';
import { montarConsulta, ORDEM_PADRAO } from '../../lib/quadro-consulta';
import { escreverEstadoLista } from '../../lib/url-state';
import { idNegocioDaLista } from '../../rotas';
import { FiltroComCampoOculto } from '../filtro-com-campo-oculto';
import { Paginacao } from '../paginacao';
import { FiltrosDoQuadro } from '../quadro/filtros-do-quadro';
import { TabelaDeNegocios } from './tabela-de-negocios';

const CAMPOS_VAZIOS = [];
const EM_ANDAMENTO = [CATEGORIAS_STATUS.ABERTO];
const FECHADOS = [CATEGORIAS_STATUS.GANHO, CATEGORIAS_STATUS.PERDIDO];

/**
 * @param {{ funilId: string, entrar?: boolean }} props `entrar`: a tabela substituiu outra visão
 */
export function ListaNegocios({ funilId, entrar = false }) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { estado: estadoDaUrl, atualizar } = useEstadoLista();
  const fechados = lerFechados(searchParams);
  const filtros = useMemo(() => lerFiltrosDaLista(searchParams), [searchParams]);
  const camposQuery = useCampos();
  const { usuarios, nomePorId } = useUsuarios();
  const campos = camposQuery.data ?? CAMPOS_VAZIOS;
  const { filtro, comValor, camposDoFiltro } = useFiltroPermitido(
    estadoDaUrl.filtro,
    camposQuery.data,
  );
  const estado = useMemo(() => ({ ...estadoDaUrl, filtro }), [estadoDaUrl, filtro]);
  // As faixas do filtro vêm da configuração (S2-E06). Quem não pode lê-la (403) fica só com
  // "todas"; com a pontuação desligada, a coluna e o filtro somem.
  const pontuacaoConfig = usePontuacaoConfig();
  const comPontuacao = pontuacaoConfig.data?.ativo !== false;
  const faixas = useMemo(
    () => (comPontuacao ? opcoesDeFaixa(pontuacaoConfig.data?.faixas) : []),
    [comPontuacao, pontuacaoConfig.data],
  );
  const modelo = useModeloDosNegocios({
    campos: pontuacaoConfig.isLoading ? null : camposQuery.data,
    pontuacao: comPontuacao,
    fechados,
  });
  // A busca vai à parte: a da lista também procura no título do negócio.
  const { filtros: doFiltro = {} } = montarConsulta({ ...estado, busca: '' }, ORDEM_PADRAO);
  // Sem `/fields`, não se sabe o que o papel pode ordenar: a lista espera, em vez de levar 400.
  const consulta = camposQuery.data
    ? consultaDaLista({
        funilId,
        busca: estado.busca,
        pagina: estado.pagina,
        tamanho: estado.tamanho,
        filtros: { ...doFiltro, categoriaDaEtapa: fechados ? FECHADOS : EM_ANDAMENTO },
        faixaPontuacao: filtros.faixaPontuacao,
        ordem: filtros.ordem,
        direcao: filtros.direcao,
      })
    : null;
  const query = useNegocios(consulta);
  const esperou = useEsperou(!query.data?.total || !query.data.itens.length);
  const comFiltro = Boolean(
    estado.busca || Object.keys(doFiltro).length > 0 || filtros.faixaPontuacao,
  );

  const mudarFiltros = useCallback(
    (mudancas) => setSearchParams((atuais) => escreverNegocios(atuais, mudancas)),
    [setSearchParams],
  );
  const limpar = () =>
    setSearchParams((atuais) =>
      escreverEstadoLista(escreverNegocios(atuais, { faixaPontuacao: '' }), {
        busca: '',
        filtro: FILTRO_VAZIO,
        pagina: 1,
      }),
    );

  function abrir(negocio) {
    navigate(caminhoDoPainel(negocio.id, search), {
      state: { focoAoFechar: idNegocioDaLista(negocio.id) },
    });
  }

  const erro = camposQuery.error ?? query.error;
  const pagina = query.data;
  const ocultosNoFiltro = chavesForaDosCampos(query.error?.fields, campos);
  let conteudo;

  if (isAccessError(erro)) {
    conteudo = <AcessoIndisponivel error={erro} />;
  } else if (ocultosNoFiltro.length > 0) {
    conteudo = (
      <FiltroComCampoOculto
        onTirar={() =>
          atualizar({ filtro: filtroSemChaves(estado.filtro, ocultosNoFiltro), pagina: 1 })
        }
      />
    );
  } else if (erro) {
    conteudo = <ApiErrorAlert error={erro} id="negocios-erro" />;
  } else if (!pagina || pontuacaoConfig.isLoading) {
    conteudo = <TableSkeleton label="Carregando negócios…" modelo={modelo} paginacao rows={8} />;
  } else if (pagina.total === 0) {
    const aviso = comFiltro ? (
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
        description={
          fechados
            ? 'Os negócios ganhos ou perdidos deste funil aparecem aqui.'
            : 'Use “Novo negócio” para começar. Os negócios em andamento deste funil aparecem aqui.'
        }
        icon={Table2}
        title={fechados ? 'Nenhum negócio ganho ou perdido' : 'Nenhum negócio em andamento'}
      />
    );

    conteudo = <TabelaVazia modelo={modelo}>{aviso}</TabelaVazia>;
  } else if (pagina.itens.length === 0) {
    conteudo = (
      <TabelaVazia modelo={modelo}>
        <EmptyState
          description="A lista ficou menor do que a página pedida."
          icon={SearchX}
          title="Esta página não tem negócios"
        >
          <Button onClick={() => atualizar({ pagina: 1 })} variant="outline">
            Ir para a primeira página
          </Button>
        </EmptyState>
      </TabelaVazia>
    );
  } else {
    // Só a entrada da tabela: página, ordem e filtro são com a `ListaAnimada` dela.
    conteudo = (
      <div className={cn('flex min-w-0 flex-col gap-4', (entrar || esperou) && 'flow-aparece')}>
        <TabelaDeNegocios
          atualizando={query.isPlaceholderData}
          modelo={modelo}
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
      </div>
    );
  }

  return (
    <>
      <FiltrosDoQuadro
        atualizar={(mudancas) => atualizar({ ...mudancas, pagina: 1 })}
        campos={campos}
        camposDoFiltro={camposDoFiltro}
        chavesComErro={chavesComErro(query.error?.fields)}
        comValor={comValor}
        estado={estado}
        fechados={fechados}
        nomePorId={nomePorId}
        onFechados={() => mudarFiltros({ fechados: !fechados })}
        placeholder="Buscar por negócio ou lead…"
        usuarios={usuarios}
      >
        {faixas.length > 0 && (
          <SelectSimples
            aria-label={TEXTOS_PONTUACAO.filtroRotulo}
            className="w-44 text-sm"
            onChange={(faixaPontuacao) => mudarFiltros({ faixaPontuacao })}
            opcoes={faixas}
            size="sm"
            value={filtros.faixaPontuacao}
            vazio={TEXTOS_PONTUACAO.filtroTodas}
          />
        )}
      </FiltrosDoQuadro>
      {conteudo}
    </>
  );
}
