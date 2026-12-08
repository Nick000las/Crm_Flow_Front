/**
 * @file Seção "Campos coletados" das Configurações do Atendimento (CFG-05): o dono marca, entre os
 * campos liberados ao Assistente no CRM, o que o bot coleta, obrigatório ou opcional. Só DONO com
 * a flag `atendimento.ia`.
 */
import { useEffect, useId, useState } from 'react';
import { ListChecks } from 'lucide-react';
import { Link } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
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
import { cn } from '@/lib/utils';
import { ROTULOS_TIPO } from '@/modules/crm/constants';
import { isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT } from '../../constants';
import { useCamposDoBot, useSalvarCamposDoBot } from '../../hooks/use-campos';
import { aplicarAlteracoes, haAlteracoes, paraGravar } from '../../lib/campos';
import { TEXTOS_CAMPOS as T } from '../../lib/campos-textos';

const ROTA_PERMISSOES = '/crm/configuracoes/permissoes';
const ROTA_ASSISTENTE = '/crm/configuracoes/assistente';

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
    <li className="flex min-h-14 flex-wrap items-center justify-between gap-3 px-5 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <Checkbox
          checked={campo.coletar}
          disabled={disabled}
          id={id}
          onCheckedChange={(coletar) => onChange({ coletar, obrigatorio: campo.obrigatorio })}
        />
        <div className="grid min-w-0 gap-0.5">
          <Label className="truncate" htmlFor={id}>
            {campo.rotulo}
          </Label>
          <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {ROTULOS_TIPO[campo.tipo] ?? campo.tipo}
            {campo.sensivel && <Badge variant="warning">{T.sensivel}</Badge>}
          </p>
        </div>
      </div>

      {campo.coletar && (
        <NativeSelect
          aria-label={T.obrigatoriedade(campo.rotulo)}
          disabled={disabled}
          onChange={(evento) =>
            onChange({ coletar: true, obrigatorio: evento.target.value === 'obrigatorio' })
          }
          size="sm"
          value={campo.obrigatorio ? 'obrigatorio' : 'opcional'}
          wrapperClassName="w-36 flex-none"
        >
          <option value="opcional">{T.opcional}</option>
          <option value="obrigatorio">{T.obrigatorio}</option>
        </NativeSelect>
      )}
    </li>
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
function FormularioCampos({ dados, temCrm, onSujoChange }) {
  const idTitulo = useId();
  const [alteracoes, setAlteracoes] = useState({});
  const [aviso, setAviso] = useState('');
  const mutacao = useSalvarCamposDoBot();
  const rascunho = aplicarAlteracoes(dados.campos, alteracoes);
  const sujo = haAlteracoes(dados.campos, rascunho);
  const marcados = paraGravar(rascunho);
  const obrigatorios = marcados.filter((campo) => campo.obrigatorio).length;
  const estourou = marcados.length > dados.limite;

  useEffect(() => {
    onSujoChange?.(sujo);
  }, [sujo, onSujoChange]);

  useEffect(() => () => onSujoChange?.(false), [onSujoChange]);

  useEffect(() => {
    if (!sujo) {
      return undefined;
    }

    function aoSairDaPagina(event) {
      event.preventDefault();
      event.returnValue = '';
    }

    window.addEventListener('beforeunload', aoSairDaPagina);

    return () => window.removeEventListener('beforeunload', aoSairDaPagina);
  }, [sujo]);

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

  function handleSubmit(event) {
    event.preventDefault();

    mutacao.mutate(marcados, {
      onSuccess: () => {
        setAlteracoes({});
        setAviso(T.salvo);
      },
    });
  }

  return (
    <>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      <Card as="section" aria-labelledby={idTitulo} className="overflow-hidden p-0" layout="plain">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="grid min-w-0 gap-0.5">
            <h3 className="text-sm font-semibold tracking-tight" id={idTitulo}>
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

        {dados.campos.length === 0 ? (
          <SemCampos motivo={dados.motivo} temCrm={temCrm} />
        ) : (
          <Form className="grid" noValidate onSubmit={handleSubmit}>
            {(!dados.podeGravar || mutacao.error) && (
              <div className="grid gap-3 border-b border-border px-5 py-4">
                {!dados.podeGravar && (
                  <Alert variant="warning">
                    <p>{T.semAcaoDeEditar}</p>
                    {temCrm && (
                      <Link
                        className="font-medium underline underline-offset-4"
                        to={ROTA_ASSISTENTE}
                      >
                        {T.liberarAcao}
                      </Link>
                    )}
                  </Alert>
                )}

                {mutacao.error && <ApiErrorAlert error={mutacao.error} />}
              </div>
            )}

            <ul className="divide-y divide-border">
              {rascunho.map((campo) => (
                <LinhaDoCampo
                  campo={campo}
                  disabled={mutacao.isPending}
                  key={campo.chave}
                  onChange={(valor) => alterar(campo.chave, valor)}
                />
              ))}
            </ul>

            <div
              className={cn(
                'flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 transition-colors',
                sujo ? 'border-warning/40 bg-warning/5' : 'border-border bg-surface/60',
              )}
            >
              <p
                className="flex items-center gap-2 text-xs font-medium text-muted-foreground"
                role="status"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-2 rounded-full',
                    sujo ? 'bg-warning' : 'bg-muted-foreground/40',
                  )}
                />
                {sujo ? T.alteracoesNaoSalvas : T.semAlteracoes}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  disabled={!sujo || mutacao.isPending}
                  onClick={descartar}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  {T.descartar}
                </Button>
                <Button
                  aria-busy={mutacao.isPending}
                  disabled={!sujo || mutacao.isPending || estourou}
                  loading={mutacao.isPending}
                  loadingText={T.salvando}
                  size="sm"
                  type="submit"
                >
                  {T.salvar}
                </Button>
              </div>
            </div>
          </Form>
        )}
      </Card>
    </>
  );
}

/**
 * @param {{ onSujoChange?: (sujo: boolean) => void }} props  avisa a página quando há algo não salvo.
 */
export function SecaoCampos({ onSujoChange }) {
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
      <FormularioCampos
        dados={data}
        onSujoChange={onSujoChange}
        temCrm={Boolean(user?.modulosAtivos?.includes('crm'))}
      />
    );
  }

  return (
    <AsyncContent loading={isPending && !error} skeleton={<CamposSkeleton />}>
      {conteudo}
    </AsyncContent>
  );
}
