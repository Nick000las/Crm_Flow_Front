/**
 * @file Seção "Campos coletados" das Configurações do Atendimento (CFG-05): o dono marca o que o
 * bot coleta, obrigatório ou opcional. Campo do CRM ainda não liberado ao bot aparece logo abaixo:
 * marcar libera no CRM (permissão por campo) sem sair da tela. Só DONO com a flag `atendimento.ia`.
 */
import { useId, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ListChecks } from 'lucide-react';
import { Link } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { ItemPresente, Presenca, PresencaDeItens } from '@/components/motion/presenca';
import { ItemRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { StatusToast } from '@/components/status-toast';
import { TextoCortado } from '@/components/texto-cortado';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { ROLES } from '@/lib/roles';
import { cn } from '@/lib/utils';
import { ROTULOS_TIPO } from '@/modules/crm/constants';
import { useSalvarAcoesDoAssistente } from '@/modules/crm/hooks/use-assistente';
import { usePermissoes, useSalvarPermissoes } from '@/modules/crm/hooks/use-permissoes';
import { isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT } from '../../constants';
import { useCamposDoBot, useSalvarCamposDoBot } from '../../hooks/use-campos';
import { useRascunhoDaSecao } from '../../hooks/use-rascunho-da-secao';
import {
  aplicarAlteracoes,
  camposParaLiberar,
  haAlteracoes,
  liberacaoDoCampo,
  paraGravar,
} from '../../lib/campos';
import { TEXTOS_CAMPOS as T } from '../../lib/campos-textos';
import { atendimentoKeys } from '../../query-keys';

const ROTA_PERMISSOES = '/crm/configuracoes/permissoes';
const ACAO_DE_EDITAR_PESSOAS = 'pessoa.editar';

/** Campos do CRM que o bot ainda não pode gravar: marcar libera e passa a perguntar. */
function CamposParaLiberar({ campos, liberando, erro, onLiberar }) {
  const prefixo = useId();

  return (
    <div className="grid gap-2 border-t border-border px-5 py-4">
      <div className="grid gap-0.5">
        <h4 className="text-sm font-semibold">{T.outrosTitulo}</h4>
        <p className="text-xs text-muted-foreground">{T.outrosAjuda}</p>
      </div>
      {erro && <ApiErrorAlert error={erro} />}
      <ul className="relative grid gap-x-4 sm:grid-cols-2">
        <PresencaDeItens>
          {campos.map((campo) => (
            <ItemPresente
              as="li"
              className="flex min-h-11 min-w-0 items-center gap-3"
              deslocar={false}
              key={campo.chave}
            >
              <Checkbox
                checked={liberando === campo.chave}
                disabled={Boolean(liberando)}
                id={`${prefixo}-${campo.chave}`}
                onCheckedChange={() => onLiberar(campo)}
              />
              <Label className="min-w-0 wrap-anywhere" htmlFor={`${prefixo}-${campo.chave}`}>
                {campo.label}
              </Label>
              {campo.sensivel && <Badge variant="warning">{T.sensivel}</Badge>}
            </ItemPresente>
          ))}
        </PresencaDeItens>
      </ul>
    </div>
  );
}

function CamposSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-3" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-14 w-full rounded-xl" />
      <Skeleton className="h-14 w-full rounded-xl" />
      <Skeleton className="h-14 w-full rounded-xl" />
    </div>
  );
}

function LinhaDoCampo({ campo, disabled, onChange }) {
  const id = useId();

  return (
    <ItemRecolhivel as="li" data-item-animado={campo.chave}>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 px-5 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Checkbox
            checked={campo.coletar}
            disabled={disabled}
            id={id}
            onCheckedChange={(coletar) => onChange({ coletar, obrigatorio: campo.obrigatorio })}
          />
          <div className="grid min-w-0 gap-0.5">
            <TextoCortado as={Label} className="truncate" htmlFor={id}>
              {campo.rotulo}
            </TextoCortado>
            <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {ROTULOS_TIPO[campo.tipo] ?? campo.tipo}
              {campo.sensivel && <Badge variant="warning">{T.sensivel}</Badge>}
            </p>
          </div>
        </div>

        <Presenca className="w-36 flex-none" deslocar={false} visivel={campo.coletar}>
          <NativeSelect
            aria-label={T.obrigatoriedade(campo.rotulo)}
            disabled={disabled}
            onChange={(evento) =>
              onChange({ coletar: true, obrigatorio: evento.target.value === 'obrigatorio' })
            }
            size="sm"
            value={campo.obrigatorio ? 'obrigatorio' : 'opcional'}
          >
            <option value="opcional">{T.opcional}</option>
            <option value="obrigatorio">{T.obrigatorio}</option>
          </NativeSelect>
        </Presenca>
      </div>
    </ItemRecolhivel>
  );
}

/** Sem o que listar: diz por quê e, quando o dono resolve sozinho, para onde ir. */
function SemCampos({ motivo, temCrm }) {
  const texto = T.vazios[motivo ?? 'nenhum_liberado'] ?? T.vazios.crm_indisponivel;

  return (
    <EmptyState
      action={
        !motivo && temCrm ? (
          <Link className={buttonVariants({ size: 'sm', variant: 'outline' })} to={ROTA_PERMISSOES}>
            {T.liberarCampos}
          </Link>
        ) : null
      }
      className="rounded-none border-0 bg-transparent px-5 py-10"
      description={texto.descricao}
      icon={ListChecks}
      title={texto.titulo}
    />
  );
}

/**
 * `alteracoes` guarda só o que o dono mexeu: a lista em si é sempre a que o back devolveu, então
 * campo revogado no CRM some sozinho.
 */
