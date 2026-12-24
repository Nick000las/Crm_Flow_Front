/**
 * @file Confirmação de uma ação nas telas de configuração: abre e fecha o espaço dela.
 */
import { Surge } from '@/components/motion/surge';

/**
 * A região `status` fica sempre montada, para o texto ser anunciado; a margem cancela o `gap-4` do
 * pai enquanto ela está vazia.
 *
 * @param {{ mensagem: string | null }} props
 */
export function AvisoDaSecao({ mensagem }) {
  return (
    <div className="-mt-4 min-w-0" role="status">
      <Surge gap={0} visivel={Boolean(mensagem)}>
        <p className="mt-4 rounded-lg border border-border bg-surface px-3 py-2 text-sm">
          {mensagem}
        </p>
      </Surge>
    </div>
  );
}
