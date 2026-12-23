/**
 * @file Um documento da base (S2-C05): situação, arquivar ou reativar e, em "Editar", até quando vale e a
 * categoria. Cada mudança grava na hora e refaz a lista pelo back.
 */
import { useId, useState } from 'react';
import { Archive, ArchiveRestore, ListTree, Pencil, RefreshCw } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';

import { useAtualizarConfiguracaoDocumento } from '../../hooks/use-configuracao-documentos';
import { useReprocessarDocumento } from '../../hooks/use-documentos';
import {
  avisoDeVencido,
  avisoDeVencimento,
  CATEGORIAS_DO_DOCUMENTO,
  corpoDaConfiguracao,
  situacaoDoDocumento,
  TEXTOS_CONFIGURACAO_DOCUMENTO as T,
  valoresIniciaisDaConfiguracao,
} from '../../lib/configuracao-documentos';
import { TEXTOS_DOCUMENTOS as TD } from '../../lib/documentos-da-base';
import { TrechosDoDocumento } from './trechos-do-documento';

const VARIANTE_DA_SITUACAO = Object.freeze({
  vigente: 'success',
  vencido: 'destructive',
  arquivado: 'secondary',
  comErro: 'destructive',
  processando: 'outline',
});

/**
 * @param {{
 *   documento: import('../../api/paginas-importadas.api').DocumentoDaBase & {
 *     validoAte?: string | null, arquivadoEm?: string | null, categoria?: string | null,
 *     situacao?: string,
 *   },
 *   onAviso: (texto: string) => void,
 * }} props
 */
export function LinhaConfiguracaoDocumento({ documento, onAviso }) {
  const prefixo = useId();
  const gravar = useAtualizarConfiguracaoDocumento();
  const valores = valoresIniciaisDaConfiguracao(documento);
  const situacao = situacaoDoDocumento(documento);
  const arquivado = situacao === 'arquivado';
  const reprocessar = useReprocessarDocumento();
  const [verTrechos, setVerTrechos] = useState(false);
  const [editando, setEditando] = useState(false);
  const idEdicao = `${prefixo}-edicao`;
  const processando = documento.estado === 'enviado' || documento.estado === 'processando';

  // Um documento que falhou ou ainda processa não está "em uso", mesmo dentro da validade.
  let selo = situacao;

  if (situacao === 'vigente' && documento.estado === 'erro') {
    selo = 'comErro';
  } else if (situacao === 'vigente' && processando) {
    selo = 'processando';
  }

  async function salvar(mudanca) {
    try {
      await gravar.mutateAsync({
        id: documento.id,
        corpo: corpoDaConfiguracao({ ...valores, ...mudanca }),
      });

      onAviso(T.salvo);
    } catch {
      // O erro aparece no alerta da linha (`gravar.error`).
    }
  }

  return (
    <li className="grid gap-3 px-5 py-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 flex-1 basis-56 gap-0.5">
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
            <span className="min-w-0 break-words">{documento.nome}</span>
            <Badge variant={VARIANTE_DA_SITUACAO[selo]}>{T[selo]}</Badge>
          </p>
          {situacao === 'vencido' && (
            <p className="text-xs font-medium text-destructive">
              {avisoDeVencido(valores.validoAte)}
            </p>
          )}
          {situacao === 'vigente' && avisoDeVencimento(valores.validoAte) && (
            <p className="text-xs text-muted-foreground">{avisoDeVencimento(valores.validoAte)}</p>
          )}
          {arquivado && <p className="text-xs text-muted-foreground">{T.arquivadoAjuda}</p>}
          {processando && <p className="text-xs text-muted-foreground">{TD.processando}</p>}
          {documento.estado === 'erro' && (
            <p className="text-xs font-medium text-destructive">{TD.falhou}</p>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Button
            aria-controls={idEdicao}
            aria-expanded={editando}
            aria-label={T.editarDe(documento.nome)}
            onClick={() => setEditando((aberto) => !aberto)}
            size="sm"
            type="button"
            variant="outline"
          >
            <Pencil aria-hidden="true" data-icon="inline-start" />
            {editando ? T.fecharEdicao : T.editar}
          </Button>
          <Button
            aria-label={arquivado ? T.reativarDe(documento.nome) : T.arquivarDe(documento.nome)}
            disabled={gravar.isPending}
            onClick={() => salvar({ arquivado: !arquivado })}
            size="sm"
            type="button"
            variant="outline"
          >
            {arquivado ? (
              <ArchiveRestore aria-hidden="true" data-icon="inline-start" />
            ) : (
              <Archive aria-hidden="true" data-icon="inline-start" />
            )}
            {arquivado ? T.reativar : T.arquivar}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2" hidden={!editando} id={idEdicao}>
        <div className="grid gap-1.5">
          <Label htmlFor={`${prefixo}-validade`}>{T.validoAte}</Label>
          <div className="flex items-center gap-2">
            <Input
              disabled={gravar.isPending}
              id={`${prefixo}-validade`}
              onChange={(evento) => salvar({ validoAte: evento.target.value })}
              type="date"
              value={valores.validoAte}
            />
            {valores.validoAte && (
              <Button
                disabled={gravar.isPending}
                onClick={() => salvar({ validoAte: '' })}
                size="sm"
                type="button"
                variant="ghost"
              >
                {T.limparValidade}
              </Button>
            )}
          </div>
          {!valores.validoAte && <p className="text-xs text-muted-foreground">{T.semValidade}</p>}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={`${prefixo}-categoria`}>{T.categoria}</Label>
          <NativeSelect
            aria-describedby={`${prefixo}-categoria-ajuda`}
            disabled={gravar.isPending}
            id={`${prefixo}-categoria`}
            onChange={(evento) => salvar({ categoria: evento.target.value })}
            value={valores.categoria}
          >
            {CATEGORIAS_DO_DOCUMENTO.map((categoria) => (
              <option key={categoria} value={categoria}>
                {T.categorias[categoria]}
              </option>
            ))}
          </NativeSelect>
          <p className="text-xs text-muted-foreground" id={`${prefixo}-categoria-ajuda`}>
            {T.categoriaAjuda}
          </p>
        </div>
      </div>

      {gravar.error && <ApiErrorAlert error={gravar.error} title={T.erroValidade} />}

      <div className="flex flex-wrap gap-1.5">
        {documento.totalTrechos > 0 && (
          <Button
            aria-expanded={verTrechos}
            aria-label={TD.trechosDe(documento.nome)}
            onClick={() => setVerTrechos((aberto) => !aberto)}
            size="sm"
            type="button"
            variant="ghost"
          >
            <ListTree aria-hidden="true" data-icon="inline-start" />
            {TD.trechos}
          </Button>
        )}
        {documento.estado === 'erro' && documento.origem !== 'url' && (
          <Button
            aria-label={TD.reprocessarDe(documento.nome)}
            loading={reprocessar.isPending}
            onClick={() => reprocessar.mutate(documento.id)}
            size="sm"
            type="button"
            variant="outline"
          >
            <RefreshCw aria-hidden="true" data-icon="inline-start" />
            {TD.reprocessar}
          </Button>
        )}
      </div>
      {reprocessar.error && <ApiErrorAlert error={reprocessar.error} title={TD.erroReprocessar} />}
      {verTrechos && <TrechosDoDocumento documentoId={documento.id} onAviso={onAviso} />}
    </li>
  );
}