function FormularioCampos({ dados, temCrm }) {
  const idTitulo = useId();
  const [alteracoes, setAlteracoes] = useState({});
  const [aviso, setAviso] = useState('');
  const mutacao = useSalvarCamposDoBot();
  const permissoes = usePermissoes();
  const salvarPermissoes = useSalvarPermissoes();
  const liberarAcao = useSalvarAcoesDoAssistente();
  const queryClient = useQueryClient();
  const [liberando, setLiberando] = useState(null);
  const paraLiberar = dados.motivo ? [] : camposParaLiberar(permissoes.data, dados.campos);
  const rascunho = aplicarAlteracoes(dados.campos, alteracoes);
  const sujo = haAlteracoes(dados.campos, rascunho);
  const marcados = paraGravar(rascunho);
  const obrigatorios = marcados.filter((campo) => campo.obrigatorio).length;
  const estourou = marcados.length > dados.limite;

  function alterar(chave, valor) {
    setAlteracoes((atuais) => ({ ...atuais, [chave]: valor }));
    setAviso('');

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  function descartar() {
    setAlteracoes({});
    setAviso('');
    mutacao.reset();
  }

  function salvar() {
    mutacao.mutate(marcados, {
      onSuccess: () => {
        setAlteracoes({});
        setAviso(T.salvo);
      },
    });
  }

  /** Libera o campo para o bot no CRM e já o deixa marcado; o "Salvar" passa a perguntá-lo. */
  function liberar(campo) {
    setLiberando(campo.chave);
    setAviso('');

    salvarPermissoes.mutate(
      { [ROLES.BOT]: liberacaoDoCampo(permissoes.data, campo.id) },
      {
        onSuccess: async () => {
          alterar(campo.chave, { coletar: true, obrigatorio: false });
          await queryClient.invalidateQueries({ queryKey: atendimentoKeys.campos() });
          setLiberando(null);
          setAviso(T.liberado(campo.label));
        },
        onError: () => setLiberando(null),
      },
    );
  }

  function liberarEdicao() {
    liberarAcao.mutate(
      { [ACAO_DE_EDITAR_PESSOAS]: true },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: atendimentoKeys.campos() }) },
    );
  }

  useRascunhoDaSecao({
    sujo,
    salvando: mutacao.isPending,
    podeSalvar: !estourou,
    salvar,
    descartar,
  });

  function handleSubmit(event) {
    event.preventDefault();
    salvar();
  }

  return (
    <>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      <Card as="section" aria-labelledby={idTitulo} className="overflow-hidden p-0" layout="plain">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="grid min-w-0 gap-0.5">
            <h3 className="text-sm font-semibold" id={idTitulo}>
              {T.titulo}
            </h3>
            <p className="text-xs text-muted-foreground">{T.descricao}</p>
          </div>
          {dados.campos.length > 0 && (
            <p
              className={cn(
                'text-xs tabular-nums',
                estourou ? 'font-medium text-destructive' : 'text-muted-foreground',
              )}
              role={estourou ? 'alert' : undefined}
            >
              {estourou ? T.acimaDoLimite(dados.limite) : T.resumo(marcados.length, obrigatorios)}
            </p>
          )}
        </div>

        <VazioOuLista
          vazio={dados.campos.length === 0 && paraLiberar.length === 0}
          aviso={<SemCampos motivo={dados.motivo} temCrm={temCrm} />}
        >
          <Form noValidate onSubmit={handleSubmit}>
            <Recolhivel aberto={!dados.podeGravar || Boolean(mutacao.error)}>
              <div className="grid gap-3 border-b border-border px-5 py-4">
                {!dados.podeGravar && (
                  <Alert variant="warning">
                    <p>{T.semAcaoDeEditar}</p>
                    {temCrm && (
                      <Button
                        className="mt-2 w-fit"
                        loading={liberarAcao.isPending}
                        loadingText={T.liberando}
                        onClick={liberarEdicao}
                        size="xs"
                        type="button"
                        variant="outline"
                      >
                        {T.liberarAcao}
                      </Button>
                    )}
                    {liberarAcao.error && <ApiErrorAlert error={liberarAcao.error} />}
                  </Alert>
                )}

                {mutacao.error && <ApiErrorAlert error={mutacao.error} />}
              </div>
            </Recolhivel>

            <ListaQueAbre
              className="divide-y divide-border"
              ordem={rascunho.map((campo) => campo.chave)}
            >
              {rascunho.map((campo) => (
                <LinhaDoCampo
                  campo={campo}
                  disabled={mutacao.isPending}
                  key={campo.chave}
                  onChange={(valor) => alterar(campo.chave, valor)}
                />
              ))}
            </ListaQueAbre>
          </Form>
        </VazioOuLista>
        <Recolhivel aberto={paraLiberar.length > 0}>
          <CamposParaLiberar
            campos={paraLiberar}
            erro={salvarPermissoes.error}
            liberando={liberando}
            onLiberar={liberar}
          />
        </Recolhivel>
      </Card>
    </>
  );
}

export function SecaoCampos() {
  const { user } = useAuth();
  const { data, isPending, error } = useCamposDoBot();

  if (!PAPEIS_GESTAO_BOT.includes(user?.role)) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
      </p>
    );
  }

  let conteudo = null;

  if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} />
    );
  } else if (data) {
    conteudo = (
      <FormularioCampos dados={data} temCrm={Boolean(user?.modulosAtivos?.includes('crm'))} />
    );
  }

  return (
    <AsyncContent loading={isPending && !error} skeleton={<CamposSkeleton />}>
      {conteudo}
    </AsyncContent>
  );
}
