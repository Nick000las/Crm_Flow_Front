/**
 * @file Uma atividade: checkbox de concluir/reabrir, tipo, título, notas, quando e quem
 * registrou.
 */
import { Pencil, Trash2 } from 'lucide-react';

import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

import { estaAtrasada, estaConcluida, opcaoDoTipo } from '../../lib/atividades';
import { formatarInstante } from '../../lib/formatadores';
import { BotaoIcone } from '../botao-icone';
import { MarcaAssistente } from '../marca-assistente';
import { OpcaoBadge } from '../opcao-badge';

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
 *   tipos: import('../../lib/opcoes').Opcao[] | undefined,
 *   ocupado: boolean,
 *   onAlternar: (concluida: boolean) => void,
 *   onEditar: () => void,
 *   onExcluir: () => void,
 * }} props
 */
export function ItemAtividade({ atividade, tipos, ocupado, onAlternar, onEditar, onExcluir }) {
  const concluida = estaConcluida(atividade);
  const id = `atividade-${atividade.id}`;

  return (
    <ItemRecolhivel as="li" data-item-animado={atividade.id}>
      {/* Editar muda as notas e a data: a linha cresce ou encolhe aos poucos. */}
      <AlturaNaTroca
        chave={`${atividade.titulo} ${atividade.notas} ${atividade.agendadaPara} ${atividade.concluidaEm}`}
        className="flex gap-3 py-3"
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
        </div>

        <div className="flex shrink-0 items-start">
          <BotaoIcone icone={Pencil} onClick={onEditar} rotulo={`Editar ${atividade.titulo}`} />
          <BotaoIcone icone={Trash2} onClick={onExcluir} rotulo={`Remover ${atividade.titulo}`} />
        </div>
      </AlturaNaTroca>
    </ItemRecolhivel>
  );
}
