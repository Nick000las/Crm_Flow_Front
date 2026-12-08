/**
 * @file Rodapé de gravação dos blocos da seção Horário: erro do servidor, estado do rascunho e
 * botões de descartar e salvar. Fica preso ao fim da tela enquanto houver alteração.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { TEXTOS_HORARIO as T } from '../../lib/horario-textos';

/**
 * @param {{
 *   sujo: boolean,
 *   salvando: boolean,
 *   erro: import('@/services/api-error').ApiError | null,
 *   rotuloSalvar: string,
 *   rotuloDescartar: string,
 *   onDescartar: () => void,
 * }} props
 */
export function RodapeDoHorario({
  sujo,
  salvando,
  erro,
  rotuloSalvar,
  rotuloDescartar,
  onDescartar,
}) {
  // 400 do back vem com o campo; o texto do campo diz o que corrigir.
  const erroDoCampo = Object.values(erro?.fields ?? {}).flat()[0];

  return (
    <>
      {erro && (
        <div className="px-5 pb-3">
          {erroDoCampo ? <FieldError message={erroDoCampo} /> : <ApiErrorAlert error={erro} />}
        </div>
      )}

      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 transition-colors',
          sujo ? 'border-warning/40 bg-warning/5' : 'border-border bg-surface/60',
        )}
      >
        <p
          className="flex items-center gap-2 text-xs font-medium text-muted-foreground"
          role="status"
        >
          <span
            aria-hidden="true"
            className={cn('size-2 rounded-full', sujo ? 'bg-warning' : 'bg-muted-foreground/40')}
          />
          {sujo ? T.alteracoesNaoSalvas : T.semAlteracoes}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            disabled={!sujo || salvando}
            onClick={onDescartar}
            size="sm"
            type="button"
            variant="outline"
          >
            {rotuloDescartar}
          </Button>
          <Button
            disabled={!sujo || salvando}
            loading={salvando}
            loadingText={T.salvando}
            size="sm"
            type="submit"
          >
            {rotuloSalvar}
          </Button>
        </div>
      </div>
    </>
  );
}
