/**
 * @file "Quem pode exportar" (M5, só o DONO): um switch por OPERADOR ativo. A mudança vale na hora;
 * o 404 (operador desativado no meio) avisa e recarrega a lista.
 */
import { useState } from 'react';
import { Users } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatarMomento } from '@/lib/status-plataforma';
import { ApiError } from '@/services/api-error';

import { useDefinirPermissaoDeExportar, usePermissoesDeExportar } from '../../hooks/use-exportacao';
import { useUsuarios } from '../../hooks/use-usuarios';

export function PermissoesDeExportar() {
  const query = usePermissoesDeExportar();
  const definir = useDefinirPermissaoDeExportar();
  const { nomePorId } = useUsuarios();
  const [erro, setErro] = useState(null);
  const lista = Array.isArray(query.data) ? query.data : [];

  function alternar(item, podeExportar) {
    setErro(null);

    definir.mutate(
      { usuarioId: item.usuarioId, podeExportar },
      {
        onError: (error) =>
          setErro(
            error?.status === 404
              ? new ApiError(`${item.nome ?? item.email} não é mais um operador ativo da conta.`, {
                  status: 404,
                })
              : error,
          ),
      },
    );
  }

  if (query.isPending) {
    return <TableSkeleton columns={4} label="Carregando operadores…" rows={3} />;
  }

  if (query.error) {
    return <ApiErrorAlert error={query.error} title="Não foi possível carregar os operadores" />;
  }

  if (lista.length === 0) {
    return (
      <EmptyState
        description="Quando a conta tiver operadores, você escolhe aqui quem pode exportar."
        icon={Users}
        title="Nenhum operador ativo na conta"
      />
    );
  }

  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">
        Você sempre pode exportar. O operador com a permissão exporta só o que ele já vê: pipelines
        e campos ocultos para ele não saem.
      </p>
      {erro && <ApiErrorAlert error={erro} title="Não foi possível mudar a permissão" />}
      <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
        <Table aria-label="Quem pode exportar">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Operador</TableHead>
              <TableHead scope="col">E-mail</TableHead>
              <TableHead scope="col">Pode exportar</TableHead>
              <TableHead scope="col">Concedido</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lista.map((item) => {
              const id = `pode-exportar-${item.usuarioId}`;
              const por = item.concedidoPor
                ? (nomePorId.get(item.concedidoPor) ?? item.concedidoPor)
                : null;

              return (
                <TableRow key={item.usuarioId}>
                  <TableCell>
                    <label className="font-medium" htmlFor={id}>
                      {item.nome ?? '—'}
                    </label>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{item.email ?? '—'}</TableCell>
                  <TableCell>
                    <Switch
                      checked={item.podeExportar === true}
                      id={id}
                      onCheckedChange={(ligado) => alternar(item, ligado)}
                    />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {item.podeExportar && item.concedidoEm
                      ? `${formatarMomento(item.concedidoEm)}${por ? ` · por ${por}` : ''}`
                      : '—'}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
