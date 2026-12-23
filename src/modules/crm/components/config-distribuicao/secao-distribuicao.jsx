/**
 * @file Configurações › Distribuição (`crm.distribuicao`): quem recebe cada lead novo. Regras
 * (rascunho + um PUT com tudo) e grupos (salvam na hora). Todos leem; só DONO/MASTER alteram.
 */
import { useState } from 'react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api';

import { MENSAGEM_SOMENTE_ADMIN, PAPEIS_GESTAO, TIPOS_DESTINO } from '../../constants';
import { useCampos } from '../../hooks/use-campos';
import { useDistribuicao } from '../../hooks/use-distribuicao';
import { useUsuarios } from '../../hooks/use-usuarios';
import { chaveDaConfig, destinoParaSelect } from '../../lib/distribuicao';
import { FormDistribuicao } from './form-distribuicao';
import { GruposDistribuicao } from './grupos-distribuicao';

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState somenteLeitor label="Carregando distribuição…" />
      {Array.from({ length: 4 }, (_, indice) => (
        <Skeleton className="h-14" key={indice} />
      ))}
    </div>
  );
}

/** Destinos do select: usuários ativos e grupos. */
function opcoesDeDestino(usuarios, grupos) {
  return [
    ...usuarios.map((usuario) => ({
      valor: destinoParaSelect({ tipo: TIPOS_DESTINO.USUARIO, id: usuario.id }),
      rotulo: `Usuário: ${usuario.nome}`,
    })),
    ...grupos.map((grupo) => ({
      valor: destinoParaSelect({ tipo: TIPOS_DESTINO.GRUPO, id: grupo.id }),
      rotulo: `Grupo: ${grupo.nome}`,
    })),
  ];
}

/**
 * Configurações › Distribuição (`crm.distribuicao`): quem recebe cada lead
 * novo. Regras (rascunho + um PUT com tudo) e grupos (salvam na hora).
 * Todos leem; só DONO/MASTER alteram.
 */
export function SecaoDistribuicao() {
  const { user } = useAuth();
  const podeEditar = podeVer({ roles: PAPEIS_GESTAO }, user);
  const distribuicaoQuery = useDistribuicao();
  const camposQuery = useCampos();
  const { usuarios, nomePorId } = useUsuarios();
  const [aviso, setAviso] = useState(null);
  const erro = distribuicaoQuery.error ?? camposQuery.error;
  // Só o que chegou depois do esqueleto esmaece: com o cache, a troca de seção já anima.
  const [esperou] = useState(distribuicaoQuery.isPending || camposQuery.isPending);

  if (isAccessError(erro)) {
    return <AcessoIndisponivel error={erro} />;
  }

  if (erro) {
    return <ApiErrorAlert error={erro} id="distribuicao-carregar-erro" />;
  }

  if (distribuicaoQuery.isPending || camposQuery.isPending) {
    return <Carregando />;
  }

  const config = distribuicaoQuery.data;
  // As condições usam os campos com id (os de `/fields`, como nas regras de campo).
  const campos = camposQuery.data.filter((campo) => campo.id);

  return (
    <div className={cn('grid gap-4', esperou && 'flow-aparece')}>
      <div className="grid max-w-2xl gap-1 text-sm text-muted-foreground">
        <p>Define automaticamente o responsável de leads novos sem atribuição manual.</p>
        {!podeEditar && <p>{MENSAGEM_SOMENTE_ADMIN}</p>}
      </div>

      <p
        className={
          aviso
            ? 'flow-aparece rounded-lg border border-border bg-surface px-3 py-2 text-sm'
            : 'sr-only'
        }
        role="status"
      >
        {aviso}
      </p>

      <FormDistribuicao
        campos={campos}
        config={config}
        key={chaveDaConfig(config)}
        nomePorId={nomePorId}
        onSalvo={setAviso}
        opcoesDestino={opcoesDeDestino(usuarios, config.grupos)}
        podeEditar={podeEditar}
      />

      <GruposDistribuicao
        grupos={config.grupos}
        nomePorId={nomePorId}
        onAviso={setAviso}
        podeEditar={podeEditar}
        usuarios={usuarios}
      />
    </div>
  );
}
