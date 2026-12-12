/**
 * @file Log de acessos do MASTER (M4): filtros por evento e período, tabela com IP e dispositivo
 * resumido, e paginação. Serve à página global (com coluna de tenant) e à aba do tenant.
 */
import { useId, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { resumirDispositivo } from '@/lib/dispositivo';
import { formatarMomento } from '@/lib/status-plataforma';

import { useAcessosAdmin } from '../hooks/use-acessos-admin';
import { eventoDeFalha, EVENTOS_DE_ACESSO, rotuloDoEvento, TAMANHO_ACESSOS } from '../lib/acessos';

const TODOS = 'todos';

/**
 * @param {{ adminApi: { get: Function }, tenantId?: string | null }} props sem `tenantId` = global
 */
export function TabelaDeAcessos({ adminApi, tenantId = null }) {
  const id = useId();
  const [filtros, setFiltros] = useState({ evento: '', de: '', ate: '', pagina: 1 });
  const { dados, carregando, atualizando, erro } = useAcessosAdmin(adminApi, { tenantId, filtros });
  const itens = Array.isArray(dados?.itens) ? dados.itens : [];
  const total = Number(dados?.total) || 0;
  const paginas = Math.max(1, Math.ceil(total / TAMANHO_ACESSOS));
  const global = !tenantId;

  function filtrar(parcial) {
    setFiltros((atuais) => ({ ...atuais, ...parcial, pagina: 1 }));
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-evento`}>Evento</Label>
          <Select
            onValueChange={(valor) => filtrar({ evento: !valor || valor === TODOS ? '' : valor })}
            value={filtros.evento || TODOS}
          >
            <SelectTrigger className="w-64" id={`${id}-evento`}>
              <SelectValue>
                {(valor) => (valor === TODOS ? 'Todos os eventos' : rotuloDoEvento(valor))}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TODOS}>Todos os eventos</SelectItem>
              {Object.entries(EVENTOS_DE_ACESSO).map(([valor, rotulo]) => (
                <SelectItem key={valor} value={valor}>
                  {rotulo}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-de`}>De</Label>
          <Input
            className="w-40 tabular-nums"
            id={`${id}-de`}
            onChange={(event) => filtrar({ de: event.target.value })}
            type="date"
            value={filtros.de}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-ate`}>Até</Label>
          <Input
            className="w-40 tabular-nums"
            id={`${id}-ate`}
            onChange={(event) => filtrar({ ate: event.target.value })}
            type="date"
            value={filtros.ate}
          />
        </div>
        {(filtros.evento || filtros.de || filtros.ate) && (
          <Button
            onClick={() => setFiltros({ evento: '', de: '', ate: '', pagina: 1 })}
            type="button"
            variant="ghost"
          >
            Limpar filtros
          </Button>
        )}
      </div>

      {carregando ? (
        <TableSkeleton columns={global ? 7 : 6} label="Carregando acessos…" rows={6} />
      ) : erro && itens.length === 0 ? (
        <ApiErrorAlert error={erro} id={`${id}-erro`} />
      ) : itens.length === 0 ? (
        <EmptyState
          description="Logins, falhas, verificações, renovações e saídas aparecem aqui por 6 meses."
          icon={KeyRound}
          title="Nenhum acesso no período"
        />
      ) : (
        <div aria-busy={atualizando} className="grid gap-3">
          <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
            <Table aria-label="Log de acessos">
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Quando</TableHead>
                  <TableHead scope="col">Evento</TableHead>
                  {global && <TableHead scope="col">Tenant</TableHead>}
                  <TableHead scope="col">Escopo</TableHead>
                  <TableHead scope="col">Motivo</TableHead>
                  <TableHead scope="col">IP</TableHead>
                  <TableHead scope="col">Dispositivo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {itens.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {formatarMomento(item.criadoEm)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={eventoDeFalha(item.evento) ? 'destructive' : 'outline'}>
                          {rotuloDoEvento(item.evento)}
                        </Badge>
                        {item.impersonacaoId && <Badge variant="warning">via suporte</Badge>}
                      </div>
                    </TableCell>
                    {global && (
                      <TableCell>
                        {item.tenantId ? (
                          <Link
                            className="font-mono text-xs underline-offset-4 hover:underline"
                            to={`/admin/tenants/${encodeURIComponent(item.tenantId)}?aba=acessos`}
                          >
                            {item.tenantId.slice(0, 8)}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                    )}
                    <TableCell>{item.escopo === 'admin' ? 'Painel' : 'Conta'}</TableCell>
                    <TableCell className="font-mono text-xs">{item.motivo ?? '—'}</TableCell>
                    <TableCell className="font-mono text-xs">{item.ip ?? '—'}</TableCell>
                    <TableCell
                      className="max-w-56 truncate text-xs text-muted-foreground"
                      title={item.dispositivo ?? undefined}
                    >
                      {resumirDispositivo(item.dispositivo)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="tabular-nums">
              {total.toLocaleString('pt-BR')} {total === 1 ? 'acesso' : 'acessos'}
            </span>
            {paginas > 1 && (
              <div className="flex items-center gap-2">
                <span className="tabular-nums">
                  Página {filtros.pagina} de {paginas}
                </span>
                <Button
                  disabled={filtros.pagina <= 1}
                  onClick={() => setFiltros((atuais) => ({ ...atuais, pagina: atuais.pagina - 1 }))}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Anterior
                </Button>
                <Button
                  disabled={filtros.pagina >= paginas}
                  onClick={() => setFiltros((atuais) => ({ ...atuais, pagina: atuais.pagina + 1 }))}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Próxima
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
