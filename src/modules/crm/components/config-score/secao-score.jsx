/**
 * @file Configurações › Pontuação (`crm.score`): regras que somam pontos e as faixas que dão
 * nome e cor ao score. Todos leem; só DONO/MASTER alteram. Salvar e "Recalcular agora" só
 * respondem no fim do recálculo — enquanto isso, a configuração recarrega a cada segundo com o
 * progresso.
 */
import { useState } from 'react';
import { RefreshCw } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { TableSkeleton } from '@/components/loading-skeletons';
import { Linha } from '@/components/loading-skeletons-telas';
import { Presenca } from '@/components/motion/presenca';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api';

import { CHAVE_SCORE, MENSAGEM_SOMENTE_ADMIN, PAPEIS_GESTAO } from '../../constants';
import { useCampos } from '../../hooks/use-campos';
import { useConfigScore, useRecalcularScore, useSalvarScore } from '../../hooks/use-score';
import { useUsuarios } from '../../hooks/use-usuarios';
import { modeloDasFaixas } from '../../lib/modelos-de-tabela';
import { chaveDaConfig, textoDoRecalculo } from '../../lib/score';
import { FormScore } from './form-score';

const PORCENTAGEM = 100;

function Carregando({ podeEditar }) {
  return (
    <div className="grid gap-4">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-80">
          <Linha altura="h-5" className="w-96 max-w-full" />
        </div>
        {podeEditar && <Skeleton className="h-8 w-36 rounded-lg pointer-coarse:h-11" />}
      </div>
      <div className="grid gap-8">
        <div className="grid gap-2">
          <Linha altura="h-5" className="w-16" />
          <Skeleton className="h-20 rounded-xl" />
        </div>
        <div className="grid gap-2">
          <Linha altura="h-5" className="w-16" />
          <Linha altura="h-4" className="w-96 max-w-full" />
          <TableSkeleton
            label="Carregando o perfil…"
            modelo={modeloDasFaixas(podeEditar)}
            rows={3}
          />
        </div>
      </div>
    </div>
  );
}

/** Barra do recálculo em andamento e a data do último (`role="status"`). */
function Recalculo({ recalculo }) {
  const texto = textoDoRecalculo(recalculo);

  if (!texto) {
    return null;
  }

  const emAndamento = Boolean(recalculo?.emAndamento);
  const parte =
    recalculo.total > 0 ? Math.round((recalculo.processados / recalculo.total) * PORCENTAGEM) : 0;

  return (
    <div className="grid gap-1.5">
      <p className="text-xs text-muted-foreground" role="status">
        {texto}
      </p>
      <Presenca deslocar={false} visivel={emAndamento}>
        <div
          aria-label="Progresso do recálculo"
          aria-valuemax={PORCENTAGEM}
          aria-valuemin={0}
          aria-valuenow={parte}
          className="h-1 w-full max-w-md bg-muted"
          role="progressbar"
        >
          <div
            className="h-full bg-primary transition-[width] duration-(--motion-duration-standard)"
            style={{ width: `${parte}%` }}
          />
        </div>
      </Presenca>
    </div>
  );
}

/**
 * Configurações › Pontuação (`crm.score`): regras que somam pontos e as
 * faixas que dão nome e cor ao score. Todos leem; só DONO/MASTER alteram.
 * Salvar e "Recalcular agora" só respondem no fim do recálculo — enquanto
 * isso, a configuração recarrega a cada segundo com o progresso.
 */
export function SecaoScore() {
  const { user } = useAuth();
  const podeEditar = podeVer({ roles: PAPEIS_GESTAO }, user);
  const salvar = useSalvarScore();
  const recalcular = useRecalcularScore();
  const trabalhando = salvar.isPending || recalcular.isPending;
  const scoreQuery = useConfigScore({ acompanhar: trabalhando });
  const camposQuery = useCampos();
  const { nomePorId } = useUsuarios();
  const [aviso, setAviso] = useState(null);
  const erro = scoreQuery.error ?? camposQuery.error;
  // Só o que chegou depois do esqueleto esmaece: com o cache, a troca de seção já anima.
  const [esperou] = useState(scoreQuery.isPending || camposQuery.isPending);

  if (isAccessError(erro)) {
    return <AcessoIndisponivel error={erro} />;
  }

  if (erro) {
    return <ApiErrorAlert error={erro} id="score-carregar-erro" />;
  }

  if (scoreQuery.isPending || camposQuery.isPending) {
    return <Carregando podeEditar={podeEditar} />;
  }

  const config = scoreQuery.data;
  // As condições usam os campos com id; o score não pode depender dele mesmo (o back dá 400).
  const campos = camposQuery.data.filter((campo) => campo.id && campo.chave !== CHAVE_SCORE);
  const ocupado = trabalhando || Boolean(config.recalculo?.emAndamento);

  return (
    <div className={cn('grid gap-4', esperou && 'flow-aparece')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 flex-1 basis-80 gap-1 text-sm text-muted-foreground">
          <p>Regras que somam ou subtraem pontos para calcular o perfil do lead.</p>
          {!podeEditar && <p>{MENSAGEM_SOMENTE_ADMIN}</p>}
        </div>
        {podeEditar && (
          <Button
            aria-busy={recalcular.isPending}
            disabled={ocupado}
            onClick={() => {
              setAviso(null);
              recalcular.mutate(undefined, { onSuccess: () => setAviso('Perfil recalculado.') });
            }}
            size="sm"
            variant="outline"
            loading={recalcular.isPending}
            loadingText="Recalculando…"
          >
            <RefreshCw aria-hidden="true" />
            {'Recalcular agora'}
          </Button>
        )}
      </div>
      <Recalculo recalculo={config.recalculo} />
      <ApiErrorAlert
        error={recalcular.error}
        id="score-recalcular-erro"
        title="Não foi possível recalcular"
      />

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

      <FormScore
        campos={campos}
        config={config}
        key={chaveDaConfig(config)}
        nomePorId={nomePorId}
        ocupado={ocupado}
        onSalvo={setAviso}
        podeEditar={podeEditar}
        salvar={salvar}
      />
    </div>
  );
}
