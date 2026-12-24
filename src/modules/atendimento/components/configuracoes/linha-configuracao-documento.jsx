/**
 * @file Um item da base (arquivo ou página do site): tipo, situação, "Editar" (até quando vale,
 * categoria e validade por parte do texto) e o menu "⋯" (arquivar, reimportar, excluir). Cada
 * mudança grava na hora e refaz a lista pelo back.
 */
import { useId, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  CircleAlert,
  Ellipsis,
  ListTree,
  Pencil,
  RefreshCw,
  Trash2,
} from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';

import { useAtualizarConfiguracaoDocumento } from '../../hooks/use-configuracao-documentos';
import { useReprocessarDocumento } from '../../hooks/use-documentos';
import { useReimportarPagina } from '../../hooks/use-paginas-importadas';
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
import {
  avisoDaImportacao,
  erroDaImportacao,
  estadoDaPagina,
  formatarDataDaImportacao,
} from '../../lib/paginas-importadas';
import { TEXTOS_PAGINAS as TP } from '../../lib/paginas-importadas-textos';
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
 *   onExcluir: (pagina: object) => void,
 * }} props
 */
export function LinhaConfiguracaoDocumento({ documento, onAviso, onExcluir }) {
  const prefixo = useId();
  const gravar = useAtualizarConfiguracaoDocumento();
  const valores = valoresIniciaisDaConfiguracao(documento);
  const situacao = situacaoDoDocumento(documento);
  const arquivado = situacao === 'arquivado';
  const reprocessar = useReprocessarDocumento();
  const reimportar = useReimportarPagina();
  const ehPagina = documento.origem === 'url';
  const erroDaPagina = erroDaImportacao(reimportar.error);
  const importadaEm = ehPagina && formatarDataDaImportacao(documento.importadoEm);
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

  async function reimportarAgora() {
    try {
      onAviso(avisoDaImportacao(await reimportar.mutateAsync(documento.id)));
    } catch {
      // O erro aparece no alerta da linha (`reimportar.error`).
    }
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
    <ItemRecolhivel as="li" data-item-animado={documento.id}>
      <div className="grid gap-3 px-5 py-3.5">
        {/* Sem o `gap` do item entre o cabeçalho e o painel: o espaço vai dentro dele. */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid min-w-0 flex-1 basis-56 gap-0.5">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                <span className="min-w-0 break-words">{documento.nome}</span>
                <Badge variant="outline">{ehPagina ? T.tipoPagina : T.tipoArquivo}</Badge>
                <Badge variant={VARIANTE_DA_SITUACAO[selo]}>{T[selo]}</Badge>
              </p>
              {ehPagina && (
                <a
                  className="w-fit max-w-full text-xs break-all text-primary underline-offset-4 hover:underline focus-visible:underline"
                  href={documento.url}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {documento.url}
                  <span className="sr-only"> ({TP.abrirPagina})</span>
                </a>
              )}
              {importadaEm && (
                <p className="text-xs text-muted-foreground">{TP.importadaEm(importadaEm)}</p>
              )}
              <Recolhivel aberto={situacao === 'vencido'}>
                {situacao === 'vencido' && (
                  <p className="text-xs font-medium text-destructive">
                    {avisoDeVencido(valores.validoAte)}
                  </p>
                )}
              </Recolhivel>
              <Recolhivel
                aberto={Boolean(situacao === 'vigente' && avisoDeVencimento(valores.validoAte))}
              >
                <p className="text-xs text-muted-foreground">
                  {avisoDeVencimento(valores.validoAte)}
                </p>
              </Recolhivel>
              <Recolhivel aberto={arquivado}>
                <p className="text-xs text-muted-foreground">{T.arquivadoAjuda}</p>
              </Recolhivel>
              <Recolhivel aberto={processando}>
                <p className="text-xs text-muted-foreground">{TD.processando}</p>
              </Recolhivel>
              {documento.estado === 'erro' && (
                <p className="text-xs font-medium text-destructive">
                  {ehPagina ? estadoDaPagina(documento).ajuda : TD.falhou}
                </p>
              )}
              <Recolhivel aberto={reimportar.isPending}>
                <p className="text-xs text-muted-foreground" role="status">
                  {TP.reimportando}
                </p>
              </Recolhivel>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                aria-controls={idEdicao}
                aria-expanded={editando}
                aria-label={T.editarDe(documento.nome)}
                onClick={() => setEditando((aberto) => !aberto)}
                size="sm"
                type="button"
                variant="outline"
              >
                {!editando && <Pencil aria-hidden="true" data-icon="inline-start" />}
                {editando ? T.fecharEdicao : T.editar}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={T.maisDe(documento.nome)}
                  className={buttonVariants({ size: 'icon-sm', variant: 'ghost' })}
                  disabled={gravar.isPending || reimportar.isPending || reprocessar.isPending}
                >
                  <Ellipsis aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  {ehPagina && (
                    <DropdownMenuItem onClick={reimportarAgora}>
                      <RefreshCw aria-hidden="true" />
                      {TP.reimportar}
                    </DropdownMenuItem>
                  )}
                  {documento.estado === 'erro' && !ehPagina && (
                    <DropdownMenuItem onClick={() => reprocessar.mutate(documento.id)}>
                      <RefreshCw aria-hidden="true" />
                      {TD.reprocessar}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={() => salvar({ arquivado: !arquivado })}>
                    {arquivado ? (
                      <ArchiveRestore aria-hidden="true" />
                    ) : (
                      <Archive aria-hidden="true" />
                    )}
                    {arquivado ? T.reativar : T.arquivar}
                  </DropdownMenuItem>
                  {ehPagina && (
                    <DropdownMenuItem onClick={() => onExcluir(documento)} variant="destructive">
                      <Trash2 aria-hidden="true" />
                      {TP.excluir}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <Recolhivel aberto={editando} id={idEdicao}>
            <div className="grid grid-cols-1 gap-3 pt-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="grid min-w-0 gap-1.5">
                  <Label htmlFor={`${prefixo}-validade`}>{T.validoAte}</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      className="min-w-0 flex-1 basis-40"
                      disabled={gravar.isPending}
                      id={`${prefixo}-validade`}
                      onChange={(evento) => salvar({ validoAte: evento.target.value })}
                      type="date"
                      value={valores.validoAte}
                    />
                    <Presenca deslocar={false} visivel={Boolean(valores.validoAte)}>
                      <Button
                        disabled={gravar.isPending}
                        onClick={() => salvar({ validoAte: '' })}
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        {T.limparValidade}
                      </Button>
                    </Presenca>
                  </div>
                  <Recolhivel aberto={!valores.validoAte}>
                    <p className="text-xs text-muted-foreground">{T.semValidade}</p>
                  </Recolhivel>
                </div>

                <div className="grid min-w-0 gap-1.5">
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

              {documento.totalTrechos > 0 && (
                <Button
                  aria-expanded={verTrechos}
                  aria-label={TD.trechosDe(documento.nome)}
                  className="w-fit"
                  onClick={() => setVerTrechos((aberto) => !aberto)}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  <ListTree aria-hidden="true" data-icon="inline-start" />
                  {TD.trechos}
                </Button>
              )}
            </div>
          </Recolhivel>
          <Recolhivel aberto={editando && verTrechos}>
            <div className="pt-3">
              <TrechosDoDocumento documentoId={documento.id} onAviso={onAviso} />
            </div>
          </Recolhivel>
        </div>

        {gravar.error && <ApiErrorAlert error={gravar.error} title={T.erroValidade} />}
        {erroDaPagina && (
          <Alert icon={CircleAlert} variant="destructive">
            <p className="text-sm font-medium">{erroDaPagina.titulo}</p>
            <p className="mt-0.5 text-sm leading-relaxed break-words opacity-90">
              {erroDaPagina.texto}
            </p>
          </Alert>
        )}
        {reprocessar.error && (
          <ApiErrorAlert error={reprocessar.error} title={TD.erroReprocessar} />
        )}
      </div>
    </ItemRecolhivel>
  );
}
