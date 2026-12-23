/**
 * @file Diálogo "Fonte da resposta" (S2-C04): de onde o bot tirou uma resposta, em seções com
 * documento e página, rotina, regras do dono, FAQ, dados fixos e catálogo. Só títulos e trechos
 * curtos; o back confere papel e visibilidade.
 */
import { CircleAlert } from 'lucide-react';

import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Alert } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';

import { useFonteDaMensagem } from '../hooks/use-fonte-da-mensagem';
import { secoesDaFonte, TEXTOS_FONTE as T } from '../lib/fonte-da-resposta';
import { FonteDaRespostaSecoes } from './fonte-da-resposta-secoes';

/** @param {{ aberto: boolean, onOpenChange: (aberto: boolean) => void, descricao: string,
 *   children: import('react').ReactNode }} props */
function Moldura({ aberto, onOpenChange, descricao, children }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={aberto}>
      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{T.titulo}</DialogTitle>
          <DialogDescription>{descricao}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/**
 * A fonte da consulta à base (S3-D06): os documentos já vieram com a resposta.
 *
 * @param {{ aberto: boolean, onOpenChange: (aberto: boolean) => void, descricao: string,
 *   fonte: { documentos: object[] } }} props
 */
export function FonteDaConsultaDialog({ aberto, onOpenChange, descricao, fonte }) {
  return (
    <Moldura aberto={aberto} descricao={descricao} onOpenChange={onOpenChange}>
      <FonteDaRespostaSecoes secoes={secoesDaFonte(fonte)} />
    </Moldura>
  );
}

/**
 * @param {{
 *   aberto: boolean,
 *   onOpenChange: (aberto: boolean) => void,
 *   conversaId: string,
 *   mensagemId: string,
 * }} props
 */
export function FonteDaRespostaDialog({ aberto, onOpenChange, conversaId, mensagemId }) {
  const fonte = useFonteDaMensagem(conversaId, mensagemId, { ativo: aberto });
  const secoes = secoesDaFonte(fonte.data);
  const semFontes = fonte.isSuccess && secoes.length === 0;
  const semRegistro = fonte.error?.status === 404;

  return (
    <Moldura aberto={aberto} descricao={T.descricao} onOpenChange={onOpenChange}>
      <TrocaDeConteudo chave={fonte.status} className="grid gap-4">
        {fonte.isPending && (
          <div aria-live="polite" className="grid gap-2" role="status">
            <span className="sr-only">{T.carregando}</span>
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-16 w-full" />
          </div>
        )}

        {semRegistro && <p className="text-sm text-muted-foreground">{T.semRegistro}</p>}

        {fonte.isError && !semRegistro && (
          <Alert icon={CircleAlert} variant="destructive">
            <p className="text-sm font-medium">{T.erroTitulo}</p>
            <p className="mt-0.5 text-sm opacity-90">{fonte.error?.message ?? T.erroTitulo}</p>
          </Alert>
        )}

        {semFontes && <p className="text-sm text-muted-foreground">{T.semFontes}</p>}

        <FonteDaRespostaSecoes secoes={secoes} />
      </TrocaDeConteudo>
    </Moldura>
  );
}
