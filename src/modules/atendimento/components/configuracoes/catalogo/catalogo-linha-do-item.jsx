/**
 * @file Cartão de um item do catálogo (S2-AJ02): nome, tipo, situação, preço (com o preço especial
 * vigente, agendado ou encerrado), composição em uma linha, prazo e o menu "⋯" para quem edita.
 * É uma lista de cartões: no celular não há tabela nem rolagem horizontal.
 */
import { Archive, ArchiveRestore, MoreHorizontal, Pencil } from 'lucide-react';

import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import {
  dataEmTexto,
  formatarReais,
  resumoDaComposicao,
  situacaoDoPrecoEspecial,
  textoDoPrazo,
  textoDoPreco,
} from '../../../lib/catalogo';
import { TEXTOS_CATALOGO as T } from '../../../lib/catalogo-textos';

/** "R$ 40,00 de 01/12/2026 a 31/12/2026" */
function periodoDoEspecial(especial) {
  const inicio = dataEmTexto(especial.inicio);
  const fim = dataEmTexto(especial.fim);
  const periodo = [inicio && `de ${inicio}`, fim && `até ${fim}`].filter(Boolean).join(' ');

  return `${formatarReais(especial.centavos)}${periodo ? ` ${periodo}` : ''}`;
}

function PrecoDoItem({ item }) {
  const situacao = situacaoDoPrecoEspecial(item.precoEspecial);
  const vigente = situacao === 'vigente' && item.precoVigente?.especial !== false;

  return (
    <div className="grid min-w-0 gap-0.5 text-sm">
      {vigente ? (
        <>
          <p className="flex flex-wrap items-baseline gap-x-2 font-medium text-foreground">
            <span>{formatarReais(item.precoEspecial.centavos)}</span>
            <s className="text-xs font-normal text-muted-foreground">
              <span className="sr-only">{T.precoNormal}: </span>
              {textoDoPreco(item)}
            </s>
          </p>
          <p className="text-xs text-primary">{T.precoEspecialVigente}</p>
        </>
      ) : (
        <p className="font-medium text-foreground">{textoDoPreco(item)}</p>
      )}
      {item.precoEspecial && !vigente && (
        <p className="text-xs break-words text-muted-foreground">
          {situacao === 'agendado' ? T.precoEspecialAgendado : T.precoEspecialEncerrado}:{' '}
          {periodoDoEspecial(item.precoEspecial)}
        </p>
      )}
    </div>
  );
}

/**
 * @param {{
 *   item: import('../../../api/catalogo.api').ItemDoCatalogo,
 *   podeEditar: boolean,
 *   onEditar: (item: object) => void,
 *   onArquivar: (item: object) => void,
 *   onDesarquivar: (item: object) => void,
 * }} props
 */
export function CatalogoLinhaDoItem({ item, podeEditar, onEditar, onArquivar, onDesarquivar }) {
  const resumo = resumoDaComposicao(item.composicao);
  const prazo = textoDoPrazo(item.prazo);

  return (
    <ItemRecolhivel as="li" data-item-animado={item.id} data-item-catalogo={item.id}>
      <div className="pb-2.5">
        <div className="surface-subtle flex min-w-0 items-start gap-3 p-3.5">
          <div className="grid min-w-0 flex-1 gap-1.5">
            <p className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-medium text-foreground">
              <span className="min-w-0 break-words">{item.nome}</span>
              <Badge variant="outline">{T.tipos[item.tipo] ?? item.tipo}</Badge>
              {item.arquivado ? (
                <Badge variant="outline">{T.arquivado}</Badge>
              ) : (
                !item.ativo && <Badge variant="outline">{T.inativo}</Badge>
              )}
            </p>
            <p className="text-xs break-words text-muted-foreground">
              {[item.codigo, item.categoria].filter(Boolean).join(' · ') || T.semCodigo}
            </p>
            {item.descricaoCurta && (
              <p className="text-xs break-words text-muted-foreground">{item.descricaoCurta}</p>
            )}
            <PrecoDoItem item={item} />
            {resumo && (
              <p className="text-xs break-words text-muted-foreground">
                <span className="font-medium">{T.composicaoRotulo}:</span> {resumo}
              </p>
            )}
            {prazo && (
              <p className="text-xs break-words text-muted-foreground">
                <span className="font-medium">{T.prazoRotulo}:</span> {prazo}
              </p>
            )}
          </div>
          {podeEditar && (
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={T.acoes(item.nome)}
                className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
              >
                <MoreHorizontal aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44 ring-border">
                {!item.arquivado && (
                  <DropdownMenuItem onClick={() => onEditar(item)}>
                    <Pencil aria-hidden="true" />
                    {T.editar}
                  </DropdownMenuItem>
                )}
                {item.arquivado ? (
                  <DropdownMenuItem onClick={() => onDesarquivar(item)}>
                    <ArchiveRestore aria-hidden="true" />
                    {T.desarquivar}
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onClick={() => onArquivar(item)}>
                    <Archive aria-hidden="true" />
                    {T.arquivar}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </ItemRecolhivel>
  );
}
