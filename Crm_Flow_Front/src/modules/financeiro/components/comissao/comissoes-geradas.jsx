/**
 * @file Aba Comissões geradas (M7.4): o que cada pagamento gerou, com filtros por situação e pessoa.
 * A pendente (pagamento do cliente estornado depois de a comissão ser paga) pede uma ação do DONO.
 */
import { useState } from 'react';
import { HandCoins } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { textoDeCentavos } from '@/lib/dinheiro';
import { formatarMomento } from '@/lib/status-plataforma';
import { cn } from '@/lib/utils';

import { useComissoes, useProfissionais } from '../../hooks/use-financeiro';
import { COMISSOES_POR_PAGINA, ESTADOS_DA_COMISSAO, queryDasComissoes } from '../../lib/comissao';
import { formatarDia } from '../../lib/financeiro';
import { CampoDeSelect } from '../campos';
import { ResolverComissaoDialog } from './resolver-comissao-dialog';

function LinhaDaComissao({ comissao, somenteLeitura, onAbrir, onResolver }) {
  const { estado, origem, regra } = comissao;
  const situacao = ESTADOS_DA_COMISSAO[estado];
  const riscado = estado === 'cancelada' && 'line-through opacity-70';

  return (
    <TableRow
      className={cn(
        estado === 'pendente' &&
          'bg-warning/10 [--tom-da-linha:color-mix(in_srgb,var(--warning)_10%,transparent)]',
      )}
    >
      <TableCell className="whitespace-nowrap" data-coluna-auxiliar>
        <span className={cn(riscado)}>{formatarMomento(comissao.criadaEm)}</span>
      </TableCell>
      <TableCell>
        <span className={cn('font-medium', riscado)}>{comissao.profissional.nome}</span>
      </TableCell>
      <TableCell>
        {origem ? (
          <Button
            className="h-auto p-0 text-left whitespace-normal"
            onClick={() => onAbrir(origem.lancamentoId)}
            type="button"
            variant="link"
          >
            {origem.descricao}
          </Button>
        ) : (
          '—'
        )}
        <p className="text-xs text-muted-foreground">
          {regra.nome} · versão {regra.versao}
        </p>
      </TableCell>
      <TableCell className="whitespace-nowrap tabular-nums">
        <span className={cn(riscado)}>{formatarDia(comissao.vencimento)}</span>
      </TableCell>
      <TableCell className="text-right tabular-nums">
        <span className={cn(riscado)}>{textoDeCentavos(comissao.valorCentavos)}</span>
      </TableCell>
      <TableCell>
        <Badge variant={situacao?.variante}>{situacao?.rotulo ?? estado}</Badge>
        {estado === 'pendente' && (
          <p className="mt-1 w-56 text-xs whitespace-normal text-muted-foreground">
            O pagamento do cliente foi estornado, mas a comissão já tinha pagamento.
          </p>
        )}
        {comissao.observacao && (
          <p className="mt-1 w-56 text-xs whitespace-normal break-words text-muted-foreground">
            {comissao.observacao}
          </p>
        )}
      </TableCell>
      <TableCell>
        <div className="flex flex-wrap gap-1">
          {comissao.lancamentoId && (
            <Button
              onClick={() => onAbrir(comissao.lancamentoId)}
              size="sm"
              type="button"
              variant="ghost"
            >
              Ver conta a pagar
            </Button>
          )}
          {estado === 'pendente' && !somenteLeitura && (
            <Button onClick={onResolver} size="sm" type="button" variant="outline">
              Resolver
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}

/** @param {{ somenteLeitura: boolean, onAbrir: (lancamentoId: string) => void, onAviso: (texto: string) => void }} props */
export function ComissoesGeradas({ somenteLeitura, onAbrir, onAviso }) {
  const [filtros, setFiltros] = useState({ estado: '', profissionalId: '' });
  const [pagina, setPagina] = useState(1);
  const [aResolver, setAResolver] = useState(null);
  const lista = useComissoes(queryDasComissoes({ ...filtros, page: pagina }));
  const profissionaisQuery = useProfissionais();
  const itens = lista.data?.itens ?? [];
  const total = Number(lista.data?.total) || 0;
  const paginas = Math.max(1, Math.ceil(total / COMISSOES_POR_PAGINA));
  const filtrando = Boolean(filtros.estado || filtros.profissionalId);

  function filtrar(parcial) {
    setFiltros((atuais) => ({ ...atuais, ...parcial }));
    setPagina(1);
  }

  return (
    <div className="grid gap-4">
      <div className="grid max-w-xl gap-3 sm:grid-cols-2">
        <CampoDeSelect
          id="comissoes-estado"
          onChange={(estado) => filtrar({ estado })}
          opcoes={Object.entries(ESTADOS_DA_COMISSAO).map(([valor, { rotulo }]) => ({
            valor,
            rotulo,
          }))}
          rotulo="Situação"
          value={filtros.estado}
          vazio="Todas"
        />
        <CampoDeSelect
          id="comissoes-pessoa"
          onChange={(profissionalId) => filtrar({ profissionalId })}
          opcoes={(profissionaisQuery.data ?? []).map(({ id, nome, arquivado }) => ({
            valor: id,
            rotulo: arquivado ? `${nome} (arquivado)` : nome,
          }))}
          rotulo="Pessoa"
          value={filtros.profissionalId}
          vazio="Todas"
        />
      </div>

      {lista.isPending ? (
        <TableSkeleton columns={7} label="Carregando comissões…" rows={6} />
      ) : lista.error ? (
        <ApiErrorAlert error={lista.error} title="Não foi possível carregar as comissões" />
      ) : itens.length === 0 ? (
        <EmptyState
          description={
            filtrando
              ? 'Mude os filtros para ver outras.'
              : 'Marque quem recebe na conta a receber. A comissão nasce quando o cliente paga.'
          }
          icon={HandCoins}
          title="Nenhuma comissão"
        />
      ) : (
        <div aria-busy={lista.isFetching} className="grid gap-3">
          <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
            <Table aria-label="Comissões geradas">
              <TableHeader>
                <TableRow>
                  <TableHead data-coluna-auxiliar scope="col">
                    Gerada em
                  </TableHead>
                  <TableHead scope="col">Pessoa</TableHead>
                  <TableHead scope="col">Conta do cliente</TableHead>
                  <TableHead scope="col">Vencimento</TableHead>
                  <TableHead className="text-right" scope="col">
                    Valor
                  </TableHead>
                  <TableHead scope="col">Situação</TableHead>
                  <TableHead scope="col">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {itens.map((comissao) => (
                  <LinhaDaComissao
                    comissao={comissao}
                    key={comissao.id}
                    onAbrir={onAbrir}
                    onResolver={() => setAResolver(comissao)}
                    somenteLeitura={somenteLeitura}
                  />
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="tabular-nums">
              {total.toLocaleString('pt-BR')} {total === 1 ? 'comissão' : 'comissões'}
            </span>
            {paginas > 1 && (
              <div className="flex items-center gap-2">
                <span className="tabular-nums">
                  Página {pagina} de {paginas}
                </span>
                <Button
                  disabled={pagina <= 1}
                  onClick={() => setPagina((atual) => atual - 1)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Anterior
                </Button>
                <Button
                  disabled={pagina >= paginas}
                  onClick={() => setPagina((atual) => atual + 1)}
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

      <ResolverComissaoDialog
        comissao={aResolver}
        onClose={() => setAResolver(null)}
        onResolvida={() => {
          setAResolver(null);
          onAviso('Comissão resolvida.');
        }}
        onVerConta={(lancamentoId) => {
          setAResolver(null);
          onAbrir(lancamentoId);
        }}
      />
    </div>
  );
}
