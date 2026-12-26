/**
 * @file Clientes das assinaturas (`/assinaturas/clientes`, M9.1): busca, filtro por dados pendentes e
 * o caminho para a ficha. Não há "novo cliente": cada empresa da plataforma vira um sozinha.
 */
import { Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { TableCell, TableRow } from '@/components/ui/table';
import { Paginacao } from '@/modules/crm/components/paginacao';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { BuscaDaLista } from '../components/busca-da-lista';
import { SeloDaEmpresa } from '../components/selo-da-empresa';
import { TabelaDaLista } from '../components/tabela';
import { useClientes } from '../hooks/use-assinaturas';
import { useFiltroNaUrl } from '../hooks/use-filtro-na-url';
import { queryDaLista, rotaDoCliente, TAMANHOS_DA_LISTA } from '../lib/assinaturas';
import { lerFiltroDeClientes, mascararDocumento, SITUACOES_DO_CLIENTE } from '../lib/clientes';

const COLUNAS = ['Cliente', 'CPF ou CNPJ', 'Empresa', 'Dados para faturar'];
const SITUACOES = Object.entries(SITUACOES_DO_CLIENTE).map(([valor, rotulo]) => ({
  valor,
  rotulo,
}));

export default function ClientesPage() {
  const [params, mudarFiltro] = useFiltroNaUrl();
  const filtro = lerFiltroDeClientes(params);
  const lista = useClientes(queryDaLista(filtro));
  const { itens = [], total = 0 } = lista.data ?? {};
  const filtrando = Boolean(filtro.busca || filtro.situacao);

  return (
    <>
      <PageHeader
        description="Cada empresa da plataforma aparece aqui sozinha. Complete os dados fiscais para poder faturar."
        eyebrow="Assinaturas"
        title="Clientes"
      />
      <div className="mb-3 flex flex-wrap gap-2" data-tour="assinaturas-filtros">
        <BuscaDaLista
          error={lista.error}
          onBuscar={(busca) => mudarFiltro({ busca })}
          rotulo="Buscar cliente"
          valor={filtro.busca}
        />
        <SelectSimples
          aria-label="Dados para faturar"
          className="w-full sm:w-44"
          onChange={(situacao) => mudarFiltro({ situacao })}
          opcoes={SITUACOES}
          value={filtro.situacao}
          vazio="Todos"
        />
      </div>
      <div data-tour="assinaturas-lista">
        <TabelaDaLista
          colunas={COLUNAS}
          consulta={lista}
          rotulo="Clientes"
          vazio={
            itens.length === 0 ? (
              <EmptyState
                description={
                  filtrando
                    ? 'Mude a busca ou o filtro.'
                    : 'Quando uma empresa for criada na plataforma, ela aparece aqui.'
                }
                icon={Building2}
                title="Nenhum cliente encontrado"
              />
            ) : null
          }
        >
          {itens.map((cliente) => (
            <TableRow key={cliente.id}>
              <TableCell className="min-w-48">
                <Link
                  className="rounded-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                  to={rotaDoCliente(cliente.id)}
                >
                  {cliente.nome}
                </Link>
                {cliente.razaoSocial && (
                  <span className="block text-xs text-muted-foreground">{cliente.razaoSocial}</span>
                )}
              </TableCell>
              <TableCell className="tabular-nums">
                {mascararDocumento(cliente.documento) || '—'}
              </TableCell>
              <TableCell>
                <SeloDaEmpresa empresa={cliente.empresa} />
              </TableCell>
              <TableCell>
                {cliente.faltando.length > 0 ? (
                  <Badge variant="warning">Dados incompletos</Badge>
                ) : (
                  <Badge variant="success">Completo</Badge>
                )}
              </TableCell>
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
    </>
  );
}
