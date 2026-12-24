/**
 * @file Um liga e desliga com a explicação embaixo, para os formulários das assinaturas.
 */
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

/** @param {{ id: string, rotulo: string, ajuda: string, erro?: string | null, disabled?: boolean, checked: boolean, onChange: (ligado: boolean) => void }} props */
export function OpcaoComAjuda({ id, rotulo, ajuda, erro, disabled = false, checked, onChange }) {
  return (
    <div className="flex items-start gap-2">
      <Switch
        aria-describedby={`${id}-ajuda`}
        checked={checked}
        disabled={disabled}
        id={id}
        onCheckedChange={onChange}
      />
      <div className="grid gap-0.5">
        <Label htmlFor={id}>{rotulo}</Label>
        <p className="text-xs text-muted-foreground" id={`${id}-ajuda`}>
          {ajuda}
        </p>
        {erro && <p className="text-sm text-destructive">{erro}</p>}
      </div>
    </div>
  );
}
