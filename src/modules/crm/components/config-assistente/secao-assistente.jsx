/**
 * @file Configurações › Assistente (`crm.assistente`, DONO/MASTER): libera ou restringe ações
 * do usuário técnico `BOT` no CRM e exibe as ações permanentemente proibidas.
 */
import { useState } from 'react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { LoadingState } from '@/components/loading-state';
import { Surge } from '@/components/motion/surge';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { isAccessError, toApiError } from '@/services/api';

import { useAcoesDoAssistente, useSalvarAcoesDoAssistente } from '../../hooks/use-assistente';
import { useParteDoSalvar } from '../../hooks/use-salvar-junto';
import {
  acoesQueMudaram,
  errosDasAcoes,
  TEXTOS_ASSISTENTE,
  valoresDasAcoes,
} from '../../lib/assistente';
import { AvisoDaSecao } from '../aviso-da-secao';
import { SalvarJunto } from '../salvar-junto';
import { SecaoDestinos } from './secao-destinos';
import { SecaoEtapaDoAceite } from './secao-etapa-do-aceite';

const SEM_ERROS = Object.freeze({ porAcao: {}, geral: [] });

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState somenteLeitor label={TEXTOS_ASSISTENTE.CARREGANDO} />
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
function FormAssistente({ config, onSemAcesso }) {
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

  async function enviar() {
    try {
      await salvar.mutateAsync(acoes);

      return true;
    } catch (erro) {
      if (isAccessError(erro)) {
        onSemAcesso(erro);
      } else {
        setErros(errosDasAcoes(toApiError(erro).fields, config));
      }

      return false;
    }
  }

  useParteDoSalvar({
    mudou,
    salvar: enviar,
    descartar: () => {
      setValores(valoresDasAcoes(config));
      setErros(SEM_ERROS);
      salvar.reset();
    },
  });

  return (
    <div aria-busy={salvar.isPending} className="flex flex-col gap-6">
      <div className="min-w-0">
        <Surge className="pb-6" gap={0} visivel={erros.geral.length > 0}>
          <ul
            className="grid gap-1 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            {erros.geral.map((mensagem) => (
              <li key={mensagem}>{mensagem}</li>
            ))}
          </ul>
        </Surge>

        <section aria-labelledby="assistente-pode" className="grid gap-2">
          <h3 className="text-sm font-semibold" id="assistente-pode">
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
                      <Surge gap={0} visivel={Boolean(erro)}>
                        <FieldError className="pt-1" id={erroId} message={erro} />
                      </Surge>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </section>
      </div>

      {config.proibidas.length > 0 && (
        <section aria-labelledby="assistente-nunca" className="grid gap-2">
          <h3 className="text-sm font-semibold" id="assistente-nunca">
            {TEXTOS_ASSISTENTE.NUNCA_PODE}
          </h3>
          <Card layout="plain" className="overflow-hidden">
            <ul className="divide-y divide-border">
              {config.proibidas.map((item) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  key={item.acao}
                >
                  <span className="text-sm">{item.label}</span>
                  <Badge variant="outline" className="text-2xs text-muted-foreground">
                    {TEXTOS_ASSISTENTE.NUNCA_PERMITIDO}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}

      <Surge gap={6} visivel={Boolean(salvar.error) && !comErroMapeado}>
        <ApiErrorAlert
          error={salvar.error}
          id="assistente-erro"
          title={TEXTOS_ASSISTENTE.ERRO_SALVAR}
        />
      </Surge>
    </div>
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
  // Só o que chegou depois do esqueleto esmaece: com o cache, a troca de seção já anima.
  const [esperou] = useState(acoesQuery.isPending);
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
    <div className={cn('flex flex-col gap-4', esperou && 'flow-aparece')}>
      <p className="max-w-2xl text-sm text-muted-foreground">{TEXTOS_ASSISTENTE.INTRO}</p>

      <AvisoDaSecao mensagem={aviso} />

      <SalvarJunto
        ajudaIncompleto={TEXTOS_ASSISTENTE.DESTINO_INCOMPLETO}
        onSalvo={() => setAviso(TEXTOS_ASSISTENTE.SALVO)}
      >
        <FormAssistente config={config} key={JSON.stringify(config)} onSemAcesso={setSemAcesso} />

        <SecaoDestinos onAviso={setAviso} />

        <SecaoEtapaDoAceite />
      </SalvarJunto>
    </div>
  );
}
