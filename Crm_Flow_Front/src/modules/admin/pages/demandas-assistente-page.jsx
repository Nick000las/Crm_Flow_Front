/**
 * @file Pedidos ao assistente (`/admin/assistente`, M8.2): o que os clientes pediram e o assistente
 * ainda não configura, do mais novo para o mais antigo. Só leitura.
 */
import { useState } from 'react';
import { MessageSquareText } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { formatarMomento } from '@/lib/status-plataforma';

import { useAdminRecurso } from '../hooks/use-admin-lista';
import { caminhoDasDemandas, paginasDeDemandas, rotuloDoAlvo } from '../lib/demandas-assistente';

function TabelaDeDemandas({ itens }) {
  return (
    <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
      <Table aria-label="Pedidos ao assistente">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Quando</TableHead>
            <TableHead scope="col">Empresa</TableHead>
            <TableHead scope="col">Tela</TableHead>
            <TableHead scope="col">Pedido</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {itens.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="align-top whitespace-nowrap tabular-nums">
                {formatarMomento(item.criadaEm)}
              </TableCell>
              <TableCell className="align-top">
                <Link
                  className="underline-offset-4 outline-none hover:underline focus-visible:underline"
                  to={`/admin/tenants/${encodeURIComponent(item.tenantId)}`}
                >
                  {item.tenantNome}
                </Link>
              </TableCell>
              <TableCell className="align-top whitespace-nowrap">
                {rotuloDoAlvo(item.alvo)}
              </TableCell>
              <TableCell className="min-w-72 break-words whitespace-pre-wrap">
                {item.pedido}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default function DemandasAssistentePage() {
  const { authApi } = useAdminAuth();
  const [pagina, setPagina] = useState(1);
  const { dados, carregando, erro } = useAdminRecurso(authApi, caminhoDasDemandas(pagina));
  const itens = Array.isArray(dados?.itens) ? dados.itens : [];
  const total = Number(dados?.total) || 0;
  const paginas = paginasDeDemandas(total);
  let conteudo;

  if (carregando) {
    conteudo = <TableSkeleton columns={4} label="Carregando pedidos…" rows={6} />;
  } else if (erro) {
    conteudo = <ApiErrorAlert error={erro} id="admin-demandas-erro" />;
  } else if (total === 0) {
    conteudo = (
      <EmptyState
        description="Quando um cliente pedir algo que o assistente não configura, o pedido aparece aqui."
        icon={MessageSquareText}
        title="Nenhum pedido ainda"
      />
    );
  } else {
    conteudo = <TabelaDeDemandas itens={itens} />;
  }

  return (
    <>
      <PageHeader
        description="O que os clientes pediram e o assistente de configuração ainda não atende."
        title="Pedidos ao assistente"
      />
      <div className="grid gap-3">
        {conteudo}
        {!carregando && (total > 0 || pagina > 1) && (
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="tabular-nums">
              {total.toLocaleString('pt-BR')} {total === 1 ? 'pedido' : 'pedidos'}
            </span>
            {(paginas > 1 || pagina > 1) && (
              <div className="flex items-center gap-2">
                <span className="tabular-nums">
                  Página {pagina} de {paginas}
                </span>
                <Button
                  disabled={pagina <= 1}
                  onClick={() => setPagina(pagina - 1)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Anterior
                </Button>
                <Button
                  disabled={pagina >= paginas}
                  onClick={() => setPagina(pagina + 1)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Próxima
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
