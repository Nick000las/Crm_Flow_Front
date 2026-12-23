/**
 * @file Passo 1: escolher a planilha (botão ou arrastar). Valida extensão e tamanho antes de
 * enviar; o back lê e devolve o preview.
 */
import { useRef, useState } from 'react';
import { Download, FileUp } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { salvarBlob } from '@/lib/download';
import { cn } from '@/lib/utils';

import { IMPORTACAO } from '../constants';
import { useCampos } from '../hooks/use-campos';
import { usePreviewImportacao } from '../hooks/use-importacao';
import { validarArquivo } from '../lib/importacao';
import { gerarModeloXlsx } from '../lib/modelo-xlsx';

const BYTES_POR_MB = 1024 * 1024;
const LIMITE_TEXTO =
  `Planilha .xlsx com até ${IMPORTACAO.MAX_LINHAS.toLocaleString('pt-BR')} linhas e ` +
  `${IMPORTACAO.TAMANHO_MAXIMO_ARQUIVO_BYTES / BYTES_POR_MB} MB. A primeira linha deve ter os nomes das colunas.`;

/**
 * Passo 1: escolher a planilha (botão ou arrastar). Valida extensão e
 * tamanho antes de enviar; o back lê e devolve o preview.
 *
 * @param {{ onLido: (arquivo: File, preview: object) => void }} props
 */
export function ImportacaoArquivo({ onLido }) {
  const inputRef = useRef(null);
  const [arrastando, setArrastando] = useState(false);
  const [erroLocal, setErroLocal] = useState(null);
  const preview = usePreviewImportacao();
  const camposQuery = useCampos();

  function baixarModelo() {
    salvarBlob(gerarModeloXlsx(camposQuery.data ?? []), 'modelo-importacao-leads.xlsx');
  }

  function receber(arquivo) {
    if (!arquivo) {
      return;
    }

    preview.reset();

    const motivo = validarArquivo(arquivo);

    setErroLocal(motivo);

    if (!motivo) {
      preview.mutate(arquivo, { onSuccess: (dados) => onLido(arquivo, dados) });
    }
  }

  return (
    <div className="grid gap-4">
      <div
        className={cn(
          'grid justify-items-center gap-3 border border-dashed px-6 py-14 text-center transition-colors duration-(--motion-duration-fast)',
          arrastando ? 'border-foreground bg-muted/50' : 'border-border',
        )}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setArrastando(false);
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setArrastando(true);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setArrastando(false);
          receber(event.dataTransfer.files?.[0]);
        }}
      >
        <FileUp className="size-6 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">
          <span className="pointer-coarse:hidden">Arraste a planilha aqui</span>
          <span className="hidden pointer-coarse:inline">Escolha a planilha</span>
        </p>
        <p className="max-w-sm text-sm text-muted-foreground">{LIMITE_TEXTO}</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          <Button
            aria-busy={preview.isPending}
            disabled={preview.isPending}
            onClick={() => inputRef.current?.click()}
            variant="outline"
            loading={preview.isPending}
            loadingText="Lendo planilha…"
          >
            {'Escolher arquivo'}
          </Button>
          <Button
            disabled={preview.isPending || camposQuery.isPending}
            onClick={baixarModelo}
            type="button"
            variant="ghost"
          >
            <Download className="size-4" aria-hidden="true" />
            Baixar planilha modelo (.xlsx)
          </Button>
        </div>
        <Input
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="hidden"
          onChange={(event) => {
            receber(event.target.files?.[0]);
            // Permite escolher o mesmo arquivo de novo depois de corrigir.
            event.target.value = '';
          }}
          ref={inputRef}
          type="file"
        />
      </div>

      {erroLocal && <FieldError className="text-sm" message={erroLocal} />}
      <ApiErrorAlert
        error={preview.error}
        id="importacao-arquivo-erro"
        title="Não foi possível ler a planilha"
      />
    </div>
  );
}
