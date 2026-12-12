/**
 * @file Uma página importada na Base de conhecimento (S2-C02): título, endereço, estado do
 * processamento, "Reimportar" e "Excluir".
 */
import { CircleAlert, RefreshCw, Trash2 } from 'lucide-react';

import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { useReimportarPagina } from '../../hooks/use-paginas-importadas';
import {
  avisoDaImportacao,
  erroDaImportacao,
  estadoDaPagina,
  formatarDataDaImportacao,
} from '../../lib/paginas-importadas';
import { TEXTOS_PAGINAS as T } from '../../lib/paginas-importadas-textos';

/**
 * @param {{
 *   pagina: import('../../api/paginas-importadas.api').DocumentoDaBase,
 *   onAviso: (texto: string) => void,
 *   onExcluir: (pagina: object) => void,
 * }} props
 */
export function LinhaDaPagina({ pagina, onAviso, onExcluir }) {
  const reimportar = useReimportarPagina();
  const estado = estadoDaPagina(pagina);
  const erro = erroDaImportacao(reimportar.error);
  const data = formatarDataDaImportacao(pagina.importadoEm);

  async function atualizar() {
    try {
      onAviso(avisoDaImportacao(await reimportar.mutateAsync(pagina.id)));
    } catch {
      // O erro aparece no alerta da linha (`reimportar.error`).
    }
  }

  return (
    <li className="grid gap-2 px-5 py-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 flex-1 basis-56 gap-0.5">
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
            <span className="min-w-0 break-words">{pagina.nome}</span>
            <Badge variant={estado.variante}>{estado.rotulo}</Badge>
          </p>
          <a
            className="w-fit max-w-full text-xs break-all text-primary underline-offset-4 hover:underline focus-visible:underline"
            href={pagina.url}
            rel="noopener noreferrer"
            target="_blank"
          >
            {pagina.url}
            <span className="sr-only"> ({T.abrirPagina})</span>
          </a>
          <p className="text-xs text-muted-foreground">
            {[
              data && T.importadaEm(data),
              pagina.totalTrechos > 0 && T.trechos(pagina.totalTrechos),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <p className="text-xs text-muted-foreground">{estado.ajuda}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            aria-label={T.reimportarDe(pagina.nome)}
            loading={reimportar.isPending}
            loadingText={T.reimportando}
            onClick={atualizar}
            size="sm"
            title={T.reimportarAjuda}
            type="button"
            variant="outline"
          >
            <RefreshCw aria-hidden="true" data-icon="inline-start" />
            {T.reimportar}
          </Button>
          <Button
            aria-label={T.excluirDe(pagina.nome)}
            disabled={reimportar.isPending}
            onClick={() => onExcluir(pagina)}
            size="icon-sm"
            title={T.excluir}
            type="button"
            variant="ghost"
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </div>

      {erro && (
        <Alert icon={CircleAlert} variant="destructive">
          <p className="text-sm font-medium">{erro.titulo}</p>
          <p className="mt-0.5 text-sm leading-relaxed break-words opacity-90">{erro.texto}</p>
        </Alert>
      )}
    </li>
  );
}
