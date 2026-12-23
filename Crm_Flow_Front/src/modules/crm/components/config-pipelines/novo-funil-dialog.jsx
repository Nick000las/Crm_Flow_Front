/**
 * @file Diálogo "Novo funil": a pessoa escolhe um modelo (nome, frase de efeito e etapas), confirma o
 * nome, que já vem do modelo, e cria. O limite do plano e o uso vêm da API.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { LoadingState } from '@/components/loading-state';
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
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { focusFirstInvalidField } from '@/lib/form-validation';
import { cn } from '@/lib/utils';
import { getFieldError } from '@/services/api';

import { useCriarPipeline, useModelosDeFunil } from '../../hooks/use-pipelines';
import {
  corpoDoNovoFunil,
  escolherModelo,
  estadoDoLimite,
  ORIENTACAO_NOVO_FUNIL,
  resumoDasEtapas,
  rotuloDoTipoDoModelo,
  validarNovoFunil,
} from '../../lib/modelos-de-funil';
import { CampoForm } from '../campo-form';

const CAMPOS_DO_SERVIDOR = ['nome', 'modeloId', 'pipeline'];

function ResumoDasEtapas({ modelo }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      {resumoDasEtapas(modelo).map(({ nome, cor }, indice) => (
        <li className="inline-flex items-center gap-1" key={`${indice}-${nome}`}>
          <span
            aria-hidden="true"
            className="size-2 rounded-full border border-border bg-muted"
            style={cor ? { backgroundColor: cor } : undefined}
          />
          {nome}
        </li>
      ))}
    </ol>
  );
}

function CartaoDeModelo({ modelo, escolhido, onEscolher }) {
  return (
    <button
      aria-checked={escolhido}
      className={cn(
        'grid gap-1.5 rounded-lg border bg-card p-3 text-left transition-colors outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/35',
        escolhido ? 'border-primary ring-1 ring-primary' : 'border-border',
      )}
      onClick={() => onEscolher(modelo)}
      role="radio"
      type="button"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-foreground">{modelo.nome}</span>
        <span className="text-xs text-muted-foreground">{rotuloDoTipoDoModelo(modelo.tipo)}</span>
      </span>
      <span className="text-sm text-muted-foreground">{modelo.efeito}</span>
      <ResumoDasEtapas modelo={modelo} />
    </button>
  );
}

function Carregando() {
  return (
    <div aria-busy="true" className="grid gap-2">
      <LoadingState somenteLeitor label="Carregando modelos…" />
      <Skeleton className="h-20" />
      <Skeleton className="h-20" />
    </div>
  );
}

/** Montado só com o diálogo aberto: cada abertura começa sem modelo escolhido. */
function FormNovoFunil({ modelosQuery, onCriado }) {
  const [escolha, setEscolha] = useState({ modeloId: null, nome: '' });
  const [errosCliente, setErrosCliente] = useState({});
  const criar = useCriarPipeline();
  const limite = estadoDoLimite(modelosQuery.data);
  const modelos = modelosQuery.data?.modelos ?? [];
  const erroDe = (campo) => (criar.error ? getFieldError(criar.error, campo) : null);
  const erroSemCampo = criar.error && !CAMPOS_DO_SERVIDOR.some(erroDe);
  const erroDoPlano = erroDe('pipeline');
  const [esperou] = useState(modelosQuery.isPending);

  function alterar(proximo) {
    setEscolha(proximo);
    setErrosCliente({});
    criar.reset();
  }

  function handleSubmit(event) {
    event.preventDefault();

    const erros = validarNovoFunil(escolha);

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);
      focusFirstInvalidField(event.currentTarget, ['novo-funil-nome']);

      return;
    }

    criar.mutate(corpoDoNovoFunil(escolha), {
      onSuccess: (criado) => onCriado(criado, escolha.nome.trim()),
    });
  }

  if (modelosQuery.error) {
    return <ApiErrorAlert error={modelosQuery.error} id="novo-funil-carregar-erro" />;
  }

  if (modelosQuery.isPending) {
    return <Carregando />;
  }

  if (modelos.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum modelo de funil disponível.</p>;
  }

  return (
    <Form
      className={cn('grid gap-4', esperou && 'flow-aparece')}
      noValidate
      onSubmit={handleSubmit}
    >
      <p className="text-sm text-muted-foreground">{ORIENTACAO_NOVO_FUNIL}</p>

      <div className="grid gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-medium" id="novo-funil-modelos-rotulo">
            Modelo
          </span>
          {limite.resumo && (
            <span className="text-xs text-muted-foreground" id="novo-funil-uso">
              {limite.resumo}
            </span>
          )}
        </div>
        <div aria-labelledby="novo-funil-modelos-rotulo" className="grid gap-2" role="radiogroup">
          {modelos.map((modelo) => (
            <CartaoDeModelo
              escolhido={escolha.modeloId === modelo.id}
              key={modelo.id}
              modelo={modelo}
              onEscolher={(escolhido) => alterar(escolherModelo(escolha, escolhido, modelos))}
            />
          ))}
        </div>
        <FieldError
          id="novo-funil-modelo-erro"
          message={errosCliente.modelo ?? erroDe('modeloId')}
        />
      </div>

      <CampoForm
        erro={errosCliente.nome ?? erroDe('nome')}
        id="novo-funil-nome"
        label="Nome do funil"
        obrigatorio
      >
        {(controle) => (
          <Input
            {...controle}
            onChange={(event) => alterar({ ...escolha, nome: event.target.value })}
            value={escolha.nome}
          />
        )}
      </CampoForm>

      {limite.motivo && (
        <p className="text-sm text-muted-foreground" id="novo-funil-limite" role="status">
          {limite.motivo}
        </p>
      )}

      {erroDoPlano && (
        <FieldError className="text-sm" id="novo-funil-plano-erro" message={erroDoPlano} />
      )}

      {erroSemCampo && (
        <ApiErrorAlert error={criar.error} id="novo-funil-erro" title="Não foi possível criar" />
      )}

      <DialogFooter>
        <DialogClose render={<Button disabled={criar.isPending} type="button" variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button
          aria-busy={criar.isPending}
          aria-describedby={limite.motivo ? 'novo-funil-limite' : undefined}
          disabled={criar.isPending || limite.noLimite}
          loading={criar.isPending}
          loadingText="Criando…"
          type="submit"
        >
          Criar funil
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   onCriado: (pipeline: { id: string }, nome: string) => void,
 * }} props
 */
export function NovoFunilDialog({ open, onOpenChange, onCriado }) {
  const modelosQuery = useModelosDeFunil({ enabled: open });

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Novo funil</DialogTitle>
          <DialogDescription>
            Escolha um modelo. Ele já traz as etapas, que você ajusta depois.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <FormNovoFunil
            modelosQuery={modelosQuery}
            onCriado={(criado, nome) => {
              onOpenChange(false);
              onCriado(criado, nome);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
