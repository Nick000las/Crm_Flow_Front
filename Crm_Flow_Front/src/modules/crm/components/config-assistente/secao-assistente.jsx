/**
 * @file Configurações › Assistente (`crm.assistente`, DONO/MASTER): libera ou restringe ações
 * do usuário técnico `BOT` no CRM e exibe as ações permanentemente proibidas.
 */
import { useState } from 'react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { isAccessError, toApiError } from '@/services/api';

import { useAcoesDoAssistente, useSalvarAcoesDoAssistente } from '../../hooks/use-assistente';
import {
  acoesQueMudaram,
  errosDasAcoes,
  TEXTOS_ASSISTENTE,
  valoresDasAcoes,
} from '../../lib/assistente';

const SEM_ERROS = Object.freeze({ porAcao: {}, geral: [] });

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState label={TEXTOS_ASSISTENTE.CARREGANDO} />
      {Array.from({ length: 5 }, (_, indice) => (
        <Skeleton className="h-12" key={indice} />
      ))}
    </div>
  );
}

/**
 * O rascunho dos interruptores. Montado com `key` pela resposta: salvar
 * recomeça limpo. O 403 de flag no PUT (desligada depois de a tela abrir)
 * sobe por `onSemAcesso`: a tela some, como no GET.
 */
function FormAssistente({ config, onSalvo, onSemAcesso }) {
  const [valores, setValores] = useState(() => valoresDasAcoes(config));
  const [erros, setErros] = useState(SEM_ERROS);
  const salvar = useSalvarAcoesDoAssistente();
  const acoes = acoesQueMudaram(valores, config);
  const mudou = Object.keys(acoes).length > 0;
  const comErroMapeado = Object.keys(erros.porAcao).length > 0 || erros.geral.length > 0;

  function alterar(acao, ligado) {
    setValores((atuais) => ({ ...atuais, [acao]: ligado }));
    setErros(SEM_ERROS);

    if (salvar.error) {
      salvar.reset();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!mudou) {
      return;
    }

    salvar.mutate(acoes, {
      onSuccess: () => onSalvo(TEXTOS_ASSISTENTE.SALVO),
      onError: (erro) => {
        if (isAccessError(erro)) {
          onSemAcesso(erro);

          return;
        }

        setErros(errosDasAcoes(toApiError(erro).fields, config));
      },
    });
  }

  return (
    <Form aria-busy={salvar.isPending} className="grid gap-6" noValidate onSubmit={handleSubmit}>
      {erros.geral.length > 0 && (
        <ul
          className="grid gap-1 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {erros.geral.map((mensagem) => (
            <li key={mensagem}>{mensagem}</li>
          ))}
        </ul>
      )}

      <section aria-labelledby="assistente-pode" className="grid gap-2">
        <h3 className="text-sm font-medium" id="assistente-pode">
          {TEXTOS_ASSISTENTE.PODE_FAZER}
        </h3>
        {config.liberaveis.length === 0 ? (
          <p className="text-sm text-muted-foreground">{TEXTOS_ASSISTENTE.SEM_LIBERAVEIS}</p>
        ) : (
          <Card layout="plain" className="overflow-hidden">
            <ul className="divide-y divide-border">
              {config.liberaveis.map((item) => {
                const id = `assistente-acao-${item.acao}`;
                const erroId = `${id}-erro`;
                const erro = erros.porAcao[item.acao] ?? null;

                return (
                  <li className="px-4 py-3" key={item.acao}>
                    <div className="flex items-center justify-between gap-4">
                      <Label className="cursor-pointer text-sm font-normal" htmlFor={id}>
                        {item.label}
                      </Label>
                      <Switch
                        aria-describedby={erro ? erroId : undefined}
                        aria-invalid={erro ? true : undefined}
                        checked={Boolean(valores[item.acao])}
                        disabled={salvar.isPending}
                        id={id}
                        onCheckedChange={(ligado) => alterar(item.acao, ligado)}
                      />
                    </div>
                    {erro && (
                      <p className="mt-1 text-xs text-destructive" id={erroId}>
                        {erro}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </section>

      {config.proibidas.length > 0 && (
        <section aria-labelledby="assistente-nunca" className="grid gap-2">
          <h3 className="text-sm font-medium" id="assistente-nunca">
            {TEXTOS_ASSISTENTE.NUNCA_PODE}
          </h3>
          <p className="max-w-2xl text-sm text-muted-foreground">
            {TEXTOS_ASSISTENTE.NUNCA_PODE_AJUDA}
          </p>
          <Card layout="plain" className="overflow-hidden">
            <ul className="divide-y divide-border">
              {config.proibidas.map((item) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  key={item.acao}
                >
                  <span className="text-sm">{item.label}</span>
                  <Badge variant="outline" className="text-[11px] text-muted-foreground">
                    {TEXTOS_ASSISTENTE.NUNCA_PERMITIDO}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}

      {salvar.error && !comErroMapeado && (
        <ApiErrorAlert
          error={salvar.error}
          id="assistente-erro"
          title={TEXTOS_ASSISTENTE.ERRO_SALVAR}
        />
      )}

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button
          aria-busy={salvar.isPending}
          disabled={!mudou || salvar.isPending}
          loading={salvar.isPending}
          loadingText="Salvando…"
          type="submit"
        >
          Salvar
        </Button>
        <Button
          disabled={!mudou || salvar.isPending}
          onClick={() => {
            setValores(valoresDasAcoes(config));
            setErros(SEM_ERROS);
            salvar.reset();
          }}
          type="button"
          variant="outline"
        >
          Descartar
        </Button>
      </div>
    </Form>
  );
}

/**
 * Configurações › Assistente (`crm.assistente`, DONO/MASTER): o que o
 * Assistente pode fazer em nome da equipe. As ações liberáveis nascem
 * desligadas; o PUT é parcial (só o que mudou). As proibidas são só leitura.
 */
export function SecaoAssistente() {
  const acoesQuery = useAcoesDoAssistente();
  const [aviso, setAviso] = useState(null);
  const [semAcesso, setSemAcesso] = useState(null);
  const erro = semAcesso ?? acoesQuery.error;

  if (isAccessError(erro)) {
    return <AcessoIndisponivel error={erro} />;
  }

  if (erro) {
    return <ApiErrorAlert error={erro} id="assistente-carregar-erro" />;
  }

  if (acoesQuery.isPending) {
    return <Carregando />;
  }

  const config = acoesQuery.data;

  return (
    <div className="grid gap-4">
      <p className="max-w-2xl text-sm text-muted-foreground">{TEXTOS_ASSISTENTE.INTRO}</p>

      <p
        className={
          aviso ? 'rounded-lg border border-border bg-surface px-3 py-2 text-sm' : 'sr-only'
        }
        role="status"
      >
        {aviso}
      </p>

      <FormAssistente
        config={config}
        key={JSON.stringify(config)}
        onSalvo={setAviso}
        onSemAcesso={setSemAcesso}
      />
    </div>
  );
}
