/**
 * @file Peças compartilhadas das abas do cadastro da agenda (S3-A01): cabeçalho da seção, linha de
 * lista com ações e erro de carga com "tentar de novo".
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { TEXTOS_CADASTRO as T } from '../../lib/cadastro-textos';

/**
 * @param {{ titulo: string, descricao?: string, acao?: import('react').ReactNode }} props
 */
export function CabecalhoDaSecao({ titulo, descricao, acao }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-base font-semibold tracking-tight">{titulo}</h2>
        {descricao && <p className="mt-0.5 text-sm text-muted-foreground">{descricao}</p>}
      </div>
      {acao && <div className="shrink-0">{acao}</div>}
    </div>
  );
}

/**
 * @param {{ erro: unknown, titulo: string, onTentar: () => void }} props
 */
export function ErroDaSecao({ erro, titulo, onTentar }) {
  return (
    <div className="grid gap-2">
      <ApiErrorAlert error={erro} title={titulo} />
      <Button className="w-fit" onClick={onTentar} size="sm" type="button" variant="outline">
        {T.tentarDeNovo}
      </Button>
    </div>
  );
}

/**
 * A lista das `LinhaDoCadastro`.
 *
 * @param {{ ordem: string[], children: import('react').ReactNode }} props
 */
export function ListaDoCadastro(props) {
  return <ListaQueAbre className="-mb-2" {...props} />;
}

/**
 * Uma linha de lista: conteúdo à esquerda e ações à direita (embaixo no celular).
 *
 * @param {{ children: import('react').ReactNode, acoes?: import('react').ReactNode,
 *   inativo?: boolean, id?: string }} props `id`: a chave do item na `ListaDoCadastro`
 */
export function LinhaDoCadastro({ children, acoes, inativo = false, id }) {
  return (
    <ItemRecolhivel as="li" data-inativo={inativo || undefined} data-item-animado={id}>
      <div className="pb-2">
        <div
          className={cn(
            'flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between',
            inativo && 'bg-muted/40',
          )}
        >
          <div className="min-w-0 flex-1">{children}</div>
          {acoes && (
            <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">{acoes}</div>
          )}
        </div>
      </div>
    </ItemRecolhivel>
  );
}
