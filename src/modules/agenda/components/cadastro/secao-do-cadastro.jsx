/**
 * @file Peças compartilhadas das abas do cadastro da agenda (S3-A01): cabeçalho da seção, linha de
 * lista com ações (dentro de `PresencaDeItens`), erro de carga com "tentar de novo" e a escolha de recurso por select.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { ItemPresente } from '@/components/motion/presenca';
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
 * Uma linha de lista: conteúdo à esquerda e ações à direita (embaixo no celular).
 *
 * @param {{ children: import('react').ReactNode, acoes?: import('react').ReactNode,
 *   inativo?: boolean, className?: string, id?: string, ref?: import('react').Ref<HTMLLIElement> }} props
 *   `id`: a chave do item na `ListaAnimada`
 */
export function LinhaDoCadastro({ children, acoes, inativo = false, className, id, ref }) {
  return (
    <ItemPresente
      as="li"
      className={cn(
        'flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between',
        inativo && 'bg-muted/40',
        className,
      )}
      data-inativo={inativo || undefined}
      data-item-animado={id}
      ref={ref}
    >
      <div className="min-w-0 flex-1">{children}</div>
      {acoes && <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">{acoes}</div>}
    </ItemPresente>
  );
}
