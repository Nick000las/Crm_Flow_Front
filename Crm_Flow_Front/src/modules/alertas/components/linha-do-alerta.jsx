/**
 * @file Uma linha da lista de alertas (Negócio M8.3): o que avisa, para quem e por onde, com ligar,
 * editar e excluir. O alerta padrão não tem excluir, só desligar.
 */
import { Pencil, Trash2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { BotaoIcone } from '@/modules/crm/components/botao-icone';

import {
  rotuloDaPrioridade,
  rotuloDoDestinatario,
  rotuloDosCanais,
  tituloDoAlerta,
} from '../lib/alertas';

const VARIANTE_DA_PRIORIDADE = Object.freeze({ urgente: 'destructive', normal: 'info' });

/**
 * @param {{
 *   alerta: import('../api/alertas.api').Alerta,
 *   tipo: import('../api/alertas.api').TipoDeAlerta | undefined,
 *   podeEditar: boolean,
 *   ocupado: boolean,
 *   onAlternar: (ativo: boolean) => void,
 *   onEditar: () => void,
 *   onExcluir: () => void,
 * }} props
 */
export function LinhaDoAlerta({
  alerta,
  tipo,
  podeEditar,
  ocupado,
  onAlternar,
  onEditar,
  onExcluir,
}) {
  const idSwitch = `alerta-${alerta.id}-ativo`;
  const titulo = tituloDoAlerta(alerta, tipo);

  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="grid min-w-0 flex-1 basis-56 gap-1">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
          <span className="min-w-0 break-words">{titulo}</span>
          <Badge variant={VARIANTE_DA_PRIORIDADE[alerta.prioridade] ?? 'outline'}>
            {rotuloDaPrioridade(alerta.prioridade)}
          </Badge>
          {alerta.padrao && <Badge variant="outline">Padrão</Badge>}
        </p>
        <p className="text-xs text-muted-foreground">
          {rotuloDoDestinatario(alerta.destinatario)} · {rotuloDosCanais(alerta.canais)}
        </p>
      </div>
      <label className="flex items-center gap-2 text-xs text-muted-foreground" htmlFor={idSwitch}>
        <Switch
          aria-busy={ocupado}
          checked={alerta.ativo}
          disabled={!podeEditar || ocupado}
          id={idSwitch}
          onCheckedChange={onAlternar}
        />
        {alerta.ativo ? 'Ligado' : 'Desligado'}
        <span className="sr-only"> {titulo}</span>
      </label>
      {podeEditar && (
        <div className="flex shrink-0">
          <BotaoIcone icone={Pencil} onClick={onEditar} rotulo={`Editar ${titulo}`} />
          {!alerta.padrao && (
            <BotaoIcone icone={Trash2} onClick={onExcluir} rotulo={`Excluir ${titulo}`} />
          )}
        </div>
      )}
    </li>
  );
}
