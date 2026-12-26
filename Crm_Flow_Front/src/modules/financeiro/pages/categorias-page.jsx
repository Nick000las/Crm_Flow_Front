/**
 * @file Categorias do financeiro (M7.1): receitas e despesas, com as 12 padrão. Criar, renomear,
 * arquivar e desarquivar; arquivar tira das listas de escolha, mas os lançamentos antigos
 * continuam com ela. Nome repetido no mesmo tipo dá 409.
 */
import { useState } from 'react';
import { Pencil, Plus, Tags } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { toApiError } from '@/services/api-error';

import { atualizarCategoria, criarCategoria } from '../api/financeiro.api';
import { CampoDeSelect, CampoDeTexto } from '../components/campos';
import { useCategorias, useMutacaoFinanceira } from '../hooks/use-financeiro';
import { TIPOS_CATEGORIA } from '../lib/financeiro';
import { erroDoCampo, opcoesDe } from '../lib/formulario';

const TIPO_NO_SINGULAR = Object.freeze({ receita: 'Receita', despesa: 'Despesa' });

function FormDaCategoria({ categoria, tipoInicial, onSalva }) {
  const [nome, setNome] = useState(categoria?.nome ?? '');
  const [tipo, setTipo] = useState(categoria?.tipo ?? tipoInicial);
  const [erroLocal, setErroLocal] = useState(null);
  const salvar = useMutacaoFinanceira((api, corpo) =>
    categoria ? atualizarCategoria(api, categoria.id, corpo) : criarCategoria(api, corpo),
  );
  const erroDaApi = salvar.error ? toApiError(salvar.error) : null;
  const conflito = erroDaApi?.code === 'RESOURCE_CONFLICT' ? erroDaApi.message : null;
  const erro = erroDoCampo(
    { ...(erroLocal && { nome: erroLocal }), ...(conflito && { nome: conflito }) },
    erroDaApi,
  );

  function enviar(event) {
    event.preventDefault();

    const limpo = nome.trim();

    if (!limpo) {
      setErroLocal('Informe o nome.');

      return;
    }

    setErroLocal(null);
    salvar.mutate(categoria ? { nome: limpo } : { tipo, nome: limpo }, { onSuccess: onSalva });
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      {!categoria && (
        <CampoDeSelect
          id="categoria-tipo"
          onChange={(valor) => valor && setTipo(valor)}
          opcoes={opcoesDe(TIPO_NO_SINGULAR)}
          rotulo="Tipo"
          value={tipo}
        />
      )}
      <CampoDeTexto
        erro={erro('nome')}
        id="categoria-nome"
        onChange={setNome}
        rotulo="Nome"
        value={nome}
      />
      {erroDaApi && !conflito && (
        <ApiErrorAlert error={erroDaApi} title="Não foi possível salvar a categoria" />
      )}
      <DialogFooter>
        <DialogClose
          render={<Button disabled={salvar.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button loading={salvar.isPending} loadingText="Salvando…" type="submit">
          {categoria ? 'Salvar' : 'Criar categoria'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

function ListaDoTipo({ tipo, categorias, onEditar, onArquivar, ocupado }) {
  return (
    <section aria-labelledby={`categorias-${tipo}`} className="grid content-start gap-2">
      <h2 className="text-base font-semibold" id={`categorias-${tipo}`}>
        {TIPOS_CATEGORIA[tipo]}
      </h2>
      {categorias.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma categoria.</p>
      ) : (
        <ul className="@container divide-y divide-border rounded-xl border border-border">
          {categorias.map((categoria) => (
            // Pela largura da lista, não da tela: em 1024 px as duas colunas também são estreitas.
            <li
              className="flex flex-col gap-1 px-3 py-2 @md:flex-row @md:items-center @md:justify-between @md:gap-3"
              key={categoria.id}
            >
              <span className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
                <span className="min-w-0 wrap-anywhere">{categoria.nome}</span>
                {categoria.padrao && <Badge variant="outline">Padrão</Badge>}
                {categoria.arquivada && <Badge variant="outline">Arquivada</Badge>}
              </span>
              <span className="-mx-2 flex shrink-0 gap-1 @md:mx-0">
                <Button onClick={() => onEditar(categoria)} size="sm" type="button" variant="ghost">
                  <Pencil aria-hidden="true" />
                  Renomear
                </Button>
                {!categoria.exigeDetalhe && (
                  <Button
                    disabled={ocupado}
                    onClick={() => onArquivar(categoria)}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    {categoria.arquivada ? 'Desarquivar' : 'Arquivar'}
                  </Button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function CategoriasPage() {
  const [mostrarArquivadas, setMostrarArquivadas] = useState(false);
  const categoriasQuery = useCategorias({ incluirArquivadas: mostrarArquivadas });
  const [dialogo, setDialogo] = useState(null);
  const arquivar = useMutacaoFinanceira((api, categoria) =>
    atualizarCategoria(api, categoria.id, { arquivada: !categoria.arquivada }),
  );
  const categorias = categoriasQuery.data ?? [];

  return (
    <>
      <PageHeader
        actions={
          <Button onClick={() => setDialogo({ tipoInicial: 'receita' })} type="button">
            <Plus aria-hidden="true" />
            Nova categoria
          </Button>
        }
        description="Agrupam os lançamentos: receitas no a receber, despesas no a pagar."
        eyebrow="Financeiro"
        title="Categorias"
      />

      <div className="mb-3 flex items-center justify-end">
        <label className="flex items-center gap-2 text-sm" htmlFor="categorias-arquivadas">
          <Switch
            checked={mostrarArquivadas}
            id="categorias-arquivadas"
            onCheckedChange={setMostrarArquivadas}
          />
          Mostrar arquivadas
        </label>
      </div>

      <ApiErrorAlert className="mb-3" error={arquivar.error} title="Não foi possível arquivar" />

      {categoriasQuery.isPending ? (
        <TableSkeleton columns={2} label="Carregando categorias…" rows={6} />
      ) : categoriasQuery.error ? (
        <ApiErrorAlert
          error={categoriasQuery.error}
          title="Não foi possível carregar as categorias"
        />
      ) : categorias.length === 0 ? (
        <EmptyState icon={Tags} title="Nenhuma categoria" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {Object.keys(TIPOS_CATEGORIA).map((tipo) => (
            <ListaDoTipo
              categorias={categorias.filter((categoria) => categoria.tipo === tipo)}
              key={tipo}
              ocupado={arquivar.isPending}
              onArquivar={(categoria) => arquivar.mutate(categoria)}
              onEditar={(categoria) => setDialogo({ categoria })}
              tipo={tipo}
            />
          ))}
        </div>
      )}

      <Dialog onOpenChange={(aberto) => !aberto && setDialogo(null)} open={Boolean(dialogo)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {dialogo?.categoria ? 'Renomear categoria' : 'Nova categoria'}
            </DialogTitle>
            <DialogDescription>
              {dialogo?.categoria
                ? 'Os lançamentos que já usam a categoria passam a mostrar o nome novo.'
                : 'Escolha se é receita ou despesa.'}
            </DialogDescription>
          </DialogHeader>
          {dialogo && (
            <FormDaCategoria
              categoria={dialogo.categoria}
              key={dialogo.categoria?.id ?? 'nova'}
              onSalva={() => setDialogo(null)}
              tipoInicial={dialogo.tipoInicial ?? 'receita'}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
