/**
 * @file Lançamentos do financeiro (M7.1): abas A receber / A pagar / Lixeira (`?aba=`), filtros,
 * tabela paginada pelo vencimento e o detalhe num painel lateral (`?lancamento=:id`).
 */
import { useCallback, useState } from 'react';
import { Plus, RotateCcw, Wallet } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { textoDeCentavos } from '@/lib/dinheiro';
import { formatarMomento } from '@/lib/status-plataforma';

import { restaurarLancamento } from '../api/financeiro.api';
import { CampoDeData, CampoDeSelect } from '../components/campos';
import { LancamentoDialog } from '../components/lancamento-dialog';
import { LancamentoSheet } from '../components/lancamento-sheet';
import { useCategorias, useLancamentos, useMutacaoFinanceira } from '../hooks/use-financeiro';
import {
  contraparteDoLancamento,
  descreverSerie,
  FILTROS_STATUS,
  formatarDia,
  NATUREZAS,
  queryDosLancamentos,
  rotuloDaCategoria,
  STATUS_LANCAMENTO,
  TAMANHO_LISTA,
  tipoDaCategoria,
} from '../lib/financeiro';
import { opcoesDe } from '../lib/formulario';

const ABAS = Object.freeze({ receber: 'A receber', pagar: 'A pagar', lixeira: 'Lixeira' });
const FILTROS_VAZIOS = Object.freeze({
  status: '',
  vencimentoDe: '',
  vencimentoAte: '',
  categoriaId: '',
  busca: '',
});
const ESPERA_DA_BUSCA_MS = 300;

function Filtros({ natureza, filtros, onChange }) {
  const [texto, setTexto] = useState(filtros.busca);
  const buscarComAtraso = useDebouncedCallback((busca) => onChange({ busca }), ESPERA_DA_BUSCA_MS);
  const categoriasQuery = useCategorias();
  const tipo = tipoDaCategoria(natureza);
  const categorias = (categoriasQuery.data ?? [])
    .filter((categoria) => categoria.tipo === tipo)
    .map((categoria) => ({ valor: categoria.id, rotulo: categoria.nome }));
  const algum = Object.entries(filtros).some(([, valor]) => valor);

  return (
    <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <div className="grid gap-1.5 lg:col-span-1">
        <Label htmlFor="lancamentos-busca">Buscar</Label>
        <Input
          id="lancamentos-busca"
          onChange={(event) => {
            setTexto(event.target.value);
            buscarComAtraso(event.target.value);
          }}
          placeholder="Descrição ou contraparte"
          type="search"
          value={texto}
        />
      </div>
      <CampoDeSelect
        id="lancamentos-status"
        onChange={(status) => onChange({ status })}
        opcoes={opcoesDe(FILTROS_STATUS)}
        rotulo="Situação"
        vazio="Todas"
        value={filtros.status}
      />
      <CampoDeSelect
        id="lancamentos-categoria"
        onChange={(categoriaId) => onChange({ categoriaId })}
        opcoes={categorias}
        rotulo="Categoria"
        vazio="Todas"
        value={filtros.categoriaId}
      />
      <CampoDeData
        id="lancamentos-de"
        onChange={(vencimentoDe) => onChange({ vencimentoDe })}
        rotulo="Vencimento de"
        value={filtros.vencimentoDe}
      />
      <div className="grid gap-1.5">
        <CampoDeData
          id="lancamentos-ate"
          onChange={(vencimentoAte) => onChange({ vencimentoAte })}
          rotulo="Vencimento até"
          value={filtros.vencimentoAte}
        />
      </div>
      {algum && (
        <div className="lg:col-span-5">
          <Button
            onClick={() => {
              setTexto('');
              onChange(FILTROS_VAZIOS);
            }}
            size="sm"
            type="button"
            variant="ghost"
          >
            Limpar filtros
          </Button>
        </div>
      )}
    </div>
  );
}

function Selos({ lancamento }) {
  const status = STATUS_LANCAMENTO[lancamento.status];

  return (
    <div className="flex flex-wrap gap-1">
      {status && <Badge variant={status.variante}>{status.rotulo}</Badge>}
      {lancamento.atrasado && <Badge variant="destructive">Atrasado</Badge>}
    </div>
  );
}

