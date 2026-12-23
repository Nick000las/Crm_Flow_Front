/**
 * @file Tabela de oportunidades. O link do título é o alvo do Enter e do foco de volta; o clique no
 * resto da linha é só atalho de mouse. Os títulos de coluna ordenáveis são botões (`aria-sort`).
 */
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import { ListaAnimada } from '@/components/motion/lista-animada';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useTelaEstreita } from '@/hooks/use-tela-estreita';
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
import { SelectSimples } from '../select-simples';
import { SeloPontuacao } from '../selo-pontuacao';

const COLUNAS_DO_CARTAO = ['etapa', 'valor', 'responsavel'];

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
            className="font-medium underline-offset-4 outline-none hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-ring/50 pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:items-center"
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
      return (
        <TextoCortado className="block max-w-44 truncate">
          {responsavelId ? (nomePorId.get(responsavelId) ?? 'Usuário removido') : 'Sem responsável'}
        </TextoCortado>
      );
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
      // "Ativo" é o normal: só ganho e perdido merecem o selo.
      const rotulo = categoria === 'aberto' ? null : rotuloDoStatus(categoria);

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

/** No celular não há títulos de coluna: a ordem vira um seletor e um botão. */
function OrdemNoCelular({ colunas, ordem, onOrdenar }) {
  const opcoes = colunas
    .filter((coluna) => coluna.ordem)
    .map((coluna) => ({ valor: coluna.ordem, rotulo: coluna.rotulo }));
  const crescente = ordem.direcao === 'asc';
  const Icone = crescente ? ArrowUp : ArrowDown;
  const conhecida = opcoes.some((opcao) => opcao.valor === ordem.campo);

  return (
    <div className="flex items-center gap-1.5">
      <SelectSimples
        aria-label="Ordenar por"
        className="flex-1 text-sm"
        onChange={(campo) => campo && campo !== ordem.campo && onOrdenar(campo)}
        opcoes={opcoes}
        placeholder="Atualizados recentemente"
        size="sm"
        value={conhecida ? ordem.campo : ''}
      />
      <Button
        aria-label={
          crescente
            ? 'Ordem crescente. Mudar para decrescente'
            : 'Ordem decrescente. Mudar para crescente'
        }
        disabled={!conhecida}
        onClick={() => onOrdenar(ordem.campo)}
        size="icon-sm"
        type="button"
        variant="outline"
      >
        <Icone aria-hidden="true" />
      </Button>
    </div>
  );
}

/** O negócio no celular: título, pessoa e o resumo; o painel tem o resto. */
function CartaoDoNegocio({ colunas, negocio, nomePorId, onAbrir }) {
  const resumo = COLUNAS_DO_CARTAO.map((id) => colunas.find((coluna) => coluna.id === id)).filter(
    Boolean,
  );

  return (
    <Card
      as="li"
      className="grid gap-2 p-3 text-sm"
      data-item-animado={negocio.id}
      data-interactive="true"
      layout="plain"
      onClick={(event) =>
        !(event.target instanceof Element && event.target.closest(CONTROLES)) && onAbrir(negocio)
      }
    >
      <div className="min-w-0 break-words">
        <Celula coluna={{ id: 'titulo' }} negocio={negocio} nomePorId={nomePorId} />
      </div>
      <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {resumo.map((coluna) => (
          <div key={coluna.id}>
            <dt className="sr-only">{coluna.rotulo}</dt>
            <dd>
              <Celula coluna={coluna} negocio={negocio} nomePorId={nomePorId} />
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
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
  const telaEstreita = useTelaEstreita();

  if (telaEstreita) {
    return (
      <div className="grid gap-2" data-tour="crm-negocios-tabela">
        <OrdemNoCelular colunas={colunas} onOrdenar={onOrdenar} ordem={ordem} />
        <ListaAnimada
          aria-busy={atualizando}
          aria-label="Negócios"
          className={cn(
            'grid gap-2 transition-opacity duration-(--motion-duration-standard)',
            atualizando && 'opacity-60',
          )}
          ordem={negocios.map((negocio) => negocio.id)}
        >
          {negocios.map((negocio) => (
            <CartaoDoNegocio
              colunas={colunas}
              key={negocio.id}
              negocio={negocio}
              nomePorId={nomePorId}
              onAbrir={onAbrir}
            />
          ))}
        </ListaAnimada>
      </div>
    );
  }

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
              <TableHead
                aria-sort={ariaSortDaColuna(coluna, ordem)}
                className={
                  coluna.id === 'titulo' ? 'sticky left-0 z-10 bg-surface dark:bg-card' : undefined
                }
                key={coluna.id}
                scope="col"
              >
                <TituloDaColuna coluna={coluna} onOrdenar={onOrdenar} ordem={ordem} />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <ListaAnimada
          as="tbody"
          className="[&_tr:last-child]:border-0"
          data-slot="table-body"
          ordem={negocios.map((negocio) => negocio.id)}
        >
          {negocios.map((negocio) => (
            <TableRow
              className="group/linha hover:bg-muted/40"
              data-item-animado={negocio.id}
              data-interactive="true"
              key={negocio.id}
              onClick={(event) =>
                !(event.target instanceof Element && event.target.closest(CONTROLES)) &&
                onAbrir(negocio)
              }
            >
              {colunas.map((coluna) => (
                <TableCell
                  className={
                    coluna.id === 'titulo'
                      ? 'sticky left-0 z-10 min-w-52 max-w-80 bg-card whitespace-normal group-hover/linha:bg-muted'
                      : undefined
                  }
                  key={coluna.id}
                >
                  <Celula coluna={coluna} negocio={negocio} nomePorId={nomePorId} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </ListaAnimada>
      </Table>
    </div>
  );
}
