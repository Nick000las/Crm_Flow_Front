/**
 * @file Passo 4: acompanha o job (polling a cada 2 s enquanto `processando`). Também é a tela
 * de retomada: o `jobId` vem da URL (`?job=`).
 */
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';

import { IMPORT_JOB_STATUS } from '../constants';
import { useConfirmarImportacao, useImportacao } from '../hooks/use-importacao';
import { percentualConcluido } from '../lib/importacao';
import { ROTAS_CRM } from '../rotas';
import { ImportacaoErros } from './importacao-erros';

const CONTADORES = Object.freeze([
  { chave: 'linhas_criadas', rotulo: 'Criadas' },
  { chave: 'linhas_atualizadas', rotulo: 'Atualizadas' },
  { chave: 'linhas_ignoradas', rotulo: 'Ignoradas' },
  { chave: 'linhas_com_erro', rotulo: 'Com erro' },
]);

const formatar = (numero) => (numero ?? 0).toLocaleString('pt-BR');

function Progresso({ job }) {
  const percentual = percentualConcluido(job);

  return (
    <div className="grid gap-2">
      <div
        aria-label="Progresso da importação"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={percentual}
        className="h-2 w-full border border-border"
        role="progressbar"
      >
        <div
          className="h-full bg-foreground transition-[width] duration-(--motion-duration-standard)"
          style={{ width: `${percentual}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground tabular-nums">
        {formatar(job.linhas_processadas)} / {formatar(job.total_linhas)} linhas · {percentual}%
      </p>
    </div>
  );
}

function Contadores({ job }) {
  return (
    <dl className="grid grid-cols-2 divide-y divide-border overflow-hidden rounded-xl border border-border sm:grid-cols-4 sm:divide-x sm:divide-y-0">
      {CONTADORES.map(({ chave, rotulo }) => (
        <div className="grid gap-1 p-3" key={chave}>
          <dt className="meta-label text-muted-foreground">{rotulo}</dt>
          <dd className="text-xl font-semibold tabular-nums">{formatar(job[chave])}</dd>
        </div>
      ))}
    </dl>
  );
}

const MENSAGEM_POR_STATUS = Object.freeze({
  [IMPORT_JOB_STATUS.PENDENTE]: 'A importação ainda não entrou na fila. Confirme para começar.',
  [IMPORT_JOB_STATUS.PROCESSANDO]:
    'Importando… pode sair desta tela: o processamento continua e o link acompanha.',
  [IMPORT_JOB_STATUS.CONCLUIDO]: 'Importação concluída.',
  [IMPORT_JOB_STATUS.FALHOU]:
    'A importação falhou no meio do processamento. As linhas já gravadas continuam nos leads.',
});

/**
 * Passo 4: acompanha o job (polling a cada 2 s enquanto `processando`).
 * Também é a tela de retomada: o `jobId` vem da URL (`?job=`).
 *
 * @param {{ jobId: string, onNovaImportacao: () => void }} props
 */
export function ImportacaoProcessar({ jobId, onNovaImportacao }) {
  const { data: job, error, isPending } = useImportacao(jobId);
  const confirmar = useConfirmarImportacao();
  const esperou = useEsperou(isPending);
  const estavaPendente = useEsperou(job?.status === IMPORT_JOB_STATUS.PENDENTE);
  const estavaSemErros = useEsperou(Boolean(job) && !job.relatorio_erro?.length);

  if (error) {
    return (
      <ApiErrorAlert
        error={error}
        id="importacao-status-erro"
        title="Não foi possível acompanhar"
      />
    );
  }

  if (isPending) {
    return <Skeleton className="h-24" />;
  }

  const pendente = job.status === IMPORT_JOB_STATUS.PENDENTE;
  const terminou =
    job.status === IMPORT_JOB_STATUS.CONCLUIDO || job.status === IMPORT_JOB_STATUS.FALHOU;
  const filaFora = confirmar.error?.code === 'QUEUE_UNAVAILABLE';

  return (
    <div className={cn('grid gap-6', esperou && 'flow-aparece')}>
      <p aria-live="polite" className="text-sm">
        {MENSAGEM_POR_STATUS[job.status] ?? job.status}
      </p>

      {!pendente && (
        <div className={cn('grid gap-6', estavaPendente && 'flow-aparece')}>
          <Progresso job={job} />
          <Contadores job={job} />
        </div>
      )}

      {job.relatorio_erro?.length > 0 && (
        <div className={estavaSemErros ? 'flow-aparece' : undefined}>
          <ImportacaoErros
            erros={job.relatorio_erro}
            nomeRelatorio="erros-importacao.csv"
            titulo="Linhas que falharam ao gravar"
          />
        </div>
      )}

      <ApiErrorAlert
        error={confirmar.error}
        id="importacao-reconfirmar-erro"
        title={filaFora ? 'Fila de importação indisponível' : 'Não foi possível confirmar'}
      />

      <div className="flex flex-wrap gap-2">
        {pendente && (
          <Button
            aria-busy={confirmar.isPending}
            disabled={confirmar.isPending}
            onClick={() => confirmar.mutate({ jobId, acoes: null })}
            loading={confirmar.isPending}
          >
            {confirmar.isPending
              ? 'Confirmando…'
              : filaFora
                ? 'Tentar novamente'
                : 'Confirmar importação'}
          </Button>
        )}
        {terminou && (
          <Link className={cn(buttonVariants(), 'flow-aparece')} to={ROTAS_CRM.LISTA}>
            Ver leads
          </Link>
        )}
        <Button onClick={onNovaImportacao} variant="outline">
          Nova importação
        </Button>
      </div>
    </div>
  );
}
