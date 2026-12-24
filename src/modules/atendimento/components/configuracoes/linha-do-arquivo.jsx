/**
 * @file Linha de um arquivo da biblioteca (S2-D01): nome, tipo, "quando enviar", tamanho,
 * etiquetas e o menu "⋯" (abrir, editar, arquivar ou reativar, remover).
 */
import {
  Archive,
  ArchiveRestore,
  ExternalLink,
  FileText,
  Image,
  MoreHorizontal,
  Music,
  Pencil,
  Trash2,
} from 'lucide-react';

import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { formatarTamanho } from '../../inbox/lib/anexo';
import { rotuloDoTipo } from '../../lib/arquivos-enviaveis';
import { TEXTOS_ARQUIVOS as T } from '../../lib/arquivos-enviaveis-textos';

const ICONE_DO_TIPO = Object.freeze({ documento: FileText, imagem: Image, audio: Music });

/**
 * @param {{
 *   item: import('../../api/arquivos-enviaveis.api').ArquivoEnviavel,
 *   onAbrir: (item: object) => void,
 *   onEditar: (item: object) => void,
 *   onAlternarEstado: (item: object) => void,
 *   onRemover: (item: object) => void,
 * }} props
 */
export function LinhaDoArquivo({ item, onAbrir, onEditar, onAlternarEstado, onRemover }) {
  const Icone = ICONE_DO_TIPO[item.tipo] ?? FileText;
  const arquivado = item.estado === 'arquivado';

  return (
    <ItemRecolhivel as="li" data-arquivo={item.id} data-item-animado={item.id}>
      <div className="flex items-start gap-3 px-5 py-3.5">
        <Icone aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
            <span className="min-w-0 break-words">{item.nome}</span>
            <Badge variant="outline">{rotuloDoTipo(item.tipo)}</Badge>
            <Presenca as="span" className="inline-flex" deslocar={false} visivel={arquivado}>
              <Badge variant="outline">{T.arquivado}</Badge>
            </Presenca>
          </p>
          <p className="mt-0.5 text-sm break-words text-muted-foreground">
            <span className="sr-only">{T.quandoRotulo}: </span>
            {item.quandoEnviar}
          </p>
          <p className="mt-0.5 text-xs break-words text-muted-foreground">
            {formatarTamanho(item.tamanhoBytes)}
            {item.tags.length > 0 ? ` · ${item.tags.join(', ')}` : ''}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={T.acoes(item.nome)}
            className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
          >
            <MoreHorizontal aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44 ring-border">
            <DropdownMenuItem onClick={() => onAbrir(item)}>
              <ExternalLink aria-hidden="true" />
              {T.abrir}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onEditar(item)}>
              <Pencil aria-hidden="true" />
              {T.editar}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onAlternarEstado(item)}>
              {arquivado ? <ArchiveRestore aria-hidden="true" /> : <Archive aria-hidden="true" />}
              {arquivado ? T.reativar : T.arquivar}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onRemover(item)} variant="destructive">
              <Trash2 aria-hidden="true" />
              {T.remover}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </ItemRecolhivel>
  );
}
