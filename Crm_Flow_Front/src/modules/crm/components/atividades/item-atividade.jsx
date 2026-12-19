/**
 * @file Uma atividade: checkbox de concluir/reabrir, tipo, título, notas, quando e quem
 * registrou. Tarefa com data mostra os lembretes por e-mail (Negócio M6.2) ao expandir.
 */
import { useEffect, useRef } from 'react';
import { BellRing, ChevronDown, Pencil, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

import { estaAtrasada, estaConcluida, opcaoDoTipo } from '../../lib/atividades';
import { formatarInstante } from '../../lib/formatadores';
import { BotaoIcone } from '../botao-icone';
import { MarcaAssistente } from '../marca-assistente';
import { OpcaoBadge } from '../opcao-badge';
import { EnviosDoLembrete } from './envios-do-lembrete';

const DADO = 'text-xs tabular-nums';

/** Quando: a conclusão, se concluída; senão, a agenda (com "atrasada"). */
function Quando({ atividade }) {
  if (estaConcluida(atividade)) {
    return <span className={DADO}>Concluída em {formatarInstante(atividade.concluidaEm)}</span>;
  }

  if (!atividade.agendadaPara) {
    return <span>Sem data</span>;
  }

  const atrasada = estaAtrasada(atividade);

  return (
    <span className={cn(DADO, atrasada && 'text-destructive')}>
      {atrasada ? 'Atrasada · ' : ''}
      {formatarInstante(atividade.agendadaPara)}
    </span>
  );
}

/**
 * Uma atividade: checkbox de concluir/reabrir, tipo, título, notas, quando
 * e quem registrou.
 *
 * @param {{
 *   atividade: import('../../api/atividades.api').Atividade,
 *   leadId: string,
 *   tipos: import('../../lib/opcoes').Opcao[] | undefined,
 *   ocupado: boolean,
 *   expandida?: boolean,
 *   destacada?: boolean,
 *   onAlternar: (concluida: boolean) => void,
 *   onEditar: () => void,
 *   onExcluir: () => void,
 *   onExpandir?: (aberta: boolean) => void,
 * }} props `destacada`: veio do sino (lembrete que falhou): rola até ela e marca
 */
export function ItemAtividade({
  atividade,
  leadId,
  tipos,
  ocupado,
  expandida = false,
  destacada = false,
  onAlternar,
  onEditar,
  onExcluir,
  onExpandir,
}) {
  const concluida = estaConcluida(atividade);
  const id = `atividade-${atividade.id}`;
  const idEnvios = `${id}-lembretes`;
  const itemRef = useRef(null);
  // Lembrete só existe para tarefa com data.
  const comLembretes = Boolean(atividade.agendadaPara) && Boolean(onExpandir);

  useEffect(() => {
    if (destacada) {
      itemRef.current?.scrollIntoView({ block: 'center' });
    }
  }, [destacada]);

  return (
    <li
      className={cn(
        'flex gap-3 py-3',
        destacada && '-mx-2 rounded-lg px-2 ring-2 ring-primary/40 ring-inset',
      )}
      ref={itemRef}
    >
      <Checkbox
        aria-busy={ocupado}
        aria-label={`${concluida ? 'Reabrir' : 'Concluir'} ${atividade.titulo}`}
        checked={concluida}
        className="mt-0.5"
        disabled={ocupado}
        id={id}
        onCheckedChange={(marcado) => onAlternar(Boolean(marcado))}
      />

      <div className="grid min-w-0 flex-1 gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <OpcaoBadge opcao={opcaoDoTipo(tipos, atividade.tipo)} />
          <p
            className={cn(
              'min-w-0 break-words text-sm font-medium',
              concluida && 'text-muted-foreground line-through',
            )}
          >
            {atividade.titulo}
          </p>
        </div>
        {atividade.notas && (
          <p className="text-sm break-words whitespace-pre-line">{atividade.notas}</p>
        )}
        <p className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
          <Quando atividade={atividade} />
          <span>
            · <MarcaAssistente autor={atividade.autor} /> {atividade.autor?.nome ?? 'Sistema'}
          </span>
        </p>
        {comLembretes && (
          <Button
            aria-controls={expandida ? idEnvios : undefined}
            aria-expanded={expandida}
            className="w-fit gap-1.5 px-1 text-xs text-muted-foreground"
            onClick={() => onExpandir(!expandida)}
            size="xs"
            type="button"
            variant="ghost"
          >
            <BellRing aria-hidden="true" className="size-3.5" />
            Lembretes
            <span className="sr-only"> de {atividade.titulo}</span>
            <ChevronDown
              aria-hidden="true"
              className={cn('size-3.5 transition-transform', expandida && 'rotate-180')}
            />
          </Button>
        )}
        {comLembretes && expandida && (
          <EnviosDoLembrete atividadeId={atividade.id} id={idEnvios} leadId={leadId} />
        )}
      </div>

      <div className="flex shrink-0 items-start">
        <BotaoIcone icone={Pencil} onClick={onEditar} rotulo={`Editar ${atividade.titulo}`} />
        <BotaoIcone icone={Trash2} onClick={onExcluir} rotulo={`Remover ${atividade.titulo}`} />
      </div>
    </li>
  );
}
