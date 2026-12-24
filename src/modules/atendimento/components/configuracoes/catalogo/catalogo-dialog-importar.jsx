/**
 * @file Diálogo de importação do catálogo (S2-AJ02): cola a tabela ou escolhe um .csv, confere a
 * prévia linha a linha (criar, atualizar ou erro, com o erro por coluna) e só libera o botão
 * Importar quando o back diz `podeImportar`. A importação é tudo ou nada.
 */
import { useEffect, useId, useState } from 'react';
import { Copy } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { useImportarCatalogo, usePreviaDaImportacao } from '../../../hooks/use-catalogo';
import {
  errosDaLinha,
  limparTextoImportado,
  MODELO_DA_IMPORTACAO,
  ROTULO_DA_ACAO,
  validarArquivoDeImportacao,
  validarTextoDaImportacao,
} from '../../../lib/catalogo';
import { TEXTOS_CATALOGO as T } from '../../../lib/catalogo-textos';

const I = T.importacao;

const VARIANTE_DA_ACAO = Object.freeze({
  criar: 'default',
  atualizar: 'secondary',
  erro: 'destructive',
});

/** Prévia: uma linha por linha do texto, com a ação e os erros por coluna. */
function PreviaDaImportacao({ previa }) {
  const { resumo, linhas, colunasIgnoradas } = previa;

  return (
    <section aria-label={I.previaTitulo} className="flow-aparece grid gap-3">
      <h3 className="text-sm font-semibold text-foreground">{I.previaTitulo}</h3>
      <p className="text-sm text-foreground" data-resumo-da-previa>
        {I.resumo(resumo)}
      </p>
      {previa.podeImportar ? (
        <Alert variant="success">{I.liberada}</Alert>
      ) : (
        <Alert variant="warning">{I.bloqueada}</Alert>
      )}
      {colunasIgnoradas?.length > 0 && (
        <p className="text-xs text-muted-foreground">{I.colunasIgnoradas(colunasIgnoradas)}</p>
      )}
      <ul className="grid gap-2">
        {linhas.map((linha) => {
          const problemas = errosDaLinha(linha);

          return (
            <li
              className="surface-subtle grid min-w-0 gap-1.5 p-3"
              data-linha-da-previa={linha.numero}
              key={linha.numero}
            >
              <p className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
                <span className="text-xs text-muted-foreground tabular-nums">
                  {I.linha} {linha.numero}
                </span>
                <Badge variant={VARIANTE_DA_ACAO[linha.acao] ?? 'outline'}>
                  {ROTULO_DA_ACAO[linha.acao] ?? linha.acao}
                </Badge>
                <span className="min-w-0 font-medium break-words text-foreground">
                  {linha.nome || I.semNome}
                </span>
              </p>
              {problemas.length > 0 && (
                <ul className="grid gap-1">
                  {problemas.map((texto) => (
                    <li key={texto}>
                      <FieldError message={texto} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Montado só com o diálogo aberto: o texto e a prévia morrem ao fechar. */
function FormImportar({ onConcluido, onOcupado }) {
  const prefixo = useId();
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState('');
  const [previa, setPrevia] = useState(null);
  const conferir = usePreviaDaImportacao();
  const importar = useImportarCatalogo();
  const ocupado = conferir.isPending || importar.isPending;

  // O pai bloqueia fechar durante a chamada.
  useEffect(() => {
    onOcupado(ocupado);

    return () => onOcupado(false);
  }, [ocupado, onOcupado]);

  function aoMudarTexto(novo) {
    setTexto(novo);
    setAviso('');
    setPrevia(null);
    conferir.reset();
    importar.reset();
  }

  async function aoEscolherArquivo(evento) {
    const arquivo = evento.target.files?.[0];

    evento.target.value = '';

    if (!arquivo) {
      return;
    }

    const motivo = validarArquivoDeImportacao(arquivo);

    if (motivo) {
      setAviso(motivo);

      return;
    }

    aoMudarTexto(limparTextoImportado(await arquivo.text()));
  }

  function aoConferir() {
    const motivo = validarTextoDaImportacao(texto);

    if (motivo) {
      setAviso(motivo);

      return;
    }

    setAviso('');
    conferir.mutate(texto, { onSuccess: setPrevia });
  }

  async function copiarModelo() {
    try {
      await navigator.clipboard.writeText(MODELO_DA_IMPORTACAO);
      setAviso(I.modeloCopiado);
    } catch {
      setAviso(I.modeloNaoCopiou);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor={`${prefixo}-texto`}>{I.textoRotulo}</Label>
        <Textarea
          className="field-sizing-fixed h-36 font-mono text-xs"
          id={`${prefixo}-texto`}
          onChange={(e) => aoMudarTexto(e.target.value)}
          placeholder={I.textoPlaceholder}
          spellCheck={false}
          value={texto}
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`${prefixo}-arquivo`}>{I.arquivoRotulo}</Label>
        <Input
          accept=".csv,.txt,text/csv,text/plain"
          id={`${prefixo}-arquivo`}
          onChange={aoEscolherArquivo}
          type="file"
        />
      </div>
      {aviso && <Alert variant="warning">{aviso}</Alert>}

      <details className="surface-subtle p-3 text-xs text-muted-foreground">
        <summary className="cursor-pointer text-sm font-medium text-foreground">
          {I.modeloTitulo}
        </summary>
        <p className="mt-2">{I.modeloAjuda}</p>
        <pre
          aria-label={I.modeloTitulo}
          className="mt-2 max-w-full overflow-x-auto rounded-md bg-muted p-2 font-mono text-2xs whitespace-pre-wrap break-all"
        >
          {MODELO_DA_IMPORTACAO}
        </pre>
        <Button className="mt-2" onClick={copiarModelo} size="sm" type="button" variant="outline">
          <Copy aria-hidden="true" />
          {I.copiarModelo}
        </Button>
      </details>

      {conferir.error && <ApiErrorAlert error={conferir.error} title={I.erroPreviaTitulo} />}
      {importar.error && <ApiErrorAlert error={importar.error} title={I.erroImportarTitulo} />}
      <Recolhivel aberto={Boolean(previa)}>
        {previa && <PreviaDaImportacao previa={previa} />}
      </Recolhivel>

      <DialogFooter>
        <DialogClose render={<Button disabled={ocupado} type="button" variant="outline" />}>
          {T.cancelar}
        </DialogClose>
        <Button
          loading={conferir.isPending}
          loadingText={I.conferindo}
          onClick={aoConferir}
          type="button"
          variant={previa?.podeImportar ? 'outline' : 'default'}
        >
          {I.conferir}
        </Button>
        <Button
          disabled={!previa?.podeImportar || ocupado}
          loading={importar.isPending}
          loadingText={I.importando}
          onClick={() => importar.mutate(texto, { onSuccess: onConcluido })}
          type="button"
        >
          {I.importarAgora}
        </Button>
      </DialogFooter>
    </div>
  );
}

/** @param {{ open: boolean, onOpenChange: (aberto: boolean) => void, onConcluido: (r: { criados: number, atualizados: number }) => void }} props */
export function CatalogoDialogImportar({ open, onOpenChange, onConcluido }) {
  const [ocupado, setOcupado] = useState(false);

  return (
    <Dialog
      onOpenChange={(next) => {
        if (!ocupado) {
          onOpenChange(next);
        }
      }}
      open={open}
    >
      <DialogContent className="sm:max-w-2xl" showCloseButton={!ocupado}>
        <DialogHeader>
          <DialogTitle>{I.titulo}</DialogTitle>
          <DialogDescription>{I.descricao}</DialogDescription>
        </DialogHeader>
        {open && (
          <FormImportar
            onConcluido={(resultado) => {
              onOpenChange(false);
              onConcluido(resultado);
            }}
            onOcupado={setOcupado}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
