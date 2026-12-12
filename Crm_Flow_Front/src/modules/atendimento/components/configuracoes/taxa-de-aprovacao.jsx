/**
 * @file Taxa de aprovação sem edição de uma ação do bot (S2-A15, SOM-05), na seção Autonomia: das
 * sugestões dos últimos 30 dias, quantas o dono aprovou como vieram, as rejeitadas com o motivo mais
 * comum e uma leitura simples para decidir se sobe o nível. Só lê; quem muda o nível é o dono.
 */
import { useId } from 'react';

import { cn } from '@/lib/utils';

import {
  JANELA_DA_TAXA_DIAS,
  leituraDaTaxa,
  motivoMaisComum,
  porcentagem,
} from '../../lib/aprovacoes';
import { TEXTOS_APROVACOES as T } from '../../lib/aprovacoes-textos';

const COR_DA_LEITURA = Object.freeze({
  boa: 'text-success',
  baixa: 'text-warning',
  media: 'text-muted-foreground',
  poucos: 'text-muted-foreground',
});

/**
 * @param {{
 *   metrica: import('../../api/autonomia.api').MetricaDeAprovacao | null,
 *   janelaDias?: number,
 * }} props `metrica` nula (sem dados ou falha ao carregar) mostra "ainda sem sugestões".
 */
export function TaxaDeAprovacao({ metrica, janelaDias = JANELA_DA_TAXA_DIAS }) {
  const id = useId();

  if (!metrica || metrica.sugeridas === 0) {
    return (
      <p className="text-xs text-muted-foreground" data-taxa-de-aprovacao="vazia">
        {T.taxaSemDados(janelaDias)}
      </p>
    );
  }

  const leitura = leituraDaTaxa(metrica);
  const comum = motivoMaisComum(metrica.motivosDaRejeicao);
  const detalhes = [
    metrica.rejeitadas > 0 ? T.taxaRejeitadas(metrica.rejeitadas) : null,
    metrica.semDecisao > 0 ? T.taxaSemDecisao(metrica.semDecisao) : null,
    comum ? T.taxaMotivoComum(comum.rotulo) : null,
  ].filter(Boolean);

  return (
    <div
      aria-labelledby={`${id}-titulo`}
      className="grid min-w-0 gap-0.5 rounded-lg border border-border bg-surface/40 px-3 py-2"
      data-taxa-de-aprovacao={leitura.tom}
      role="group"
    >
      <p className="text-xs font-medium" id={`${id}-titulo`}>
        {T.taxaTitulo}{' '}
        <span className="font-normal text-muted-foreground">({T.taxaJanela(janelaDias)})</span>
      </p>
      <p className="text-sm tabular-nums">
        {T.taxaResumo(
          porcentagem(metrica.taxaAprovacaoSemEdicao ?? 0),
          metrica.aprovadasSemEdicao,
          metrica.sugeridas,
        )}
      </p>
      {detalhes.length > 0 && (
        <p className="text-xs text-muted-foreground">{detalhes.join(' · ')}</p>
      )}
      <p className={cn('text-xs', COR_DA_LEITURA[leitura.tom])}>{leitura.texto}</p>
    </div>
  );
}
