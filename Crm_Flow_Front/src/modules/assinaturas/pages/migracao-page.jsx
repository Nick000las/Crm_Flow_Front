/**
 * @file A migrar (`/assinaturas/migracao`, M9.8): as empresas ativas que pagam por fora, com o último
 * pagamento e o vencimento sugerido. Migrar é só do DONO.
 */
import { useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { Paginacao } from '@/modules/crm/components/paginacao';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

import { BuscaDaLista } from '../components/busca-da-lista';
import { ErroAoSalvar } from '../components/erro-ao-salvar';
import { MigracaoDialog } from '../components/migracao-dialog';
import { TabelaDaLista } from '../components/tabela';
import { useMigraveis, useOpcoes } from '../hooks/use-assinaturas';
import { useFiltroNaUrl } from '../hooks/use-filtro-na-url';
import {
  queryDaLista,
  rotaDaAssinatura,
  rotaDoCliente,
  TAMANHOS_DA_LISTA,
} from '../lib/assinaturas';
import { detalheDoPagamento, lerFiltroDaMigracao, valorDoPagamento } from '../lib/migracao';

const COLUNAS = ['Cliente', 'Último pagamento por fora', 'Próximo vencimento sugerido'];

function Sugestao({ sugestao }) {
  if (!sugestao) {
    return <span className="text-muted-foreground">Sem sugestão: escolha a data</span>;
  }

  const { mensal, anual } = sugestao.primeiroVencimento;

  return (
    <>
      {formatarDia(mensal)}
      <span className="block text-xs text-muted-foreground">
        No plano anual, {formatarDia(anual)}
      </span>
    </>
  );
}

export default function MigracaoPage() {
  const navigate = useNavigate();
  const [params, mudarFiltro] = useFiltroNaUrl();
  const filtro = lerFiltroDaMigracao(params);
  const lista = useMigraveis(queryDaLista(filtro));
  const opcoes = useOpcoes();
  const [migrando, setMigrando] = useState(null);
  const { editarAssinatura } = opcoes.permissoes;
  const { itens = [], total = 0 } = lista.data ?? {};

  return (
    <>
      <PageHeader
        description="Empresas ativas que pagam por fora. Ao migrar, a primeira cobrança nasce só no próximo vencimento. O sistema não avisa o cliente."
        eyebrow="Assinaturas"
        title="A migrar"
      />
      <div className="mb-3 flex flex-wrap gap-2" data-tour="assinaturas-filtros">
        <BuscaDaLista
          error={lista.error}
          onBuscar={(busca) => mudarFiltro({ busca })}
          rotulo="Buscar cliente"
          valor={filtro.busca}
        />
      </div>
      <div className="grid gap-3" data-tour="assinaturas-lista">
        <ErroAoSalvar error={opcoes.error} title="Não foi possível conferir a sua permissão" />
        <TabelaDaLista
          colunas={editarAssinatura ? [...COLUNAS, ''] : COLUNAS}
          consulta={lista}
          rotulo="Clientes a migrar"
          vazio={
            itens.length === 0 ? (
              <EmptyState
                description={
                  filtro.busca
                    ? 'Mude a busca. Só aparecem empresas ativas e sem assinatura.'
                    : 'Toda empresa ativa já tem assinatura.'
                }
                icon={ArrowRightLeft}
                title={filtro.busca ? 'Nenhum cliente encontrado' : 'Ninguém a migrar'}
              />
            ) : null
          }
        >
          {itens.map((item) => (
            <TableRow key={item.cliente.id}>
              <TableCell className="min-w-48">
                <Link
                  className="rounded-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                  to={rotaDoCliente(item.cliente.id)}
                >
                  {item.cliente.nome}
                </Link>
              </TableCell>
              <TableCell className="tabular-nums">
                {item.ultimoPagamento ? (
                  <>
                    {valorDoPagamento(item.ultimoPagamento)}
                    <span className="block text-xs text-muted-foreground">
                      {detalheDoPagamento(item.ultimoPagamento)}
                    </span>
                  </>
                ) : (
                  <span className="text-muted-foreground">{valorDoPagamento(null)}</span>
                )}
              </TableCell>
              <TableCell className="tabular-nums">
                <Sugestao sugestao={item.sugestao} />
              </TableCell>
              {editarAssinatura && (
                <TableCell className="text-right">
                  <Button
                    aria-label={`Migrar: ${item.cliente.nome}`}
                    onClick={() => setMigrando(item)}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Migrar
                  </Button>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TabelaDaLista>
        {total > 0 && (
          <Paginacao
            onChange={mudarFiltro}
            pagina={filtro.pagina}
            rotuloTamanho="Clientes por página"
            tamanho={filtro.tamanho}
            tamanhos={TAMANHOS_DA_LISTA}
            total={total}
          />
        )}
      </div>
      {migrando && (
        <MigracaoDialog
          ciclos={opcoes.data.ciclos}
          item={migrando}
          onClose={() => setMigrando(null)}
          onFeito={({ id }) => navigate(rotaDaAssinatura(id))}
        />
      )}
    </>
  );
}
