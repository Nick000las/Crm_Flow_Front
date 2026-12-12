/**
 * @file Interruptor do modo observação (S2-A10): o bot não responde nem age, só registra na auditoria
 * o que faria. Mostra o aviso por extenso ao lado da chave.
 */
import { useId } from 'react';

import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

import { TEXTOS_AUTONOMIA as T } from '../../lib/autonomia-textos';

/**
 * @param {{ ligado: boolean, somenteLeitura?: boolean, onAlterar: (ligado: boolean) => void }} props
 */
export function ModoObservacao({ ligado, somenteLeitura = false, onAlterar }) {
  const id = useId();

  return (
    <Card className="flex items-start justify-between gap-4 p-5" layout="plain">
      <div className="grid min-w-0 gap-1">
        <Label htmlFor={id}>{T.observacaoTitulo}</Label>
        <p className="text-sm text-muted-foreground" id={`${id}-ajuda`}>
          {T.observacaoAjuda}
        </p>
      </div>
      <Switch
        aria-describedby={`${id}-ajuda`}
        checked={ligado}
        disabled={somenteLeitura}
        id={id}
        onCheckedChange={onAlterar}
      />
    </Card>
  );
}
