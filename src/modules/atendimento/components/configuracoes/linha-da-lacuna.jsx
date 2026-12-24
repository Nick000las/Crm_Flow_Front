/**
 * @file Uma pergunta sem resposta (S2-C06): a pergunta representativa (já sem dado pessoal), os
 * números, o botão Responder e o menu com as outras saídas. O texto do cliente é mostrado como texto puro.
 */
import { CheckCheck, EyeOff, FilePlus2, MoreHorizontal, Reply, Undo2 } from 'lucide-react';

import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { ACOES_DA_LACUNA } from '../../api/lacunas.api';
import { detalhesDaLacuna } from '../../lib/lacunas';
import { TEXTOS_LACUNAS as T } from '../../lib/lacunas-textos';

/**
 * @param {{
 *   item: import('../../api/lacunas.api').LacunaDaBase,
 *   ocupada: boolean,
 *   faqCheia: boolean,
 *   onAdicionar: (item: object) => void,
 *   onDecidir: (item: object, acao: string) => void,
 *   onDocumento: (item: object) => void,
 * }} props
 */
export function LinhaDaLacuna({ item, ocupada, faqCheia, onAdicionar, onDecidir, onDocumento }) {
  const detalhes = detalhesDaLacuna(item);

  return (
    <ItemRecolhivel as="li" data-item-animado={item.id}>
      <div className="flex flex-col gap-2.5 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid min-w-0 gap-1">
          <p className="text-sm font-medium break-words text-foreground">
            <span className="sr-only">Pergunta: </span>
            {item.pergunta}
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            {detalhes.join(' · ')}
            {item.reaberta && item.situacao === 'aberta' && (
              <Badge variant="warning">{T.reaberta}</Badge>
            )}
          </p>
        </div>

        {item.situacao === 'aberta' ? (
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              aria-label={T.adicionarDe(item.pergunta)}
              disabled={ocupada || faqCheia}
              onClick={() => onAdicionar(item)}
              size="sm"
              title={T.adicionarAjuda}
              type="button"
              variant="outline"
            >
              <Reply aria-hidden="true" data-icon="inline-start" />
              {T.adicionar}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={T.maisAcoes(item.pergunta)}
                className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
                disabled={ocupada}
              >
                <MoreHorizontal aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 ring-border">
                <DropdownMenuItem onClick={() => onDecidir(item, ACOES_DA_LACUNA.RESOLVER)}>
                  <CheckCheck aria-hidden="true" />
                  {T.resolver}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDecidir(item, ACOES_DA_LACUNA.IGNORAR)}>
                  <EyeOff aria-hidden="true" />
                  {T.ignorar}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDocumento(item)}>
                  <FilePlus2 aria-hidden="true" />
                  {T.documento.botao}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : (
          <Button
            aria-label={T.reabrirDe(item.pergunta)}
            className="w-fit shrink-0"
            disabled={ocupada}
            onClick={() => onDecidir(item, ACOES_DA_LACUNA.REABRIR)}
            size="sm"
            type="button"
            variant="outline"
          >
            <Undo2 aria-hidden="true" data-icon="inline-start" />
            {T.reabrir}
          </Button>
        )}
      </div>
    </ItemRecolhivel>
  );
}
