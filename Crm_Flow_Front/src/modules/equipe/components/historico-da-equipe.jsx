/**
 * @file Histórico da equipe (U1): quem fez o quê, do mais novo para o mais antigo.
 */
import { History } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { TableCell, TableRow } from '@/components/ui/table';
import { formatarMomento } from '@/lib/status-plataforma';
import { TabelaDaLista } from '@/modules/assinaturas/components/tabela';
import {
  lerPaginaDaUrl,
  queryDaLista,
  TAMANHOS_DA_LISTA,
} from '@/modules/assinaturas/lib/assinaturas';
import { Paginacao } from '@/modules/crm/components/paginacao';

import { useHistoricoDaEquipe, usePessoas } from '../hooks/use-equipe';
import { descreverHistorico, historicoPedeNomes } from '../lib/equipe';

const COLUNAS = ['O que aconteceu', 'Pessoa', 'Quem fez', 'Quando'];

/** @param {{ params: URLSearchParams, onMudar: (mudancas: any) => void }} props */
export function HistoricoDaEquipe({ params, onMudar }) {
  const pagina = lerPaginaDaUrl(params);
  const lista = useHistoricoDaEquipe(queryDaLista(pagina));
  const { itens = [], total = 0 } = lista.data ?? {};
  // Quem assumiu pode já ter saído também: a equipe inteira, e não só os ativos.
  const pessoas = usePessoas('', { enabled: historicoPedeNomes(itens) });
  const nomes = new Map(pessoas.data?.map(({ id, nome }) => [id, nome]));

  return (
    <>
      <TabelaDaLista
        colunas={COLUNAS}
        consulta={lista}
        rotulo="Histórico da equipe"
        vazio={
          itens.length === 0 ? (
            <EmptyState
              description="Convites, mudanças de papel e acessos desativados aparecem aqui."
              icon={History}
              title="Nada por aqui ainda"
            />
          ) : null
        }
      >
        {itens.map((item) => {
          const { titulo, pessoa, detalhe, autor } = descreverHistorico(item, nomes);

          return (
            <TableRow key={item.id}>
              <TableCell className="min-w-52 align-top whitespace-normal">
                <p className="font-medium">{titulo}</p>
                {detalhe && <p className="text-xs text-muted-foreground">{detalhe}</p>}
              </TableCell>
              <TableCell className="min-w-40 align-top whitespace-normal">{pessoa}</TableCell>
              <TableCell className="min-w-32 align-top whitespace-normal">{autor ?? '—'}</TableCell>
              <TableCell className="align-top tabular-nums">{formatarMomento(item.em)}</TableCell>
            </TableRow>
          );
        })}
      </TabelaDaLista>
      {total > 0 && (
        <Paginacao
          onChange={onMudar}
          pagina={pagina.pagina}
          rotuloTamanho="Registros por página"
          tamanho={pagina.tamanho}
          tamanhos={TAMANHOS_DA_LISTA}
          total={total}
        />
      )}
    </>
  );
}
