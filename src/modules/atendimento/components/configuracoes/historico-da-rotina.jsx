/**
 * @file Histórico básico de uma rotina (quem mudou o quê e quando), carregado só quando o detalhe
 * recolhido é aberto.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';

import { useVersoesDaRotina } from '../../hooks/use-rotinas';
import { TEXTOS_ROTINAS as T } from '../../lib/rotinas-textos';

const FORMATO_DE_DATA = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

/** @param {string} iso */
function dataLegivel(iso) {
  const data = new Date(iso);

  return Number.isNaN(data.getTime()) ? '' : FORMATO_DE_DATA.format(data);
}

/** @param {{ id: string, titulo: string }} props */
export function HistoricoDaRotina({ id, titulo }) {
  const { data, isPending, error } = useVersoesDaRotina(id, true);
  const itens = data?.itens ?? [];

  if (error) {
    return <ApiErrorAlert error={error} title={T.historicoErro} />;
  }

  if (isPending) {
    return <LoadingState inline label={T.historicoCarregando} />;
  }

  if (itens.length === 0) {
    return <p className="flow-aparece text-xs text-muted-foreground">{T.historicoVazio}</p>;
  }

  return (
    <ul
      aria-label={T.historicoTitulo(titulo)}
      className="flow-aparece grid gap-1.5 text-xs text-muted-foreground"
    >
      {itens.map((item) => (
        <li key={`${item.versao}-${item.acao}-${item.em}`}>
          {T.historicoLinha(
            item.versao,
            T.acaoDoHistorico[item.acao] ?? item.acao,
            item.por?.nome,
            dataLegivel(item.em),
          )}
        </li>
      ))}
    </ul>
  );
}
