/**
 * @file Tabela dos templates: nome, canal, categoria, selo de status com o motivo da Meta e ações.
 * No celular cada linha vira um cartão, com o "⋯" no canto.
 */
import { MoreHorizontal, Pencil, Send, Trash2 } from 'lucide-react';

import { ListaAnimada } from '@/components/motion/lista-animada';
import { TextoCortado } from '@/components/texto-cortado';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';

import { MODELO_TEMPLATES } from '../../lib/modelos-de-tabela';
import { CATEGORIAS_DO_TEMPLATE } from '../constants';
import { podeEditar, podeExcluir } from '../lib/templates';
import { TEXTOS_TEMPLATES as T } from '../lib/templates-textos';
import { SeloDoTemplate } from './selo-do-template';

const rotuloDaCategoria = (valor) =>
  CATEGORIAS_DO_TEMPLATE.find((categoria) => categoria.valor === valor)?.rotulo ?? valor;

export function TabelaTemplates({ templates, canais, onAbrir, onEnviar, onExcluir, ocupado }) {
  const nomes = new Map(canais.map((canal) => [canal.id, canal.nome]));

  return (
    <Card
      className="theme-data-table overflow-x-auto"
      data-tour="atendimento-templates-tabela"
      layout="plain"
    >
      <Table className="max-md:block" modelo={MODELO_TEMPLATES}>
        <TableColumnsHeader className="max-md:sr-only" modelo={MODELO_TEMPLATES} />
        <ListaAnimada
          as={TableBody}
          className="max-md:block"
          ordem={templates.map((template) => template.id)}
        >
          {templates.map((template) => (
            <TableRow
              className="max-md:relative max-md:flex max-md:flex-col max-md:items-start max-md:gap-2 max-md:p-3"
              data-item-animado={template.id}
              key={template.id}
            >
              <TableCell className="font-medium wrap-anywhere whitespace-normal max-md:w-full max-md:p-0 max-md:pr-12">
                <button
                  className="block max-w-full cursor-pointer rounded-sm text-left outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40"
                  onClick={() => onAbrir(template)}
                  type="button"
                >
                  <TextoCortado className="block md:truncate">{template.nome}</TextoCortado>
                </button>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <TextoCortado className="block truncate">
                  {nomes.get(template.canalId) ?? '—'}
                </TextoCortado>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {rotuloDaCategoria(template.categoria)}
              </TableCell>
              <TableCell className="max-md:w-full max-md:p-0 max-md:whitespace-normal">
                <SeloDoTemplate estado={template.estado} />
                {template.motivoRejeicao && (
                  <TextoCortado
                    as="p"
                    className="mt-1 text-xs wrap-anywhere text-muted-foreground md:truncate"
                  >
                    <span className="sr-only">{T.motivo}: </span>
                    {template.motivoRejeicao}
                  </TextoCortado>
                )}
              </TableCell>
              <TableCell className="text-right max-md:absolute max-md:top-2 max-md:right-2 max-md:p-0">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label={`Ações do template ${template.nome}`}
                    className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
                    disabled={ocupado}
                  >
                    <MoreHorizontal aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52 ring-border">
                    <DropdownMenuItem onClick={() => onAbrir(template)}>
                      <Pencil aria-hidden="true" />
                      {podeEditar(template) ? T.editar : T.ver}
                    </DropdownMenuItem>
                    {podeEditar(template) && (
                      <DropdownMenuItem onClick={() => onEnviar(template)}>
                        <Send aria-hidden="true" />
                        {T.enviar}
                      </DropdownMenuItem>
                    )}
                    {podeExcluir(template) && (
                      <DropdownMenuItem onClick={() => onExcluir(template)} variant="destructive">
                        <Trash2 aria-hidden="true" />
                        {T.excluir}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </ListaAnimada>
      </Table>
    </Card>
  );
}
