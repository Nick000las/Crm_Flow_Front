/**
 * @file Seção "Horário" das Configurações do Atendimento (EQP-01): fuso da empresa (só leitura),
 * grade semanal e feriados, cada bloco com a própria gravação e aviso de alterações não salvas.
 * Só DONO com a flag `atendimento.ia`.
 */
import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { AsyncContent } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT } from '../../constants';
import { useHorario } from '../../hooks/use-horario';
import { TEXTOS_HORARIO as T } from '../../lib/horario-textos';
import { HorarioFeriados } from './horario-feriados';
import { HorarioSemana } from './horario-semana';

function HorarioSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-72 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
  );
}

/**
 * @param {{
 *   horario: import('../../api/horario.api').HorarioDeAtendimento,
 *   onSujoChange?: (sujo: boolean) => void,
 * }} props
 */
function EditorDoHorario({ horario, onSujoChange }) {
  const { fuso, limites } = horario;
  const [semanaSuja, setSemanaSuja] = useState(false);
  const [feriadosSujos, setFeriadosSujos] = useState(false);
  const [aviso, setAviso] = useState('');
  const sujo = semanaSuja || feriadosSujos;

  useEffect(() => {
    onSujoChange?.(sujo);
  }, [sujo, onSujoChange]);

  useEffect(() => () => onSujoChange?.(false), [onSujoChange]);

  useEffect(() => {
    if (!sujo) {
      return undefined;
    }

    function aoSairDaPagina(event) {
      event.preventDefault();
      event.returnValue = '';
    }

    window.addEventListener('beforeunload', aoSairDaPagina);

    return () => window.removeEventListener('beforeunload', aoSairDaPagina);
  }, [sujo]);

  return (
    <>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      <div className="grid gap-8">
        <div className="surface-subtle flex items-center gap-2.5 px-4 py-2.5 text-sm text-muted-foreground">
          <Clock aria-hidden="true" className="size-4 shrink-0" />
          <p>
            {T.fuso} <span className="font-medium text-foreground">{fuso}</span>. {T.fusoAjuda}
          </p>
        </div>
        <HorarioSemana
          inicial={horario.semana}
          limitePorDia={limites.intervalosPorDia}
          onSalvo={setAviso}
          onSujoChange={setSemanaSuja}
        />
        <HorarioFeriados
          inicial={horario.feriados}
          limite={limites.feriados}
          limiteDoNome={limites.nomeDoFeriado}
          onSalvo={setAviso}
          onSujoChange={setFeriadosSujos}
        />
      </div>
    </>
  );
}

/**
 * @param {{ onSujoChange?: (sujo: boolean) => void }} props  avisa a página quando há rascunho.
 */
export function SecaoHorario({ onSujoChange }) {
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
  if (data) {
    conteudo = <EditorDoHorario horario={data} onSujoChange={onSujoChange} />;
  } else if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} />
    );
  }

  return (
    <AsyncContent loading={isPending && !error} skeleton={<HorarioSkeleton />}>
      {conteudo}
    </AsyncContent>
  );
}
