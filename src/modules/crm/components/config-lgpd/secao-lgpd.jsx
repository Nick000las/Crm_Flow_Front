/**
 * @file Configurações › Privacidade (`crm.lgpd`): base legal padrão e se ela é obrigatória.
 * Todos leem; só DONO/MASTER alteram. Anonimizar um lead fica no próprio lead (menu "⋯").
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

import { MENSAGEM_SOMENTE_ADMIN, PAPEIS_GESTAO } from '../../constants';
import { useConfigLgpd, useSalvarLgpd } from '../../hooks/use-lgpd';
import { useRegistrarRascunhoConfig } from '../../hooks/use-rascunho-config';
import { AvisoDaSecao } from '../aviso-da-secao';
import { PendenciasAnonimizacao } from './pendencias-anonimizacao';

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState somenteLeitor label="Carregando privacidade…" />
      {Array.from({ length: 3 }, (_, indice) => (
        <Skeleton className="h-12" key={indice} />
      ))}
    </div>
  );
}

const valoresDaConfig = ({ basePadrao, obrigatoria }) => ({
  basePadrao: basePadrao ?? '',
  obrigatoria,
});

/** Corpo do PUT (`.strict()` no back: só estas duas chaves). */
const paraEnvio = ({ basePadrao, obrigatoria }) => ({
  basePadrao: basePadrao || null,
  obrigatoria,
});

/**
 * O form da configuração. Montado com `key` pela resposta: depois de salvar,
 * ela vira a base e o form recomeça limpo.
 */
function FormLgpd({ config, podeEditar, onSalvo }) {
  const [valores, setValores] = useState(() => valoresDaConfig(config));
  const salvar = useSalvarLgpd();
  const mudou =
    JSON.stringify(paraEnvio(valores)) !== JSON.stringify(paraEnvio(valoresDaConfig(config)));

  useRegistrarRascunhoConfig(mudou);

  const travado = salvar.isPending || !podeEditar;

  function alterar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));

    if (salvar.error) {
      salvar.reset();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (mudou) {
      salvar.mutate(paraEnvio(valores), { onSuccess: () => onSalvo('Configuração salva.') });
    }
  }

  return (
    <Form className="flex flex-col max-w-2xl gap-5" noValidate onSubmit={handleSubmit}>
      <div className="grid gap-1.5">
        <label className="text-sm font-medium" htmlFor="lgpd-base-padrao">
          Base legal padrão
        </label>
        <SelectSimples
          aria-describedby="lgpd-base-padrao-ajuda"
          className="max-w-xs"
          disabled={travado}
          id="lgpd-base-padrao"
          onChange={(basePadrao) => alterar({ basePadrao })}
          opcoes={config.basesLegais.map((base) => ({ valor: base.key, rotulo: base.label }))}
          vazio="Nenhuma"
          value={valores.basePadrao}
        />
        <p className="text-xs text-muted-foreground" id="lgpd-base-padrao-ajuda">
          Vem escolhida no cadastro de lead; quem cadastra pode trocar. Lead criado sem base recebe
          a padrão.
        </p>
      </div>

      <div className="grid gap-1.5">
        <label className="flex items-center gap-2 text-sm" htmlFor="lgpd-obrigatoria">
          <Switch
            aria-describedby="lgpd-obrigatoria-ajuda"
            checked={valores.obrigatoria}
            disabled={travado}
            id="lgpd-obrigatoria"
            onCheckedChange={(obrigatoria) => alterar({ obrigatoria })}
          />
          Base legal obrigatória
        </label>
        <p className="text-xs text-muted-foreground" id="lgpd-obrigatoria-ajuda">
          Sem base (e sem padrão), o lead não é salvo; na importação, escolha a base da importação.
          É o mesmo "obrigatório" do campo Base legal em Configurações › Campos.
        </p>
      </div>

      <Surge gap={5} visivel={Boolean(salvar.error)}>
        <ApiErrorAlert error={salvar.error} id="lgpd-erro" title="Não foi possível salvar" />
      </Surge>

      {podeEditar && (
        <BarraSalvarConfig
          desabilitado={travado}
          mudou={mudou}
          onDescartar={() => {
            setValores(valoresDaConfig(config));
            salvar.reset();
          }}
          salvando={salvar.isPending}
        />
      )}
    </Form>
  );
}

/**
 * Configurações › Privacidade (`crm.lgpd`): base legal padrão e se ela é
 * obrigatória. Todos leem; só DONO/MASTER alteram. Anonimizar um lead fica
 * no próprio lead (menu "⋯").
 */
function ConteudoLgpd({ podeEditar }) {
  const configQuery = useConfigLgpd();
  const [aviso, setAviso] = useState(null);
  const erro = configQuery.error;
  // Só o que chegou depois do esqueleto esmaece: com o cache, a troca de seção já anima.
  const [esperou] = useState(configQuery.isPending);

  if (isAccessError(erro)) {
    return <AcessoIndisponivel error={erro} />;
  }

  if (erro) {
    return <ApiErrorAlert error={erro} id="lgpd-carregar-erro" />;
  }

  if (configQuery.isPending) {
    return <Carregando />;
  }

  const config = configQuery.data;

  return (
    <div className={cn('flex flex-col gap-4', esperou && 'flow-aparece')}>
      <div className="grid max-w-2xl gap-1 text-sm text-muted-foreground">
        <p>
          Define a base legal (LGPD) dos leads.{' '}
          {podeEditar ? 'Para anonimizar um lead, use o menu ⋯ na ficha.' : MENSAGEM_SOMENTE_ADMIN}
        </p>
      </div>

      <AvisoDaSecao mensagem={aviso} />

      <FormLgpd
        config={config}
        key={JSON.stringify(config)}
        onSalvo={setAviso}
        podeEditar={podeEditar}
      />
    </div>
  );
}

export function SecaoLgpd() {
  const { user } = useAuth();
  const podeEditar = podeVer({ roles: PAPEIS_GESTAO }, user);

  return (
    <div className="flex flex-col gap-4">
      {podeEditar && <PendenciasAnonimizacao />}
      <ConteudoLgpd podeEditar={podeEditar} />
    </div>
  );
}
