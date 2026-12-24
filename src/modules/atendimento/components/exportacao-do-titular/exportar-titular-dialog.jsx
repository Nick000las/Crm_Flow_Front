/**
 * @file Diálogo "Exportar dados do titular" (S2-G11, LGPD, só DONO): explica o que sai, pede o
 * arquivo e mostra o preparo, o download pronto ou a falha. A busca dos pedidos é a do hook.
 */
import { CircleAlert } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Alert } from '@/components/ui/alert';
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

import {
  useBaixarExportacaoDoTitular,
  useExportacoesDoTitular,
  usePedirExportacaoDoTitular,
} from '../../hooks/use-exportacao-do-titular';
import {
  estadoDoPedido,
  TEXTOS_EXPORTACAO_DO_TITULAR as TEXTOS,
} from '../../lib/exportacao-do-titular';

/** Baixa pelo link devolvido pelo back (URL assinada, de vida curta). */
function baixarPeloLink(url) {
  const link = document.createElement('a');

  link.href = url;
  link.rel = 'noopener noreferrer';
  link.download = '';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/**
 * @param {{ pessoaId: string, open: boolean, onOpenChange: (aberto: boolean) => void }} props
 */
export function ExportarTitularDialog({ pessoaId, open, onOpenChange }) {
  const exportacoes = useExportacoesDoTitular(pessoaId, { enabled: open });
  const pedir = usePedirExportacaoDoTitular(pessoaId);
  const baixar = useBaixarExportacaoDoTitular(pessoaId);
  const ultimo = exportacoes.data?.[0] ?? null;
  const estado = estadoDoPedido(ultimo);
  const preparando = estado.estado === 'preparando' || pedir.isPending;

  const erroDaApi = pedir.error ?? baixar.error ?? exportacoes.error;
  // Um único alerta: o da API (se houver) ou a falha do último pedido. Nunca os dois empilhados.
  const falhaDoPedido = estado.estado === 'falhou' && !erroDaApi;

  function gerar() {
    pedir.reset();
    baixar.reset();
    pedir.mutate(undefined);
  }

  function baixarArquivo() {
    baixar.mutate(ultimo.id, {
      onSuccess: (resposta) => baixarPeloLink(resposta.url),
    });
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{TEXTOS.titulo}</DialogTitle>
          <DialogDescription>{TEXTOS.descricao}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 text-sm">
          <p className="text-muted-foreground">{TEXTOS.aviso}</p>

          {estado.estado === 'falhou' || erroDaApi ? null : (
            <p aria-live="polite" className="font-medium" role="status">
              {exportacoes.isPending ? '' : estado.texto}
            </p>
          )}

          {falhaDoPedido ? (
            <Alert icon={CircleAlert} id="exportacao-titular-erro" variant="destructive">
              <p>
                <span className="font-medium">{TEXTOS.erroTitulo}. </span>
                {estado.texto}
              </p>
            </Alert>
          ) : null}

          <ApiErrorAlert error={erroDaApi} id="exportacao-titular-erro" title={TEXTOS.erroTitulo} />
        </div>

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>
            {TEXTOS.fechar}
          </DialogClose>
          <TrocaDeConteudo chave={String(estado.estado === 'pronto')} deslocar={false}>
            {estado.estado === 'pronto' ? (
              <Button
                aria-busy={baixar.isPending}
                disabled={baixar.isPending}
                loading={baixar.isPending}
                loadingText={TEXTOS.gerando}
                onClick={baixarArquivo}
                type="button"
              >
                {TEXTOS.baixar}
              </Button>
            ) : (
              <Button
                aria-busy={preparando}
                disabled={preparando}
                loading={preparando}
                loadingText={TEXTOS.gerando}
                onClick={gerar}
                type="button"
              >
                {TEXTOS.gerar}
              </Button>
            )}
          </TrocaDeConteudo>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
