/**
 * @file Passo 1: escolher a planilha (botão ou arrastar). Valida extensão e tamanho antes de
 * enviar; o back lê e devolve o preview.
 */
import { useRef, useState } from 'react';
import { ArrowLeftRight, Download, FileUp, Rows3, ShieldCheck } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Surge } from '@/components/motion/surge';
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
  `${IMPORTACAO.TAMANHO_MAXIMO_ARQUIVO_BYTES / BYTES_POR_MB} MB.`;

const DICAS = [
  {
    icone: Rows3,
    titulo: 'Um lead por linha',
    texto: 'Com os nomes das colunas na primeira linha.',
  },
  {
    icone: ArrowLeftRight,
    titulo: 'Você liga as colunas',
    texto: 'No próximo passo, cada coluna vira um campo do CRM.',
  },
  {
    icone: ShieldCheck,
    titulo: 'Revise antes',
    texto: 'Nada é importado sem a sua confirmação.',
  },
];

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
    <div className="flex flex-col gap-4">
      <section className="surface-panel overflow-hidden">
        <div className="p-4">
          <div
            className={cn(
              'grid min-h-64 content-center justify-items-center gap-3 rounded-xl border border-dashed px-6 py-8 text-center transition-colors duration-(--motion-duration-fast)',
              arrastando ? 'border-primary bg-primary/5' : 'border-border-strong bg-muted/30',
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
            <span className="grid size-12 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <FileUp className="size-6" aria-hidden="true" />
            </span>
            <p className="text-base font-semibold">
              <span className="pointer-coarse:hidden">Arraste a planilha aqui</span>
              <span className="hidden pointer-coarse:inline">Escolha a planilha</span>
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">{LIMITE_TEXTO}</p>
            <Button
              aria-busy={preview.isPending}
              className="mt-2"
              disabled={preview.isPending}
              onClick={() => inputRef.current?.click()}
              loading={preview.isPending}
              loadingText="Lendo planilha…"
            >
              {'Escolher arquivo'}
            </Button>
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
        </div>

        <ol
          aria-label="Como preparar a planilha"
          className="grid gap-4 border-t border-border px-5 py-4 sm:grid-cols-3"
        >
          {DICAS.map(({ icone: Icone, titulo, texto }) => (
            <li className="flex gap-3" key={titulo}>
              <Icone aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
              <span className="grid content-start gap-0.5">
                <span className="text-sm font-medium">{titulo}</span>
                <span className="text-xs leading-relaxed text-muted-foreground">{texto}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-5 py-3">
          <p className="text-sm text-muted-foreground">Ainda não tem a planilha pronta?</p>
          <Button
            disabled={preview.isPending || camposQuery.isPending}
            onClick={baixarModelo}
            type="button"
            variant="outline"
          >
            <Download className="size-4" aria-hidden="true" />
            Baixar planilha modelo (.xlsx)
          </Button>
        </div>
      </section>

      <Surge gap={4} visivel={Boolean(erroLocal)}>
        <FieldError className="text-sm" message={erroLocal} />
      </Surge>
      <Surge gap={4} visivel={Boolean(preview.error)}>
        <ApiErrorAlert
          error={preview.error}
          id="importacao-arquivo-erro"
          title="Não foi possível ler a planilha"
        />
      </Surge>
    </div>
  );
}
