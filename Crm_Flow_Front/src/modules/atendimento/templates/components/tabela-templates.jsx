/**
 * @file Tabela dos templates: nome, canal, categoria, selo de status com o motivo da Meta e ações.
 * No celular cada linha vira um cartão, com o "⋯" no canto.
 */
import { MoreHorizontal, Pencil, Send, Trash2 } from 'lucide-react';

import { ListaAnimada } from '@/components/motion/lista-animada';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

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
      <Table className="max-md:block">
        <TableHeader className="max-md:sr-only">
          <TableRow>
            <TableHead scope="col">{T.colunaNome}</TableHead>
            <TableHead className="hidden md:table-cell" scope="col">
              {T.colunaCanal}
            </TableHead>
            <TableHead className="hidden md:table-cell" scope="col">
              {T.colunaCategoria}
            </TableHead>
            <TableHead scope="col">{T.colunaStatus}</TableHead>
            <TableHead className="w-12 text-right" scope="col">
              <span className="sr-only">{T.colunaAcoes}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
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
                  className="cursor-pointer rounded-sm text-left outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40"
                  onClick={() => onAbrir(template)}
                  type="button"
                >
                  {template.nome}
                </button>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {nomes.get(template.canalId) ?? '—'}
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {rotuloDaCategoria(template.categoria)}
              </TableCell>
              <TableCell className="max-md:w-full max-md:p-0 max-md:whitespace-normal">
                <SeloDoTemplate estado={template.estado} />
                {template.motivoRejeicao && (
                  <p className="mt-1 max-w-xs text-xs wrap-anywhere whitespace-normal text-muted-foreground">
                    <span className="sr-only">{T.motivo}: </span>
                    {template.motivoRejeicao}
                  </p>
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
