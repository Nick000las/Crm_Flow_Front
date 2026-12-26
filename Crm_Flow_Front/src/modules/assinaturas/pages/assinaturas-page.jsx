/**
 * @file Assinaturas da Matiz (`/assinaturas/assinaturas`, M9.2 e M9.4): busca pelo cliente, filtro por
 * situação e plano, atalhos para o atraso, e o caminho para o detalhe. Só o DONO contrata.
 */
import { Plus, Repeat } from 'lucide-react';
import { Link } from 'react-router-dom';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Button, buttonVariants } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { textoDeCentavos } from '@/lib/dinheiro';
import { Paginacao } from '@/modules/crm/components/paginacao';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { BuscaDaLista } from '../components/busca-da-lista';
import { SeloDaAssinatura } from '../components/selo-da-assinatura';
import { TabelaDaLista } from '../components/tabela';
import { useAssinaturas, useItens, useOpcoes } from '../hooks/use-assinaturas';
import { useFiltroNaUrl } from '../hooks/use-filtro-na-url';
import {
  queryDaLista,
  rotaDaAssinatura,
  ROTAS_ASSINATURAS,
  TAMANHOS_DA_LISTA,
} from '../lib/assinaturas';
import { PLANOS } from '../lib/catalogo';
import {
  INADIMPLENTE,
  lerFiltroDeAssinaturas,
  opcoesDeSituacao,
  SUSPENSA,
  textoDoMomento,
  textoDosAddons,
  textoDoValor,
} from '../lib/ciclo';

const COLUNAS = ['Cliente', 'Situação', 'Plano', 'Valor, sem cupom', 'Em aberto', 'Próximo passo'];
const ATALHOS = [
  [INADIMPLENTE, 'Inadimplentes'],
  [SUSPENSA, 'Suspensas'],
];

export default function AssinaturasPage() {
  const [params, mudarFiltro] = useFiltroNaUrl();
  const filtro = lerFiltroDeAssinaturas(params);
  const opcoes = useOpcoes();
  // Com os arquivados: ainda há quem os assine.
  const planos = useItens(PLANOS, true);
  const lista = useAssinaturas(queryDaLista(filtro));
  const { editarAssinatura } = opcoes.permissoes;
  const { itens = [], total = 0 } = lista.data ?? {};
  const filtrando = Boolean(filtro.busca || filtro.situacao || filtro.planoId);

  return (
    <>
      <PageHeader
        actions={
          editarAssinatura && (
            <Link className={buttonVariants()} to={ROTAS_ASSINATURAS.NOVA}>
              <Plus aria-hidden="true" />
              Nova assinatura
            </Link>
          )
        }
        description="Quem assina, o quê e quando renova. Como cada cliente é cobrado, pelo Asaas ou à mão, fica na ficha dele."
        eyebrow="Assinaturas"
        title="Assinaturas"
      />
      <div className="mb-3 flex flex-wrap gap-2" data-tour="assinaturas-filtros">
        <BuscaDaLista
          error={lista.error}
          onBuscar={(busca) => mudarFiltro({ busca })}
          rotulo="Buscar cliente"
          valor={filtro.busca}
        />
        <SelectSimples
          aria-label="Situação"
          className="w-full sm:w-52"
          onChange={(situacao) => mudarFiltro({ situacao })}
          opcoes={opcoesDeSituacao(opcoes.data?.situacoesDaAssinatura)}
          value={filtro.situacao}
          vazio="Todas as situações"
        />
        <SelectSimples
          aria-label="Plano"
          className="w-full sm:w-52"
          onChange={(planoId) => mudarFiltro({ planoId })}
          opcoes={(planos.data ?? []).map(({ id, nome }) => ({ valor: id, rotulo: nome }))}
          value={filtro.planoId}
          vazio="Todos os planos"
        />
        {ATALHOS.map(([situacao, rotulo]) => {
          const ativo = filtro.situacao === situacao;

          return (
            <Button
              aria-pressed={ativo}
              key={situacao}
              onClick={() => mudarFiltro({ situacao: ativo ? '' : situacao })}
              type="button"
              variant={ativo ? 'secondary' : 'outline'}
            >
              {rotulo}
            </Button>
          );
        })}
      </div>
      <div data-tour="assinaturas-lista">
        <TabelaDaLista
          colunas={COLUNAS}
          consulta={lista}
          rotulo="Assinaturas"
          vazio={
            itens.length === 0 ? (
              <EmptyState
                description={
                  filtrando
                    ? 'Mude a busca ou os filtros.'
                    : editarAssinatura
                      ? 'Crie um plano e contrate a primeira.'
                      : 'Só o responsável pela conta contrata.'
                }
                icon={Repeat}
                title="Nenhuma assinatura encontrada"
              />
            ) : null
          }
        >
          {itens.map((assinatura) => (
            <TableRow key={assinatura.id}>
              <TableCell className="min-w-48">
                <Link
                  className="rounded-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                  to={rotaDaAssinatura(assinatura.id)}
                >
                  {assinatura.cliente.nome}
                </Link>
              </TableCell>
              <TableCell>
                <SeloDaAssinatura assinatura={assinatura} />
              </TableCell>
              <TableCell className="min-w-40">
                {assinatura.plano.nome}
                {assinatura.addons.length > 0 && (
                  <span className="line-clamp-2 text-xs whitespace-normal text-muted-foreground">
                    {textoDosAddons(assinatura.addons)}
                  </span>
                )}
              </TableCell>
              <TableCell className="tabular-nums">{textoDoValor(assinatura)}</TableCell>
              <TableCell className="tabular-nums">
                {assinatura.emAbertoCentavos > 0 ? (
                  <span className="font-medium">
                    {textoDeCentavos(assinatura.emAbertoCentavos)}
                  </span>
                ) : (
                  <span className="text-muted-foreground">Nada</span>
                )}
              </TableCell>
              <TableCell className="tabular-nums">{textoDoMomento(assinatura)}</TableCell>
            </TableRow>
          ))}
        </TabelaDaLista>
        {total > 0 && (
          <Paginacao
            onChange={mudarFiltro}
            pagina={filtro.pagina}
            rotuloTamanho="Assinaturas por página"
            tamanho={filtro.tamanho}
            tamanhos={TAMANHOS_DA_LISTA}
            total={total}
          />
        )}
      </div>
    </>
  );
}
