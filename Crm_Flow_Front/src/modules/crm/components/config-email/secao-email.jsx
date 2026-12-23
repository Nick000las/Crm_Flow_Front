/**
 * @file Configurações › E-mail (Negócio M6.4, `crm.email`): o endereço da empresa, onde os leads
 * escrevem, e o uso do dia. Todos leem; só o DONO troca, fora da sessão de suporte.
 */
import { useState } from 'react';
import { Copy, TriangleAlert } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { getFieldError, isAccessError } from '@/services/api';

import { useConfigEmail, useTrocarEndereco } from '../../hooks/use-emails';
import {
  enderecoValido,
  LIMITES_EMAIL,
  MENSAGENS_EMAIL,
  normalizarEndereco,
  partesDoEndereco,
  podeTrocarEndereco,
  usoDoDia,
} from '../../lib/emails';
import { CampoForm } from '../campo-form';

const ID_CAMPO = 'email-endereco';

/** Montado com `key` pelo endereço: depois da troca, recomeça limpo. */
function FormEndereco({ endereco, onTrocado }) {
  const { local, dominio } = partesDoEndereco(endereco);
  const [texto, setTexto] = useState(local);
  const [erroLocal, setErroLocal] = useState(null);
  const trocar = useTrocarEndereco();
  const erroDoBack = trocar.error ? getFieldError(trocar.error, 'endereco') : null;
  const mudou = normalizarEndereco(texto) !== local;

  async function handleSubmit(event) {
    event.preventDefault();

    if (!mudou || trocar.isPending) {
      return;
    }

    if (!enderecoValido(texto)) {
      setErroLocal(MENSAGENS_EMAIL.ENDERECO_INVALIDO);
      document.getElementById(ID_CAMPO)?.focus();

      return;
    }

    try {
      // Não no `onSuccess` do `mutate`: a troca remonta este form (`key`) e ele não rodaria.
      await trocar.mutateAsync(normalizarEndereco(texto));
      onTrocado('Endereço trocado. O antigo continua recebendo.');
    } catch {
      // O erro aparece no campo ou no alerta (`trocar.error`).
    }
  }

  return (
    <Form className="grid gap-3" noValidate onSubmit={handleSubmit}>
      <CampoForm
        ajuda="O endereço antigo continua recebendo, e você pode voltar a ele. A empresa pode usar até 10 endereços."
        erro={erroLocal ?? erroDoBack}
        id={ID_CAMPO}
        label="Trocar o endereço"
      >
        {(controle) => (
          <div className="flex max-w-md flex-wrap items-center gap-2">
            <Input
              {...controle}
              autoCapitalize="none"
              autoComplete="off"
              className="w-full sm:w-52"
              disabled={trocar.isPending}
              maxLength={LIMITES_EMAIL.ENDERECO}
              onChange={(event) => {
                setTexto(event.target.value);
                setErroLocal(null);

                if (trocar.error) {
                  trocar.reset();
                }
              }}
              spellCheck={false}
              value={texto}
            />
            <span className="min-w-0 text-sm break-all text-muted-foreground">@{dominio}</span>
          </div>
        )}
      </CampoForm>

      {trocar.error && !erroDoBack && (
        <ApiErrorAlert
          error={trocar.error}
          id="email-endereco-api-erro"
          title="Não foi possível trocar o endereço"
        />
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          disabled={!mudou}
          loading={trocar.isPending}
          loadingText="Trocando…"
          size="sm"
          type="submit"
        >
          Trocar endereço
        </Button>
        {mudou && !trocar.isPending && (
          <Button
            onClick={() => {
              setTexto(local);
              setErroLocal(null);
              trocar.reset();
            }}
            size="sm"
            type="button"
            variant="ghost"
          >
            Descartar
          </Button>
        )}
      </div>
    </Form>
  );
}

function EnderecoAtual({ endereco, onAviso }) {
  async function copiar() {
    try {
      await navigator.clipboard.writeText(endereco);
      onAviso('Endereço copiado.');
    } catch {
      onAviso('Não foi possível copiar. Selecione o endereço e copie.');
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="min-w-0 text-sm font-medium break-all">{endereco}</span>
      <Button onClick={copiar} size="sm" type="button" variant="outline">
        <Copy aria-hidden="true" />
        Copiar
      </Button>
    </div>
  );
}

export function SecaoEmail() {
  const { user } = useAuth();
  const configQuery = useConfigEmail();
  const [aviso, setAviso] = useState(null);

  if (isAccessError(configQuery.error)) {
    return <AcessoIndisponivel error={configQuery.error} />;
  }

  if (configQuery.error && !configQuery.data) {
    return <ApiErrorAlert error={configQuery.error} id="email-carregar-erro" />;
  }

  if (configQuery.isPending) {
    return (
      <div aria-busy="true" className="grid gap-2">
        <LoadingState label="Carregando e-mail…" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  const config = configQuery.data;
  const recebe = config.recebimentoDisponivel && Boolean(config.endereco);
  const uso = usoDoDia(config);

  return (
    <div className="grid gap-4">
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />

      <Card>
        <CardHeader>
          <CardTitle>Endereço da empresa</CardTitle>
          <CardDescription>
            O que os leads escrevem para este endereço aparece na aba E-mails da ficha. O que não dá
            para ligar a um lead vai para a triagem, vista só pelo dono da empresa.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          {recebe ? (
            <EnderecoAtual endereco={config.endereco} onAviso={setAviso} />
          ) : (
            <Alert icon={TriangleAlert} variant="warning">
              <p>{MENSAGENS_EMAIL.RECEBIMENTO_INDISPONIVEL}</p>
            </Alert>
          )}
          {recebe &&
            (podeTrocarEndereco(user) ? (
              <FormEndereco endereco={config.endereco} key={config.endereco} onTrocado={setAviso} />
            ) : (
              <p className="text-sm text-muted-foreground">
                Só o dono da empresa pode trocar o endereço.
              </p>
            ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Envio</CardTitle>
          <CardDescription>
            Contam só os e-mails escritos na ficha dos leads. Lembretes automáticos não entram.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm">
            {config.envioDisponivel ? uso.texto : MENSAGENS_EMAIL.ENVIO_INDISPONIVEL}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Como manter a conversa na ficha</CardTitle>
        </CardHeader>
        <CardContent className="grid max-w-2xl gap-2 text-sm text-muted-foreground">
          <p>
            O dono recebe uma cópia de cada resposta no e-mail para respostas, definido em Lembretes
            de tarefa. Quem responde por essa cópia escreve direto ao cliente, e a mensagem não fica
            na ficha do lead.
          </p>
          <p>
            Para registrar, responda pela ficha do lead ou ponha o endereço da empresa em cópia.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
