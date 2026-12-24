/**
 * @file Tabela de oportunidades. O link do título é o alvo do Enter e do foco de volta; o clique no
 * resto da linha é só atalho de mouse. Os títulos de coluna ordenáveis são botões (`aria-sort`).
 */
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import { ListaAnimada } from '@/components/motion/lista-animada';
import { SelectSimples } from '@/components/select-simples';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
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
import { SeloPontuacao } from '../selo-pontuacao';

const COLUNAS_DO_CARTAO = ['etapa', 'valor', 'responsavel'];

/** Clique em controle interno não abre a linha. */
const CONTROLES = 'a, button, input, label';

const TOM_DO_STATUS = Object.freeze({ ganho: 'text-success', perdido: 'text-destructive' });

function TituloOrdenavel({ coluna, ordem, onOrdenar }) {
  const ativa = coluna.ordem === ordem.campo;
  const Icone = !ativa ? ChevronsUpDown : ordem.direcao === 'asc' ? ArrowUp : ArrowDown;

  return (
    <button
      className="-ml-1 inline-flex max-w-full items-center gap-1 rounded-sm px-1 [text-transform:inherit] outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
      onClick={() => onOrdenar(coluna.ordem)}
      type="button"
    >
      <span className="truncate">{coluna.rotulo}</span>
      <Icone className="size-3 shrink-0" aria-hidden="true" />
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
            className="block max-w-full font-medium underline-offset-4 outline-none hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-ring/50 pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:items-center"
            id={idNegocioDaLista(id)}
            state={{ focoAoFechar: idNegocioDaLista(id) }}
            to={caminhoDoPainel(id, search)}
          >
            <TextoCortado className="block sm:truncate">{titulo}</TextoCortado>
          </Link>
          {pessoa && (
            <TextoCortado className="block text-xs text-muted-foreground sm:truncate">
              {pessoa}
            </TextoCortado>
          )}
        </>
      );
    }

    case 'funil':
      return <TextoCortado className="block truncate">{funilNome ?? '—'}</TextoCortado>;
    case 'etapa':
      return <TextoCortado className="block truncate">{etapaNome ?? '—'}</TextoCortado>;
    case 'valor':
      return valorDoNegocio(negocio);
    case 'responsavel':
      return (
        <TextoCortado className="block truncate">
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
 *   modelo: import('@/lib/colunas-da-tabela').ModeloDaTabela,
 *   ordem: { campo: string, direcao: 'asc' | 'desc' },
 *   nomePorId: Map<string, string>,
 *   atualizando: boolean,
 *   onOrdenar: (campo: string) => void,
 *   onAbrir: (negocio: import('../../api/negocios.api').Negocio) => void,
 * }} props
 */
export function TabelaDeNegocios({
  negocios,
  modelo,
  ordem,
  nomePorId,
  atualizando,
  onOrdenar,
  onAbrir,
}) {
  const telaEstreita = useTelaEstreita();
  const { colunas } = modelo;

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
      <Table modelo={modelo}>
        <TableColumnsHeader
          modelo={modelo}
          propsDoTitulo={(coluna) => ({ 'aria-sort': ariaSortDaColuna(coluna, ordem) })}
          titulo={(coluna) =>
            coluna.ordem && <TituloOrdenavel coluna={coluna} onOrdenar={onOrdenar} ordem={ordem} />
          }
        />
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
                      ? 'sticky left-0 z-10 bg-card py-1 group-hover/linha:bg-muted'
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
