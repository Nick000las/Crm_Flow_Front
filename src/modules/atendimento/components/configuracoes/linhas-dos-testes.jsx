/**
 * @file As linhas da aba "Testes salvos": cada teste ocupa uma linha curta, com o último resultado, a
 * chave "roda ou não" e, nos testes do dono, o menu com Editar e Excluir. Os do sistema não têm menu.
 */
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';

import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';

import { perguntaDoCaso, resumoDoEsperado } from '../../lib/testes-do-bot';
import { TEXTOS_TESTES as T } from '../../lib/testes-do-bot-textos';

/** @param {{ passou: boolean | undefined }} props sem resultado, nada aparece. */
function SeloDoResultado({ passou }) {
  return (
    <Presenca as="span" className="inline-flex" deslocar={false} visivel={passou !== undefined}>
      <Badge variant={passou ? 'success' : 'destructive'}>
        {passou ? T.aprovado : T.reprovado}
      </Badge>
    </Presenca>
  );
}

function LinhaDoTeste({
  caso,
  selo,
  detalhe,
  passou,
  rotuloDaChave,
  ocupado,
  aoAlternar,
  children,
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 border-t border-border/70 py-2.5">
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
          <span className="min-w-0 wrap-anywhere">{caso.titulo}</span>
          {selo && <Badge variant="outline">{selo}</Badge>}
          <SeloDoResultado passou={passou} />
          <Presenca as="span" className="inline-flex" deslocar={false} visivel={!caso.ativo}>
            <Badge variant="outline">{T.inativo}</Badge>
          </Presenca>
        </p>
        <TextoCortado as="p" className="truncate text-xs text-muted-foreground">
          {detalhe}
        </TextoCortado>
      </div>
      <Switch
        aria-label={rotuloDaChave}
        checked={caso.ativo}
        disabled={ocupado}
        onCheckedChange={(ativo) => aoAlternar(caso, ativo)}
      />
      {children}
    </div>
  );
}

/**
 * @param {{ casos: object[], titulos: { nome: string, titulo?: string }[],
 *   resultados: Map<string, boolean>, ocupado: boolean, aoAlternar: (caso: object, ativo: boolean) => void,
 *   aoEditar: (caso: object) => void, aoApagar: (caso: object) => void }} props
 */
export function TestesDoDono({
  casos,
  titulos,
  resultados,
  ocupado,
  aoAlternar,
  aoEditar,
  aoApagar,
}) {
  return (
    <ListaQueAbre aria-label={T.casosTitulo} ordem={casos.map((caso) => caso.id)}>
      {casos.map((caso) => (
        <ItemRecolhivel as="li" data-item-animado={caso.id} key={caso.id}>
          <LinhaDoTeste
            aoAlternar={aoAlternar}
            caso={caso}
            detalhe={[
              `“${perguntaDoCaso(caso.mensagens)}”`,
              ...resumoDoEsperado(caso.esperado, titulos),
            ].join(' · ')}
            ocupado={ocupado}
            passou={resultados.get(caso.id)}
            rotuloDaChave={T.ativarCaso(caso.titulo)}
          >
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={T.acoesDoCaso(caso.titulo)}
                className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
              >
                <MoreHorizontal aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40 ring-border">
                <DropdownMenuItem onClick={() => aoEditar(caso)}>
                  <Pencil aria-hidden="true" />
                  {T.editar}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => aoApagar(caso)} variant="destructive">
                  <Trash2 aria-hidden="true" />
                  {T.apagar}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </LinhaDoTeste>
        </ItemRecolhivel>
      ))}
    </ListaQueAbre>
  );
}

/**
 * Os testes prontos do sistema: o dono pode desligar um para a empresa (com confirmação, feita pela
 * seção); religar é direto.
 */
export function TestesDoSistema({ casos, resultados, ocupado, aoAlternar }) {
  return (
    <ul aria-label={T.ouroTitulo}>
      {casos.map((caso) => (
        <li key={caso.id}>
          <LinhaDoTeste
            aoAlternar={aoAlternar}
            caso={caso}
            detalhe={`“${perguntaDoCaso(caso.mensagens)}” · ${caso.porQue}`}
            ocupado={ocupado}
            passou={resultados.get(caso.id)}
            rotuloDaChave={T.ouroAtivarCaso(caso.titulo)}
            selo={T.ouroSelo}
          />
        </li>
      ))}
    </ul>
  );
}
