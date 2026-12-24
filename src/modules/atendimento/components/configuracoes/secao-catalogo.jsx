/**
 * @file Seção "Catálogo" das Configurações do Atendimento (S2-AJ02): produtos e serviços com
 * preço, composição e prazo que o bot cita. Lista com busca e filtros, criar e editar, arquivar,
 * importar e exportar CSV. O catálogo é do CRM (flag `crm.catalogo`); DONO e MASTER escrevem e o
 * OPERADOR só consulta (o back confere).
 */
import { useState } from 'react';
import { Download, PackageSearch, Plus, Search, Upload } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent, LinhasSkeleton } from '@/components/loading-skeletons';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { SectionIntro } from '@/components/section-intro';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { salvarBlob } from '@/lib/download';
import { isAccessError } from '@/services/api-error';

import {
  useArquivarItemDoCatalogo,
  useExportarCatalogo,
  useItensDoCatalogo,
  usePodeEditarCatalogo,
} from '../../hooks/use-catalogo';
import {
  catalogoCheio,
  contadorDeItens,
  ESTADOS,
  filtrarItens,
  FILTROS_PADRAO,
  limitesEfetivos,
  temFiltroAplicado,
} from '../../lib/catalogo';
import { TEXTOS_CATALOGO as T } from '../../lib/catalogo-textos';
import { CatalogoDialogImportar } from './catalogo/catalogo-dialog-importar';
import { CatalogoDialogItem } from './catalogo/catalogo-dialog-item';
import { CatalogoLinhaDoItem } from './catalogo/catalogo-linha-do-item';

