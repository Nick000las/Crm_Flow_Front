/**
 * @file Aba "Atividades" do drawer (`crm.atividades`): em aberto e concluídas, com registrar,
 * concluir/reabrir, editar e remover.
 */
import { useState } from 'react';
import { ChevronDown, ListTodo, Plus } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { LoadingState } from '@/components/loading-state';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api';

import { TIPOS_LISTA } from '../../constants';
import { useAtividades, useCriarAtividade, useEditarAtividade } from '../../hooks/use-atividades';
import { useListas } from '../../hooks/use-listas';
import { opcoesDeTipo, semAsDaAgenda, separarAtividades } from '../../lib/atividades';
import { AtividadeDialog } from './atividade-dialog';
import { ExcluirAtividadeDialog } from './excluir-atividade-dialog';
import { ItemAtividade } from './item-atividade';

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState somenteLeitor label="Carregando atividades…" />
      {Array.from({ length: 3 }, (_, indice) => (
        <Skeleton className="h-14" key={indice} />
      ))}
    </div>
  );
}

function Grupo({ titulo, ordem, children }) {
  return (
    <section className="grid gap-2">
      <h3 className="eyebrow px-0.5 text-muted-foreground">{titulo}</h3>
      <ListaQueAbre className="surface-subtle divide-y divide-border/60 px-3.5" ordem={ordem}>
        {children}
      </ListaQueAbre>
    </section>
  );
}

/**
 * Aba "Atividades" do drawer (`crm.atividades`): em aberto e concluídas,
 * com registrar, concluir/reabrir, editar e remover.
 *
 * Com `comAgenda`, o que veio da agenda (`origem`) fica só na seção Agendamentos.
 *
 * @param {{ leadId: string, comAgenda?: boolean }} props
 */
