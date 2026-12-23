/**
 * @file Uma chave de liga e desliga com o rótulo e a explicação ao lado, das telas de Configurações.
 */
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

/**
 * @param {{
 *   id: string, rotulo: string, ajuda: string, ligado: boolean, desabilitado?: boolean,
 *   aoMudar: (ligado: boolean) => void,
 * }} props
 */
export function ChaveComAjuda({ id, rotulo, ajuda, ligado, desabilitado = false, aoMudar }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="grid min-w-0 gap-1">
        <Label htmlFor={id}>{rotulo}</Label>
        <p className="text-sm text-muted-foreground" id={`${id}-ajuda`}>
          {ajuda}
        </p>
      </div>
      <Switch
        aria-describedby={`${id}-ajuda`}
        checked={ligado}
        disabled={desabilitado}
        id={id}
        onCheckedChange={aoMudar}
      />
    </div>
  );
}
