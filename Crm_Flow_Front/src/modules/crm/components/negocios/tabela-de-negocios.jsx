/**
 * @file Tabela de oportunidades. O link do título é o alvo do Enter e do foco de volta; o clique no
 * resto da linha é só atalho de mouse. Os títulos de coluna ordenáveis são botões (`aria-sort`).
 */
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

import {
  ariaSortDaColuna,
  pessoaDoNegocio,
  probabilidadeDoNegocio,
  rotuloDoStatus,
  tituloDoNegocio,
  ultimaInteracaoDoNegocio,
  valorDoNegocio,
} from '../../lib/negocios-lista';
import { caminhoDoPainel } from '../../lib/painel-negocio';
import { TEXTOS_PONTUACAO } from '../../lib/pontuacao-textos';
import { idNegocioDaLista } from '../../rotas';
import { SeloPontuacao } from '../selo-pontuacao';

/** Clique em controle interno não abre a linha. */
const CONTROLES = 'a, button, input, label';

const TOM_DO_STATUS = Object.freeze({ ganho: 'text-success', perdido: 'text-destructive' });

function TituloDaColuna({ coluna, ordem, onOrdenar }) {
  if (!coluna.ordem) {
    return coluna.rotulo;
  }

  const ativa = coluna.ordem === ordem.campo;
  const Icone = !ativa ? ChevronsUpDown : ordem.direcao === 'asc' ? ArrowUp : ArrowDown;

  return (
    <button
      className="-ml-1 inline-flex items-center gap-1 rounded-sm px-1 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
      onClick={() => onOrdenar(coluna.ordem)}
      type="button"
    >
      {coluna.rotulo}
      <Icone className="size-3" aria-hidden="true" />
      <span className="sr-only">
        {ativa ? `ordenado ${ordem.direcao === 'asc' ? 'crescente' : 'decrescente'}` : 'ordenar'}
      </span>
    </button>
  );
}

function Celula({ coluna, negocio, nomePorId }) {
  const { id, categoria, funilNome, etapaNome, responsavelId } = negocio;
  const { search } = useLocation();

  switch (coluna.id) {
    case 'titulo': {
      const pessoa = pessoaDoNegocio(negocio);
      const titulo = tituloDoNegocio(negocio);

      return (
        <>
          <Link
            aria-label={`Abrir ${titulo}`}
            className="font-medium underline-offset-4 outline-none hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-ring/50"
            id={idNegocioDaLista(id)}
            state={{ focoAoFechar: idNegocioDaLista(id) }}
            to={caminhoDoPainel(id, search)}
          >
            {titulo}
          </Link>
          {pessoa && <div className="text-xs text-muted-foreground">{pessoa}</div>}
        </>
      );
    }

    case 'funil':
      return funilNome ?? '—';
    case 'etapa':
      return etapaNome ?? '—';
    case 'valor':
      return valorDoNegocio(negocio);
    case 'responsavel':
      return responsavelId
        ? (nomePorId.get(responsavelId) ?? 'Usuário removido')
        : 'Sem responsável';
    case 'probabilidade':
      return probabilidadeDoNegocio(negocio);
    case 'pontuacao':
      return negocio.pontuacao ? (
        <SeloPontuacao pontuacao={negocio.pontuacao} />
      ) : (
        <span className="text-muted-foreground">
          <span aria-hidden="true">—</span>
          <span className="sr-only">{TEXTOS_PONTUACAO.semPontuacao}</span>
        </span>
      );
    case 'ultimaInteracao':
      return ultimaInteracaoDoNegocio(negocio);
    case 'status': {
      const rotulo = rotuloDoStatus(categoria);

      return rotulo ? (
        <Badge
          className={cn('border-border px-1.5 text-2xs font-normal', TOM_DO_STATUS[categoria])}
          variant="outline"
        >
          {rotulo}
        </Badge>
      ) : (
        '—'
      );
    }

    default:
      return null;
  }
}

/**
 * @param {{
 *   negocios: import('../../api/negocios.api').Negocio[],
 *   colunas: typeof import('../../lib/negocios-lista').COLUNAS_DA_LISTA,
 *   ordem: { campo: string, direcao: 'asc' | 'desc' },
 *   nomePorId: Map<string, string>,
 *   atualizando: boolean,
 *   onOrdenar: (campo: string) => void,
 *   onAbrir: (negocio: import('../../api/negocios.api').Negocio) => void,
 * }} props
 */
export function TabelaDeNegocios({
  negocios,
  colunas,
  ordem,
  nomePorId,
  atualizando,
  onOrdenar,
  onAbrir,
}) {
  return (
    <div
      aria-busy={atualizando}
      className={cn(
        'theme-data-table overflow-x-auto rounded-xl border border-border bg-card shadow-xs transition-opacity duration-(--motion-duration-standard)',
        atualizando && 'opacity-60',
      )}
      data-tour="crm-negocios-tabela"
    >
      <Table>
        <TableHeader>
          <TableRow>
            {colunas.map((coluna) => (
              <TableHead aria-sort={ariaSortDaColuna(coluna, ordem)} key={coluna.id} scope="col">
                <TituloDaColuna coluna={coluna} onOrdenar={onOrdenar} ordem={ordem} />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {negocios.map((negocio) => (
            <TableRow
              className="hover:bg-muted/40"
              data-interactive="true"
              key={negocio.id}
              onClick={(event) =>
                !(event.target instanceof Element && event.target.closest(CONTROLES)) &&
                onAbrir(negocio)
              }
            >
              {colunas.map((coluna) => (
                <TableCell
                  className={coluna.id === 'titulo' ? 'max-w-80' : undefined}
                  key={coluna.id}
                >
                  <Celula coluna={coluna} negocio={negocio} nomePorId={nomePorId} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
