/**
 * @file Escolha de um horário livre (S2-B08): os horários do recurso para o serviço, de sete em
 * sete dias, agrupados por dia no fuso do tenant. Botões que quebram linha (sem rolagem
 * horizontal), com `aria-pressed` e foco visível; um horário ocupado entre a consulta e a
 * confirmação volta como 409 e a tela pede outro.
 */
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { useHorariosLivres } from '../hooks/use-reservas';
import {
  agruparHorariosPorDia,
  formatarHora,
  janelaDeBusca,
  temSemanaSeguinte,
} from '../lib/agendamentos';
import { TEXTOS_AGENDAMENTOS as T } from '../lib/agendamentos-textos';

/**
 * @param {{
 *   recursoId: string,
 *   servicoId: string,
 *   valor: string,
 *   onChange: (inicio: string) => void,
 *   inicioAtual?: string | null,
 *   comecandoEm?: Date | null,
 * }} props  `valor`: o início escolhido (ISO); `inicioAtual`: o horário que a reserva já tem, na remarcação;
 *   `comecandoEm`: de onde a primeira semana parte (a tela da agenda abre na data que está vendo; padrão: agora)
 */
export function SeletorDeHorario({
  recursoId,
  servicoId,
  valor,
  onChange,
  inicioAtual = null,
  comecandoEm = null,
  preferido = null,
}) {
  const [semana, setSemana] = useState(0);
  // A base fica fixa enquanto a tela está aberta: a mesma chave de cache a cada renderização.
  const [base] = useState(() => comecandoEm ?? new Date());
  const { de, ate } = janelaDeBusca(semana, base);
  const consulta = useHorariosLivres({ recursoId, servicoId, de, ate });
  const horarios = (consulta.data?.horarios ?? []).filter((item) => item.inicio !== inicioAtual);
  const dias = agruparHorariosPorDia(horarios);
  const fuso = consulta.data?.fuso;
  // O horário clicado na agenda já vem marcado, uma vez só, se estiver entre os livres.
  const marcado = useRef(false);
  const doClique = preferido
    ? horarios.find((item) => Date.parse(item.inicio) === Date.parse(preferido))?.inicio
    : undefined;

  useEffect(() => {
    if (doClique && !marcado.current) {
      marcado.current = true;
      onChange(doClique);
    }
  }, [doClique, onChange]);

  let corpo;

  if (consulta.isPending) {
    corpo = <LoadingState label={T.dialogo.carregandoHorarios} />;
  } else if (consulta.error && !consulta.data) {
    corpo = (
      <div className="grid gap-2">
        <ApiErrorAlert error={consulta.error} title={T.dialogo.erroHorarios} />
        <Button
          className="w-fit"
          onClick={() => void consulta.refetch()}
          size="xs"
          type="button"
          variant="outline"
        >
          {T.tentarDeNovo}
        </Button>
      </div>
    );
  } else if (dias.length === 0) {
    corpo = (
      <div className="grid gap-0.5 rounded-lg border border-dashed border-border-strong/70 px-3 py-4 text-center text-sm">
        <p className="font-medium">{T.dialogo.semHorarios}</p>
        <p className="text-xs text-muted-foreground">{T.dialogo.semHorariosAjuda}</p>
      </div>
    );
  } else {
    corpo = (
      <ul className="grid gap-3">
        {dias.map((dia) => (
          <li key={dia.data} className="grid gap-1.5" data-dia={dia.data}>
            <p className="text-xs font-medium text-muted-foreground first-letter:uppercase">
              {dia.rotulo}
            </p>
            <ul className="flex flex-wrap gap-1.5">
              {dia.horarios.map((horario) => {
                const escolhido = horario.inicio === valor;

                return (
                  <li key={horario.inicio}>
                    <button
                      aria-label={`${dia.rotulo} às ${formatarHora(horario.inicio, fuso)}`}
                      aria-pressed={escolhido}
                      className={cn(
                        'inline-flex h-8 min-w-14 items-center justify-center rounded-md border px-2 text-xs font-medium tabular-nums transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                        escolhido
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-input bg-background hover:bg-accent',
                      )}
                      data-horario={horario.inicio}
                      onClick={() => onChange(horario.inicio)}
                      type="button"
                    >
                      {formatarHora(horario.inicio, fuso)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="flow-aparece grid gap-2" data-seletor-de-horario="">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{T.dialogo.horarios}</p>
        <div className="flex items-center gap-1">
          <Button
            aria-label={T.dialogo.semanaAnterior}
            disabled={semana === 0}
            onClick={() => setSemana((atual) => Math.max(0, atual - 1))}
            size="icon-sm"
            type="button"
            variant="outline"
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button
            aria-label={T.dialogo.semanaSeguinte}
            disabled={!temSemanaSeguinte(semana)}
            onClick={() => setSemana((atual) => atual + 1)}
            size="icon-sm"
            type="button"
            variant="outline"
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      </div>
      {/* A chave vem do que está desenhado: esqueleto, depois cada semana. */}
      <TrocaDeConteudo
        chave={consulta.isPending ? 'carregando' : dias.map((dia) => dia.data).join()}
        deslocar={false}
      >
        {corpo}
      </TrocaDeConteudo>
    </div>
  );
}
