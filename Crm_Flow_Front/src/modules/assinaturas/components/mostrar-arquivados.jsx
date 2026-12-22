/**
 * @file Chave "Mostrar arquivados" das listas de planos, add-ons e cupons.
 */
import { Switch } from '@/components/ui/switch';

/** @param {{ ligado: boolean, onMudar: (ligado: boolean) => void }} props */
export function MostrarArquivados({ ligado, onMudar }) {
  return (
    <div className="mb-3 flex justify-end">
      <label className="flex items-center gap-2 text-sm" htmlFor="mostrar-arquivados">
        <Switch checked={ligado} id="mostrar-arquivados" onCheckedChange={onMudar} />
        Mostrar arquivados
      </label>
    </div>
  );
}
