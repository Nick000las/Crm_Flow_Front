/**
 * @file Configurações › Duplicidade (`crm.duplicidade`): por campo, se checa e o que fazer com
 * o repetido — avisar (pede confirmação ao salvar) ou bloquear. Todos leem; só DONO/MASTER
 * alteram (o back barra com 403).
 */
import { useState } from 'react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { BarraSalvarConfig } from '@/components/barra-salvar-config';
import { LoadingState } from '@/components/loading-state';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
import { Form } from '@/components/ui/form';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api';

import {
  ACOES_DUPLICIDADE,
  MENSAGEM_SOMENTE_ADMIN,
  PAPEIS_GESTAO,
  ROTULOS_ACAO_DUPLICIDADE,
} from '../../constants';
import { useRegrasDuplicidade, useSalvarRegras } from '../../hooks/use-duplicidade';
import { useRegistrarRascunhoConfig } from '../../hooks/use-rascunho-config';
import { regrasParaEnvio, valoresDasRegras } from '../../lib/duplicidade';
import { AvisoDaSecao } from '../aviso-da-secao';

const OPCOES_ACAO = Object.values(ACOES_DUPLICIDADE).map((valor) => ({
  valor,
  rotulo: ROTULOS_ACAO_DUPLICIDADE[valor],
}));

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState somenteLeitor label="Carregando regras…" />
      {Array.from({ length: 4 }, (_, indice) => (
        <Skeleton className="h-12" key={indice} />
      ))}
    </div>
  );
}

/**
 * O form das regras. Montado com `key` pela configuração: depois de salvar,
 * a resposta vira a base e o form recomeça limpo.
 */
function FormRegras({ regras, podeEditar, onSalvo }) {
  const [valores, setValores] = useState(() => valoresDasRegras(regras));
  const salvar = useSalvarRegras();
  const mudancas = regrasParaEnvio(valores, regras);

  useRegistrarRascunhoConfig(Boolean(mudancas));

  function alterar(campo, parcial) {
    setValores((atuais) => ({ ...atuais, [campo]: { ...atuais[campo], ...parcial } }));

    if (salvar.error) {
      salvar.reset();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (mudancas) {
      salvar.mutate(mudancas, { onSuccess: () => onSalvo('Regras de duplicidade salvas.') });
    }
  }

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <ul className="rounded-xl border border-border bg-card">
        {regras.map(({ campo, label }) => {
          const atual = valores[campo];
          const idAtivo = `duplicidade-${campo}-ativo`;
          const idAcao = `duplicidade-${campo}-acao`;

          return (
            <li
              className="grid items-center gap-3 border-b border-border px-3 py-2 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_8.5rem_12rem]"
              key={campo}
            >
              <span className="text-sm font-medium">{label}</span>
              <label className="flex items-center gap-2 text-sm" htmlFor={idAtivo}>
                <Switch
                  checked={atual.ativo}
                  disabled={!podeEditar || salvar.isPending}
                  id={idAtivo}
                  onCheckedChange={(ativo) => alterar(campo, { ativo })}
                />
                {atual.ativo ? 'Checar' : 'Não checar'}
                <span className="sr-only"> {label}</span>
              </label>
              <SelectSimples
                aria-label={`O que fazer com ${label} repetido`}
                disabled={!podeEditar || !atual.ativo || salvar.isPending}
                id={idAcao}
                onChange={(acao) => acao && alterar(campo, { acao })}
                opcoes={OPCOES_ACAO}
                value={atual.acao}
              />
            </li>
          );
        })}
      </ul>

      <Surge gap={4} visivel={Boolean(salvar.error)}>
        <ApiErrorAlert
          error={salvar.error}
          id="duplicidade-erro"
          title="Não foi possível salvar as regras"
        />
      </Surge>

      {podeEditar && (
        <BarraSalvarConfig
          mudou={Boolean(mudancas)}
          onDescartar={() => {
            setValores(valoresDasRegras(regras));
            salvar.reset();
          }}
          rotuloSalvar="Salvar regras"
          salvando={salvar.isPending}
        />
      )}
    </Form>
  );
}

/**
 * Configurações › Duplicidade (`crm.duplicidade`): por campo, se checa e o
 * que fazer com o repetido — avisar (pede confirmação ao salvar) ou bloquear.
 * Todos leem; só DONO/MASTER alteram (o back barra com 403).
 */
export function SecaoDuplicidade() {
  const { user } = useAuth();
  const podeEditar = podeVer({ roles: PAPEIS_GESTAO }, user);
  const regrasQuery = useRegrasDuplicidade();
  const [aviso, setAviso] = useState(null);
  // Só o que chegou depois do esqueleto esmaece: com o cache, a troca de seção já anima.
  const [esperou] = useState(regrasQuery.isPending);

  if (isAccessError(regrasQuery.error)) {
    return <AcessoIndisponivel error={regrasQuery.error} />;
  }

  if (regrasQuery.error) {
    return <ApiErrorAlert error={regrasQuery.error} id="duplicidade-carregar-erro" />;
  }

  if (regrasQuery.isPending) {
    return <Carregando />;
  }

  const { regras, configurado } = regrasQuery.data;

  return (
    <div className={cn('flex flex-col gap-4', esperou && 'flow-aparece')}>
      <div className="flex flex-col max-w-2xl gap-1 text-sm text-muted-foreground">
        <p>
          Detecta leads repetidos por campo: <strong>Avisar</strong> permite salvar;{' '}
          <strong>Bloquear</strong> impede.
        </p>
        <Surge gap={1} visivel={!configurado}>
          <p>Usando regras padrão do CRM.</p>
        </Surge>
        {!podeEditar && <p>{MENSAGEM_SOMENTE_ADMIN}</p>}
      </div>

      <AvisoDaSecao mensagem={aviso} />

      <FormRegras
        key={JSON.stringify(regras)}
        onSalvo={setAviso}
        podeEditar={podeEditar}
        regras={regras}
      />
    </div>
  );
}
