/**
 * @file Lançamentos do financeiro (M7.1): abas A receber / A pagar / Lixeira (`?aba=`), filtros,
 * tabela paginada pelo vencimento e o detalhe num painel lateral (`?lancamento=:id`).
 */
import { useCallback, useState } from 'react';
import { Plus, SlidersHorizontal, Wallet } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { FieldError } from '@/components/field-error';
import { TableSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { cn } from '@/lib/utils';
import { getFieldError } from '@/services/api-error';

import { restaurarLancamento } from '../api/financeiro.api';
import { CampoDeData, CampoDeSelect } from '../components/campos';
import { LancamentoDialog } from '../components/lancamento-dialog';
import { LancamentoSheet } from '../components/lancamento-sheet';
import { ListaDeLancamentos } from '../components/lista-de-lancamentos';
import { useCategorias, useLancamentos, useMutacaoFinanceira } from '../hooks/use-financeiro';
import {
  FILTROS_STATUS,
  queryDosLancamentos,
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

function Filtros({ natureza, filtros, error, onChange }) {
  const erroDaBusca = error ? getFieldError(error, 'busca') : null;
  const [texto, setTexto] = useState(filtros.busca);
  const buscarComAtraso = useDebouncedCallback((busca) => onChange({ busca }), ESPERA_DA_BUSCA_MS);
  const categoriasQuery = useCategorias();
  const tipo = tipoDaCategoria(natureza);
  const categorias = (categoriasQuery.data ?? [])
    .filter((categoria) => categoria.tipo === tipo)
    .map((categoria) => ({ valor: categoria.id, rotulo: categoria.nome }));
  const algum = Object.values(filtros).some(Boolean);
  const [aberto, setAberto] = useState(false);
  const recolhiveis = Object.entries(filtros).filter(
    ([campo, valor]) => campo !== 'busca' && valor,
  ).length;

  return (
    <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <div className="grid gap-1.5 sm:col-span-2 lg:col-span-1">
        <Label htmlFor="lancamentos-busca">Buscar</Label>
        <div className="flex items-center gap-2">
          <Input
            aria-describedby={erroDaBusca ? 'lancamentos-busca-erro' : undefined}
            aria-invalid={erroDaBusca ? true : undefined}
            id="lancamentos-busca"
            onChange={(event) => {
              setTexto(event.target.value);
              buscarComAtraso(event.target.value);
            }}
            placeholder="Descrição ou contraparte"
            type="search"
            value={texto}
          />
          <Button
            aria-controls="lancamentos-filtros"
            aria-expanded={aberto}
            className="lg:hidden"
            onClick={() => setAberto((atual) => !atual)}
            type="button"
            variant="outline"
          >
            <SlidersHorizontal aria-hidden="true" />
            Filtros
            {recolhiveis > 0 && (
              <Badge variant="secondary">
                {recolhiveis}
                <span className="sr-only"> em uso</span>
              </Badge>
            )}
          </Button>
        </div>
        <FieldError id="lancamentos-busca-erro" message={erroDaBusca} />
      </div>
      {/* Abaixo de 1024 px (celular em pé, deitado e tablet) só a busca fica sempre à vista. */}
      <div className={cn('contents', !aberto && 'max-lg:hidden')} id="lancamentos-filtros">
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
      </div>
      {algum && (
        <div className="sm:col-span-2 lg:col-span-5">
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
          error={lista.error}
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
          <ListaDeLancamentos
            itens={itens}
            naLixeira={naLixeira}
            onAbrir={abrirDetalhe}
            onRestaurar={(id) =>
              restaurar.mutate(id, { onSuccess: () => setAviso('Lançamento restaurado.') })
            }
            restaurando={restaurar.isPending}
            rotulo={`Lançamentos: ${ABAS[aba]}`}
            rotuloDaContraparte={aba === 'pagar' ? 'Fornecedor' : 'Cliente'}
          />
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
