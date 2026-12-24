/**
 * @file Moldura da lista aberta (mês ou bloco): título, abas, ações, estados e paginação. A
 * tabela entra como `children`.
 */
import { X } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { TabelaVazia, TableSkeleton } from '@/components/loading-skeletons';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { FORECAST } from '../../constants';
import { Paginacao } from '../paginacao';

const LINHAS_SKELETON = 5;

/**
 * Moldura da lista aberta (mês ou bloco): título, abas, ações, estados e
 * paginação. A tabela entra como `children`.
 *
 * @param {{
 *   titulo: string,
 *   abas?: { valor: string, rotulo: string }[],
 *   abaAtual?: string,
 *   onAba?: (valor: string) => void,
 *   carregando: boolean,
 *   erro?: unknown,
 *   total: number,
 *   pagina: number,
 *   tamanho: number,
 *   onPagina: (mudancas: { pagina?: number, tamanho?: number }) => void,
 *   onFechar: () => void,
 *   acoes?: import('react').ReactNode,
 *   modelo: import('@/lib/colunas-da-tabela').ModeloDaTabela,
 *   children?: import('react').ReactNode,
 * }} props
 */
export function ListaDoForecast({
  titulo,
  abas,
  abaAtual,
  onAba,
  carregando,
  erro = null,
  total,
  pagina,
  tamanho,
  onPagina,
  onFechar,
  acoes,
  modelo,
  children,
}) {
  const comAbas = Array.isArray(abas) && abas.length === 2;
  const troca = `${titulo}:${abaAtual ?? ''}:${carregando}:${pagina}:${tamanho}`;

  return (
    <Card as="section" layout="plain" aria-label={titulo} className="grid gap-3 p-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{titulo}</h2>
        <div className="flex flex-wrap items-center gap-2">
          {acoes}
          <Button aria-label="Fechar lista" onClick={onFechar} size="icon" variant="ghost">
            <X aria-hidden="true" />
          </Button>
        </div>
      </header>

      {comAbas && (
        <Tabs onValueChange={onAba} value={abaAtual}>
          <TabsList variant="line">
            {abas.map((aba) => (
              <TabsTrigger key={aba.valor} value={aba.valor}>
                {aba.rotulo}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      <AlturaNaTroca chave={`${troca}:${Boolean(erro)}`}>
        {erro ? (
          <ApiErrorAlert error={erro} title="Não foi possível carregar a lista" />
        ) : (
          <TrocaDeConteudo chave={troca} className="grid gap-3" deslocar={false}>
            {carregando ? (
              <TableSkeleton
                label="Carregando negócios…"
                modelo={modelo}
                paginacao
                rows={LINHAS_SKELETON}
              />
            ) : total === 0 ? (
              <TabelaVazia modelo={modelo}>
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Nenhum negócio nesta lista.
                </p>
              </TabelaVazia>
            ) : (
              <>
                {children}
                <Paginacao
                  onChange={onPagina}
                  pagina={pagina}
                  rotuloTamanho="Negócios por página"
                  tamanho={tamanho}
                  tamanhos={FORECAST.TAMANHOS}
                  total={total}
                />
              </>
            )}
          </TrocaDeConteudo>
        )}
      </AlturaNaTroca>
    </Card>
  );
}