/** Busca e filtros (tipo, categoria, situação). */
function FiltrosDoCatalogo({ filtros, categorias, onChange }) {
  return (
    <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
      <div className="grid min-w-0 gap-1.5 col-span-2 lg:col-span-1">
        <Label htmlFor="catalogo-busca">{T.buscaRotulo}</Label>
        <Input
          autoComplete="off"
          id="catalogo-busca"
          onChange={(e) => onChange({ busca: e.target.value })}
          placeholder={T.buscaPlaceholder}
          startIcon={Search}
          type="search"
          value={filtros.busca}
        />
      </div>
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor="catalogo-tipo">{T.filtroTipo}</Label>
        <NativeSelect
          id="catalogo-tipo"
          onChange={(e) => onChange({ tipo: e.target.value })}
          value={filtros.tipo}
        >
          <option value="">{T.todosOsTipos}</option>
          <option value="produto">{T.tipos.produto}</option>
          <option value="servico">{T.tipos.servico}</option>
        </NativeSelect>
      </div>
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor="catalogo-categoria">{T.filtroCategoria}</Label>
        <NativeSelect
          id="catalogo-categoria"
          onChange={(e) => onChange({ categoria: e.target.value })}
          value={filtros.categoria}
        >
          <option value="">{T.todasAsCategorias}</option>
          {categorias.map((categoria) => (
            <option key={categoria} value={categoria}>
              {categoria}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="grid min-w-0 gap-1.5 max-sm:col-span-2">
        <Label htmlFor="catalogo-estado">{T.filtroEstado}</Label>
        <NativeSelect
          id="catalogo-estado"
          onChange={(e) => onChange({ estado: e.target.value })}
          value={filtros.estado}
        >
          {ESTADOS.map((estado) => (
            <option key={estado} value={estado}>
              {T.estados[estado]}
            </option>
          ))}
        </NativeSelect>
      </div>
    </div>
  );
}

export function SecaoCatalogo() {
  const lista = useItensDoCatalogo();
  const podeEditar = usePodeEditarCatalogo();
  const arquivar = useArquivarItemDoCatalogo();
  const exportar = useExportarCatalogo();
  const [aviso, setAviso] = useState('');
  const [filtros, setFiltros] = useState(FILTROS_PADRAO);
  const [dialog, setDialog] = useState({ aberto: false, item: null, abertura: 0 });
  const [importando, setImportando] = useState(false);
  const [arquivando, setArquivando] = useState(null);

  const dados = lista.data;
  const itens = dados?.itens ?? [];
  const limites = limitesEfetivos(dados?.limites);
  const total = dados?.total ?? itens.length;
  const visiveis = filtrarItens(itens, filtros);
  const cheio = catalogoCheio(total, limites);
  const filtrado = temFiltroAplicado(filtros);

  function abrirItem(item) {
    setAviso('');
    setDialog((atual) => ({ aberto: true, item, abertura: atual.abertura + 1 }));
  }

  /** O back devolveu a versão atual depois de um 409: o formulário recomeça nela. */
  function recarregado(item) {
    setDialog((atual) => ({ aberto: true, item, abertura: atual.abertura + 1 }));
  }

  async function confirmarArquivar() {
    await arquivar.mutateAsync({ id: arquivando.id, arquivar: true });
    setAviso(T.avisoArquivado(arquivando.nome));
  }

  function desarquivar(item) {
    arquivar.mutate(
      { id: item.id, arquivar: false },
      { onSuccess: () => setAviso(T.desarquivado(item.nome)) },
    );
  }

  function baixar() {
    setAviso('');

    exportar.mutate(undefined, {
      onSuccess: ({ nomeDoArquivo, conteudo }) => {
        salvarBlob(new Blob([conteudo], { type: 'text/csv;charset=utf-8' }), nomeDoArquivo);
        setAviso(T.exportado(nomeDoArquivo));
      },
    });
  }

  let conteudo = null;

  if (lista.error) {
    conteudo = isAccessError(lista.error) ? (
      <AcessoIndisponivel error={lista.error} />
    ) : (
      <ApiErrorAlert error={lista.error} title={T.erroCarregarTitulo} />
    );
  } else if (dados) {
    conteudo = (
      <Card as="section" aria-label={T.titulo} className="grid gap-4 p-5" layout="plain">
        <div className="grid gap-3">
          <SectionIntro description={T.descricao} icon={PackageSearch} title={T.titulo} />
          <div className="flex flex-wrap items-center gap-2 max-sm:[&>button]:flex-1 max-sm:[&>button]:px-2">
            <span
              aria-live="polite"
              className={`mr-auto text-xs max-sm:basis-full tabular-nums ${cheio ? 'font-medium text-destructive' : 'text-muted-foreground'}`}
              data-contador-do-catalogo
            >
              {contadorDeItens(total, limites)}
            </span>
            <Button
              loading={exportar.isPending}
              loadingText={T.exportando}
              onClick={baixar}
              size="sm"
              type="button"
              variant="outline"
            >
              <Download aria-hidden="true" />
              {T.exportar}
            </Button>
            {podeEditar && (
              <>
                <Button
                  onClick={() => setImportando(true)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  <Upload aria-hidden="true" />
                  {T.importar}
                </Button>
                {/* Sem itens, o botão é o do estado vazio. */}
                {itens.length > 0 && (
                  <Button disabled={cheio} onClick={() => abrirItem(null)} size="sm" type="button">
                    <Plus aria-hidden="true" />
                    {T.novoItem}
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        {!podeEditar && (
          <p className="text-xs text-muted-foreground" role="note">
            {T.somenteLeitura}
          </p>
        )}
        {cheio && <Alert variant="warning">{T.contadorCheio(limites.itensPorEmpresa)}</Alert>}
        {dados.truncado && <Alert variant="info">{T.truncado}</Alert>}
        {exportar.error && <ApiErrorAlert error={exportar.error} title={T.exportarErro} />}
        {arquivar.error && !arquivando && <ApiErrorAlert error={arquivar.error} />}

        <VazioOuLista
          vazio={itens.length === 0}
          aviso={
            <EmptyState
              className="px-5 py-10"
              description={podeEditar ? T.vazioDescricao : T.vazioSomenteLeitura}
              icon={PackageSearch}
              title={T.vazioTitulo}
            >
              {podeEditar && (
                <Button onClick={() => abrirItem(null)} type="button">
                  <Plus aria-hidden="true" />
                  {T.novoItem}
                </Button>
              )}
            </EmptyState>
          }
        >
          <div className="grid min-w-0 gap-4">
            <FiltrosDoCatalogo
              categorias={dados.categorias ?? []}
              filtros={filtros}
              onChange={(parte) => setFiltros((atual) => ({ ...atual, ...parte }))}
            />
            <VazioOuLista
              vazio={visiveis.length === 0}
              aviso={
                <EmptyState
                  className="px-5 py-8"
                  description={T.semResultadoDescricao}
                  title={T.semResultadoTitulo}
                >
                  {filtrado && (
                    <Button
                      onClick={() => setFiltros(FILTROS_PADRAO)}
                      type="button"
                      variant="outline"
                    >
                      {T.limparFiltros}
                    </Button>
                  )}
                </EmptyState>
              }
            >
              <ListaQueAbre
                aria-label={T.listaRotulo}
                className="-mb-2.5 min-w-0"
                ordem={visiveis.map((item) => item.id)}
              >
                {visiveis.map((item) => (
                  <CatalogoLinhaDoItem
                    item={item}
                    key={item.id}
                    onArquivar={setArquivando}
                    onDesarquivar={desarquivar}
                    onEditar={abrirItem}
                    podeEditar={podeEditar}
                  />
                ))}
              </ListaQueAbre>
            </VazioOuLista>
          </div>
        </VazioOuLista>
      </Card>
    );
  }

  return (
    <>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
      <AsyncContent
        loading={lista.isPending && !lista.error}
        skeleton={
          <LinhasSkeleton
            controles={['h-8 w-24']}
            label={T.carregando}
            linha="px-5 py-4"
            separadas
          />
        }
      >
        {conteudo}
      </AsyncContent>

      {podeEditar && (
        <>
          <CatalogoDialogItem
            abertura={dialog.abertura}
            item={dialog.item}
            limites={limites}
            onOpenChange={(aberto) => setDialog((atual) => ({ ...atual, aberto }))}
            onRecarregar={recarregado}
            onSalvo={setAviso}
            open={dialog.aberto}
          />
          <CatalogoDialogImportar
            onConcluido={({ criados, atualizados }) =>
              setAviso(T.importacao.concluido({ criados, atualizados }))
            }
            onOpenChange={setImportando}
            open={importando}
          />
          <ModalPresence>
            {arquivando && (
              <ConfirmationDialog
                cancelLabel={T.cancelar}
                confirmLabel={T.arquivarConfirmar}
                description={T.arquivarDescricao(arquivando.nome)}
                onClose={() => setArquivando(null)}
                onConfirm={confirmarArquivar}
                pendingLabel={T.arquivando}
                title={T.arquivarTitulo}
              />
            )}
          </ModalPresence>
        </>
      )}
    </>
  );
}
