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
import { PresencaDeItens } from '@/components/motion/presenca';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api';

import { TIPOS_LISTA } from '../../constants';
import { useAtividades, useCriarAtividade, useEditarAtividade } from '../../hooks/use-atividades';
import { useListas } from '../../hooks/use-listas';
import {
  estaConcluida,
  opcoesDeTipo,
  semAsDaAgenda,
  separarAtividades,
} from '../../lib/atividades';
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

function Grupo({ titulo, entrar, children }) {
  return (
    <section className={cn('grid gap-2', entrar && 'flow-aparece')}>
      <h3 className="eyebrow px-0.5 text-muted-foreground">{titulo}</h3>
      <ul className="surface-subtle relative divide-y divide-border/60 px-3.5">
        <PresencaDeItens>{children}</PresencaDeItens>
      </ul>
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
  const estavaSemAbertas = useEsperou(Boolean(atividadesQuery.data?.every(estaConcluida)));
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
          setRapidaTitulo('');
          setRapidaConcluida(false);

          setAviso(
            rapidaConcluida ? 'Atividade registrada como concluída.' : 'Atividade registrada.',
          );
        },
      },
    );
  }

  return (
    <div className={cn('grid gap-4', esperou && 'flow-entra')}>
      {opcoesTipo.length > 0 ? (
        <Form noValidate onSubmit={enviarRapida} className="surface-subtle grid gap-2 p-3">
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
          <ApiErrorAlert
            error={criarRapida.error}
            id="atividade-rapida-erro"
            title="Não foi possível registrar"
          />
        </Form>
      ) : (
        <div>
          <Button onClick={() => abrir(() => setEmEdicao(null))} size="sm">
            <Plus aria-hidden="true" />
            Registrar atividade
          </Button>
        </div>
      )}

      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
      <ApiErrorAlert
        error={alternar.error}
        id="atividade-alternar-erro"
        title="Não foi possível mudar a atividade"
      />

      {abertas.length === 0 && concluidas.length === 0 ? (
        <EmptyState
          description="Registre ligações, reuniões e tarefas para acompanhar o que foi feito com este lead."
          icon={ListTodo}
          title="Nenhuma atividade ainda"
        />
      ) : (
        <>
          {abertas.length > 0 && (
            <Grupo entrar={estavaSemAbertas} titulo="Em aberto">
              {abertas.map(item)}
            </Grupo>
          )}
          {concluidas.length > 0 && (
            <section className="grid gap-2">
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
              {(verConcluidas || abertas.length === 0) && (
                <ul
                  className={cn(
                    'surface-subtle relative divide-y divide-border/60 px-3.5',
                    verConcluidas && 'flow-aparece',
                  )}
                >
                  <PresencaDeItens>{concluidas.map(item)}</PresencaDeItens>
                </ul>
              )}
            </section>
          )}
        </>
      )}

      <AtividadeDialog
        atividade={emEdicao}
        erroDosTipos={listasQuery.error}
        leadId={leadId}
        onOpenChange={(aberto) => !aberto && setEmEdicao(undefined)}
        onSalvo={(texto) => texto && setAviso(texto)}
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