export default function LancamentosPage() {
  const [params, setParams] = useSearchParams();
  const abaDaUrl = params.get('aba');
  const aba = Object.hasOwn(ABAS, abaDaUrl ?? '') ? abaDaUrl : 'receber';
  const naLixeira = aba === 'lixeira';
  const lancamentoId = params.get('lancamento');
  // `?status=atrasado` vem do cartão de atrasados do fluxo.
  const [filtros, setFiltros] = useState(() => ({
    ...FILTROS_VAZIOS,
    status: Object.hasOwn(FILTROS_STATUS, params.get('status') ?? '') ? params.get('status') : '',
  }));
  const [pagina, setPagina] = useState(1);
  const [criando, setCriando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const query = queryDosLancamentos({
    ...filtros,
    natureza: naLixeira ? undefined : aba,
    lixeira: naLixeira,
    page: pagina,
  });
  const lista = useLancamentos(query);
  const restaurar = useMutacaoFinanceira((api, lancamentoId_) =>
    restaurarLancamento(api, lancamentoId_),
  );
  const itens = lista.data?.itens ?? [];
  const total = Number(lista.data?.total) || 0;
  const paginas = Math.max(1, Math.ceil(total / TAMANHO_LISTA));

  const mudarParametro = useCallback(
    (chave, valor) =>
      setParams(
        (atuais) => {
          const proximos = new URLSearchParams(atuais);

          if (valor) {
            proximos.set(chave, valor);
          } else {
            proximos.delete(chave);
          }

          return proximos;
        },
        { replace: chave === 'aba' },
      ),
    [setParams],
  );
  const abrirDetalhe = useCallback((id) => mudarParametro('lancamento', id), [mudarParametro]);
  const fecharDetalhe = useCallback(() => mudarParametro('lancamento', null), [mudarParametro]);

  function trocarAba(valor) {
    setFiltros(FILTROS_VAZIOS);
    setPagina(1);
    setAviso(null);
    mudarParametro('aba', valor);
  }

  function aposCriar(criados) {
    const quantos = Array.isArray(criados) ? criados.length : 1;

    setAviso(quantos > 1 ? `${quantos} lançamentos criados.` : 'Lançamento criado.');
  }

  return (
    <>
      <PageHeader
        actions={
          !naLixeira && (
            <Button onClick={() => setCriando(true)}>
              <Plus aria-hidden="true" />
              {aba === 'pagar' ? 'Nova conta a pagar' : 'Nova conta a receber'}
            </Button>
          )
        }
        description="Contas a receber e a pagar, parcelas e recorrências, com as baixas."
        eyebrow="Financeiro"
        title="Lançamentos"
      />

      <Tabs className="mb-4" onValueChange={trocarAba} value={aba}>
        <TabsList>
          {Object.entries(ABAS).map(([valor, rotulo]) => (
            <TabsTrigger key={valor} value={valor}>
              {rotulo}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {naLixeira ? (
        <Alert className="mb-4" variant="warning">
          <p className="text-sm">Itens na lixeira são apagados de vez depois de 30 dias.</p>
        </Alert>
      ) : (
        <Filtros
          filtros={filtros}
          key={aba}
          natureza={aba}
          onChange={(parcial) => {
            setFiltros((atuais) => ({ ...atuais, ...parcial }));
            setPagina(1);
          }}
        />
      )}

      {aviso && (
        <p className="mb-3 text-sm text-success" role="status">
          {aviso}
        </p>
      )}
      <ApiErrorAlert className="mb-3" error={restaurar.error} title="Não foi possível restaurar" />

      {lista.isPending ? (
        <TableSkeleton columns={7} label="Carregando lançamentos…" rows={6} />
      ) : lista.error && itens.length === 0 ? (
        <ApiErrorAlert error={lista.error} title="Não foi possível carregar os lançamentos" />
      ) : itens.length === 0 ? (
        <EmptyState
          description={
            naLixeira
              ? 'Os lançamentos excluídos ficam aqui por 30 dias.'
              : 'Crie o primeiro lançamento ou mude os filtros.'
          }
          icon={Wallet}
          title={naLixeira ? 'A lixeira está vazia' : 'Nenhum lançamento'}
        />
      ) : (
        <div aria-busy={lista.isFetching} className="grid gap-3">
          <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
            <Table aria-label={`Lançamentos: ${ABAS[aba]}`}>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Vencimento</TableHead>
                  <TableHead scope="col">Descrição</TableHead>
                  <TableHead scope="col">{aba === 'pagar' ? 'Fornecedor' : 'Cliente'}</TableHead>
                  <TableHead scope="col">Categoria</TableHead>
                  <TableHead className="text-right" scope="col">
                    Valor
                  </TableHead>
                  <TableHead className="text-right" scope="col">
                    Saldo
                  </TableHead>
                  <TableHead scope="col">{naLixeira ? 'Excluído em' : 'Situação'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {itens.map((item) => {
                  const serie = descreverSerie(item.serie);

                  return (
                    <TableRow key={item.id}>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatarDia(item.vencimento)}
                      </TableCell>
                      <TableCell>
                        <Button
                          className="h-auto p-0 text-left font-medium whitespace-normal"
                          onClick={() => mudarParametro('lancamento', item.id)}
                          type="button"
                          variant="link"
                        >
                          {item.descricao}
                        </Button>
                        <p className="text-xs text-muted-foreground">
                          {[naLixeira && NATUREZAS[item.natureza], serie]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </TableCell>
                      <TableCell className="max-w-48 truncate">
                        {contraparteDoLancamento(item) ?? '—'}
                      </TableCell>
                      <TableCell>{rotuloDaCategoria(item)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {textoDeCentavos(item.valorCentavos)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {textoDeCentavos(item.saldoCentavos)}
                      </TableCell>
                      <TableCell>
                        {naLixeira ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              {formatarMomento(item.excluidoEm)}
                            </span>
                            <Button
                              disabled={restaurar.isPending}
                              onClick={() =>
                                restaurar.mutate(item.id, {
                                  onSuccess: () => setAviso('Lançamento restaurado.'),
                                })
                              }
                              size="sm"
                              type="button"
                              variant="outline"
                            >
                              <RotateCcw aria-hidden="true" />
                              Restaurar
                            </Button>
                          </div>
                        ) : (
                          <Selos lancamento={item} />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="tabular-nums">
              {total.toLocaleString('pt-BR')} {total === 1 ? 'lançamento' : 'lançamentos'}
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

      {!naLixeira && (
        <LancamentoDialog
          natureza={aba}
          onOpenChange={setCriando}
          onSalvo={aposCriar}
          open={criando}
        />
      )}
      <LancamentoSheet lancamentoId={lancamentoId} onAbrir={abrirDetalhe} onClose={fecharDetalhe} />
    </>
  );
}
