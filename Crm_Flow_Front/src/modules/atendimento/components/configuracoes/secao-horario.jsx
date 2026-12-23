/**
 * @file Aba "Horário" das Configurações do Atendimento (EQP-01): grade semanal, feriados e a mensagem de
 * fora do horário. Só DONO com a flag `atendimento.ia`.
 */
import { useState } from 'react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { AsyncContent } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT } from '../../constants';
import { useHorario } from '../../hooks/use-horario';
import { nomeDoFuso } from '../../lib/horario';
import { TEXTOS_HORARIO as T } from '../../lib/horario-textos';
import { TEXTOS_MENSAGENS_AUTOMATICAS } from '../../lib/mensagens-automaticas-textos';
import { HorarioFeriados } from './horario-feriados';
import { HorarioSemana } from './horario-semana';
import { MensagensAutomaticas } from './mensagens-automaticas';

const CAMPOS_FORA_DO_HORARIO = Object.freeze(['foraDoHorario']);

function HorarioSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-72 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
  );
}

/** @param {{ horario: import('../../api/horario.api').HorarioDeAtendimento }} props */
function EditorDoHorario({ horario }) {
  const { fuso, limites } = horario;
  const [aviso, setAviso] = useState('');

  return (
    <>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      <div className="grid gap-8">
        <p className="text-sm text-muted-foreground">{T.fuso(nomeDoFuso(fuso))}</p>
        <HorarioSemana
          inicial={horario.semana}
          limitePorDia={limites.intervalosPorDia}
          onSalvo={setAviso}
        />
        <HorarioFeriados
          inicial={horario.feriados}
          limite={limites.feriados}
          limiteDoNome={limites.nomeDoFeriado}
          onSalvo={setAviso}
        />
      </div>
    </>
  );
}

export function SecaoHorario() {
  const { user } = useAuth();
  const { data, isPending, error } = useHorario();

  if (!PAPEIS_GESTAO_BOT.includes(user?.role)) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
      </p>
    );
  }

  let conteudo = null;

  // Uma releitura que falha não desmonta o editor (e o rascunho) já carregado.
  if (data?.limites) {
    conteudo = <EditorDoHorario horario={data} />;
  } else if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} />
    );
  }

  return (
    <div className="grid gap-8">
      <AsyncContent loading={isPending && !error} skeleton={<HorarioSkeleton />}>
        {conteudo}
      </AsyncContent>
      <MensagensAutomaticas
        campos={CAMPOS_FORA_DO_HORARIO}
        descricao={TEXTOS_MENSAGENS_AUTOMATICAS.foraDoHorarioDescricao}
        titulo={TEXTOS_MENSAGENS_AUTOMATICAS.foraDoHorarioTitulo}
      />
    </div>
  );
}
