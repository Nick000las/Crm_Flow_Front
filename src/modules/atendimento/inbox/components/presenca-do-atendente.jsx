/**
 * @file Controle "Disponível/Ausente" de quem atende (S3-C01): aparece no cabeçalho do inbox só
 * com o roteamento ligado pelo dono e para quem recebe conversa (DONO e OPERADOR). Mostra a carga
 * (conversas abertas e o limite) e avisa quando a empresa está fora do horário de atendimento.
 */
import { useId } from 'react';

import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

import { useDefinirMinhaPresenca, useMinhaPresenca } from '../../hooks/use-equipes';
import { estadoDaPresenca, ESTADOS_DA_PRESENCA } from '../../lib/equipes';
import { TEXTOS_PRESENCA as T } from '../../lib/equipes-textos';

const AJUDA = Object.freeze({
  [ESTADOS_DA_PRESENCA.DISPONIVEL]: T.disponivelAjuda,
  [ESTADOS_DA_PRESENCA.AUSENTE]: T.ausenteAjuda,
  [ESTADOS_DA_PRESENCA.FORA_DO_HORARIO]: T.foraDoHorario,
});

export function PresencaDoAtendente() {
  const id = useId();
  const { data } = useMinhaPresenca();
  const gravar = useDefinirMinhaPresenca();

  if (!data?.roteamentoAtivo || !data.podeMarcar) {
    return null;
  }

  const estado = estadoDaPresenca(data);
  const disponivel = gravar.isPending ? gravar.variables : data.disponivel;

  return (
    <div
      className="flow-aparece flex items-center gap-2 text-xs"
      data-presenca={estado}
      role="group"
      aria-label={T.rotulo}
    >
      <label className="flex cursor-pointer items-center gap-2 font-medium text-foreground">
        <Switch
          aria-describedby={`${id}-ajuda`}
          checked={disponivel}
          disabled={gravar.isPending}
          onCheckedChange={(ligado) => gravar.mutate(ligado)}
          size="sm"
        />
        <span
          className={cn(
            'inline-flex items-center gap-1.5',
            estado === ESTADOS_DA_PRESENCA.DISPONIVEL ? 'text-foreground' : 'text-muted-foreground',
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              'size-2 rounded-full',
              estado === ESTADOS_DA_PRESENCA.DISPONIVEL ? 'bg-success' : 'bg-muted-foreground/50',
            )}
          />
          {disponivel ? T.disponivel : T.ausente}
        </span>
      </label>
      <span className="hidden text-muted-foreground tabular-nums sm:inline">
        {T.carga(data.abertas, data.limite)}
      </span>
      <span className="sr-only" id={`${id}-ajuda`}>
        {AJUDA[estado]}
      </span>
      {estado === ESTADOS_DA_PRESENCA.FORA_DO_HORARIO && (
        <span className="flow-aparece text-muted-foreground" role="note">
          {T.foraDoHorario}
        </span>
      )}
      {gravar.error && (
        <span className="flow-aparece text-destructive" role="alert">
          {T.erroSalvar}
        </span>
      )}
    </div>
  );
}