export function AbaAtividades({ leadId, comAgenda = false }) {
  const atividadesQuery = useAtividades(leadId);
  const listasQuery = useListas();
  // A aba já esmaece: só anima de novo o que chegou depois do esqueleto.
  const [esperou] = useState(atividadesQuery.isPending);
  const criarRapida = useCriarAtividade(leadId);
  const alternar = useEditarAtividade(leadId);
  // `undefined` = fechado; `null` = registrando; objeto = editando.
  const [emEdicao, setEmEdicao] = useState(undefined);
  const [aExcluir, setAExcluir] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [verConcluidas, setVerConcluidas] = useState(false);
  const [rapidaTitulo, setRapidaTitulo] = useState('');
  const [rapidaTipo, setRapidaTipo] = useState('');
  const [rapidaConcluida, setRapidaConcluida] = useState(false);

  const tipos = listasQuery.data?.[TIPOS_LISTA.TIPO_ATIVIDADE];
  const opcoesTipo = opcoesDeTipo(tipos);
  const tipoSelecionado = opcoesTipo.some((item) => item.valor === rapidaTipo)
    ? rapidaTipo
    : (opcoesTipo[0]?.valor ?? '');

  if (isAccessError(atividadesQuery.error)) {
    return <AcessoIndisponivel error={atividadesQuery.error} />;
  }

  if (atividadesQuery.error) {
    return <ApiErrorAlert error={atividadesQuery.error} id="atividades-erro" />;
  }

  if (atividadesQuery.isPending) {
    return <Carregando />;
  }

  const { abertas, concluidas } = separarAtividades(
    comAgenda ? semAsDaAgenda(atividadesQuery.data) : atividadesQuery.data,
  );

  function limparRapida() {
    setRapidaTitulo('');
    setRapidaConcluida(false);
  }

  function abrir(acao) {
    setAviso(null);
    alternar.reset();
    acao();
  }

  function alternarConclusao(atividade, concluida) {
    setAviso(null);

    alternar.mutate(
      { id: atividade.id, parcial: { concluida } },
      { onSuccess: () => setAviso(concluida ? 'Atividade concluída.' : 'Atividade reaberta.') },
    );
  }

  const item = (atividade) => (
    <ItemAtividade
      atividade={atividade}
      key={atividade.id}
      ocupado={alternar.isPending && alternar.variables?.id === atividade.id}
      onAlternar={(concluida) => alternarConclusao(atividade, concluida)}
      onEditar={() => abrir(() => setEmEdicao(atividade))}
      onExcluir={() => abrir(() => setAExcluir(atividade))}
      tipos={tipos}
    />
  );

  function enviarRapida(event) {
    event.preventDefault();

    const titulo = rapidaTitulo.trim();

    if (!titulo || !tipoSelecionado || criarRapida.isPending) {
      return;
    }

    setAviso(null);

    criarRapida.mutate(
      {
        tipo: tipoSelecionado,
        titulo,
        concluida: rapidaConcluida,
      },
      {
        onSuccess: () => {
          limparRapida();

          setAviso(
            rapidaConcluida ? 'Atividade registrada como concluída.' : 'Atividade registrada.',
          );
        },
      },
    );
  }

  return (
    <div className={cn('flex flex-col gap-4', esperou && 'flow-entra')}>
      <VazioOuLista
        vazio={opcoesTipo.length === 0}
        aviso={
          <div>
            <Button onClick={() => abrir(() => setEmEdicao(null))} size="sm">
              <Plus aria-hidden="true" />
              Registrar atividade
            </Button>
          </div>
        }
      >
        <Form noValidate onSubmit={enviarRapida} className="surface-subtle flex flex-col gap-2 p-3">
          <div className="flex flex-wrap gap-2">
            <NativeSelect
              aria-label="Tipo da atividade rápida"
              wrapperClassName="w-full flex-none sm:w-40"
              disabled={criarRapida.isPending}
              onChange={(event) => setRapidaTipo(event.target.value)}
              size="sm"
              value={tipoSelecionado}
            >
              {opcoesTipo.map((opcao) => (
                <option key={opcao.valor} value={opcao.valor}>
                  {opcao.rotulo}
                </option>
              ))}
            </NativeSelect>
            <Input
              aria-label="Título da atividade rápida"
              className="min-w-44 flex-1"
              disabled={criarRapida.isPending}
              maxLength={200}
              onChange={(event) => setRapidaTitulo(event.target.value)}
              placeholder="Anotar ligação, tarefa ou próximo passo…"
              size="sm"
              value={rapidaTitulo}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <Checkbox
                checked={rapidaConcluida}
                disabled={criarRapida.isPending}
                onCheckedChange={(marcado) => setRapidaConcluida(Boolean(marcado))}
              />
              Já aconteceu
            </label>
            <div className="flex items-center gap-1.5">
              <Button
                onClick={() => abrir(() => setEmEdicao(null))}
                size="xs"
                type="button"
                variant="ghost"
              >
                Com data / notas
              </Button>
              <Button
                disabled={criarRapida.isPending || !rapidaTitulo.trim()}
                loading={criarRapida.isPending}
                loadingText="Salvando…"
                size="xs"
                type="submit"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Registrar
              </Button>
            </div>
          </div>
          <Surge gap={2} visivel={Boolean(criarRapida.error)}>
            <ApiErrorAlert
              error={criarRapida.error}
              id="atividade-rapida-erro"
              title="Não foi possível registrar"
            />
          </Surge>
        </Form>
      </VazioOuLista>

      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
      <Surge visivel={Boolean(alternar.error)}>
        <ApiErrorAlert
          error={alternar.error}
          id="atividade-alternar-erro"
          title="Não foi possível mudar a atividade"
        />
      </Surge>

      <Surge visivel={abertas.length === 0 && concluidas.length === 0}>
        <EmptyState
          description="Registre ligações, reuniões e tarefas para acompanhar o que foi feito com este lead."
          icon={ListTodo}
          title="Nenhuma atividade ainda"
        />
      </Surge>
      <Surge visivel={abertas.length > 0}>
        <Grupo ordem={abertas.map((atividade) => atividade.id)} titulo="Em aberto">
          {abertas.map(item)}
        </Grupo>
      </Surge>
      <Surge visivel={concluidas.length > 0}>
        <section>
          <Button
            aria-expanded={verConcluidas || abertas.length === 0}
            className="eyebrow w-fit gap-1.5 px-1 text-muted-foreground"
            onClick={() => setVerConcluidas((atual) => !atual)}
            size="xs"
            type="button"
            variant="ghost"
          >
            <ChevronDown
              aria-hidden="true"
              className={`size-3.5 transition-transform ${verConcluidas || abertas.length === 0 ? 'rotate-180' : ''}`}
            />
            Concluídas ({concluidas.length})
          </Button>
          <Recolhivel aberto={verConcluidas || abertas.length === 0}>
            <div className="pt-2">
              <ListaQueAbre
                className="surface-subtle divide-y divide-border/60 px-3.5"
                ordem={concluidas.map((atividade) => atividade.id)}
              >
                {concluidas.map(item)}
              </ListaQueAbre>
            </div>
          </Recolhivel>
        </section>
      </Surge>

      <AtividadeDialog
        atividade={emEdicao}
        erroDosTipos={listasQuery.error}
        iniciais={{ tipo: tipoSelecionado, titulo: rapidaTitulo, jaAconteceu: rapidaConcluida }}
        leadId={leadId}
        onOpenChange={(aberto) => !aberto && setEmEdicao(undefined)}
        onSalvo={(texto) => {
          if (texto) {
            setAviso(texto);
          }

          // O que estava na linha rápida virou a atividade registrada.
          if (emEdicao === null) {
            limparRapida();
          }
        }}
        open={emEdicao !== undefined}
        tipos={tipos}
      />
      <ExcluirAtividadeDialog
        atividade={aExcluir}
        leadId={leadId}
        onExcluida={() => setAviso('Atividade removida.')}
        onOpenChange={(aberto) => !aberto && setAExcluir(null)}
      />
    </div>
  );
}
