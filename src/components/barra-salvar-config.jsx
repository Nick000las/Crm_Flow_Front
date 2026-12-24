/**
 * @file Barra padronizada de salvamento das seções de rascunho nas Configurações do CRM.
 * Quando há alterações pendentes, fixa-se na base da viewport (`sticky`) com aviso claro e ações
 * de "Descartar" e "Salvar".
 */
import { Surge } from '@/components/motion/surge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * Rodapé de salvamento de rascunho nas Configurações do CRM.
 *
 * @param {{
 *   mudou: boolean,
 *   salvando: boolean,
 *   desabilitado?: boolean,
 *   onDescartar: () => void,
 *   rotuloSalvar?: string,
 *   rotuloSalvando?: string,
 *   ajuda?: string | null,
 *   onSalvar?: () => void,
 * }} props `onSalvar`: barra fora de um `Form` (senão o botão envia o formulário)
 */
export function BarraSalvarConfig({
  mudou,
  salvando,
  desabilitado = false,
  onDescartar,
  rotuloSalvar = 'Salvar',
  rotuloSalvando = 'Salvando…',
  ajuda = null,
  onSalvar,
}) {
  const travado = salvando || desabilitado;

  return (
    <div
      className={cn(
        'flex flex-col gap-2 transition-colors',
        mudou
          ? 'flow-entra sticky bottom-3 z-10 rounded-xl border border-warning/40 bg-card/95 px-4 py-3 shadow-md backdrop-blur supports-[backdrop-filter]:bg-card/85'
          : // Mesma altura da outra: a página não pula quando a barra passa a flutuar.
            'border border-transparent border-t-border py-3',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          className="flex items-center gap-2 text-xs font-medium text-muted-foreground"
          role="status"
        >
          <span
            aria-hidden="true"
            className={cn('size-2 rounded-full', mudou ? 'bg-warning' : 'bg-muted-foreground/40')}
          />
          {mudou ? 'Você tem alterações não salvas' : 'Nenhuma alteração pendente'}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            disabled={!mudou || travado}
            onClick={onDescartar}
            type="button"
            variant="outline"
          >
            Descartar
          </Button>
          <Button
            aria-busy={salvando}
            disabled={!mudou || travado}
            loading={salvando}
            loadingText={rotuloSalvando}
            onClick={onSalvar}
            type={onSalvar ? 'button' : 'submit'}
          >
            {rotuloSalvar}
          </Button>
        </div>
      </div>

      <Surge gap={2} visivel={Boolean(ajuda)}>
        <p className="text-xs text-muted-foreground">{ajuda}</p>
      </Surge>
    </div>
  );
}
