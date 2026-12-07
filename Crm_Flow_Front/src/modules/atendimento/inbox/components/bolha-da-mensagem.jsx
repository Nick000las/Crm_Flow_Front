/**
 * @file Bolha de uma mensagem da conversa: texto, mídia (com a transcrição do áudio abaixo do
 * player), template, autor, hora, tique de entrega e o motivo do erro em português.
 */
import { CircleAlert, File, FileText, Image, LayoutTemplate, Mic, Video } from 'lucide-react';

import { cn } from '@/lib/utils';

import { DIRECOES, TIPOS_DA_MENSAGEM, TIQUES } from '../constants';
import { horaDaMensagem, nomeDoAutor, rotuloDoTique, tiqueDaMensagem } from '../lib/inbox';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';
import { TiqueDeEntrega } from './tique-de-entrega';

const ICONES_DA_MIDIA = Object.freeze({
  [TIPOS_DA_MENSAGEM.IMAGEM]: Image,
  [TIPOS_DA_MENSAGEM.AUDIO]: Mic,
  [TIPOS_DA_MENSAGEM.VIDEO]: Video,
  [TIPOS_DA_MENSAGEM.DOCUMENTO]: FileText,
});

/**
 * A mídia ainda sem prévia: o back não expõe a URL assinada do arquivo para o inbox (ver
 * `docs`). Mostra tipo, nome e se o arquivo está disponível.
 *
 * @param {{ mensagem: import('../api/inbox.api').Mensagem }} props
 */
function Midia({ mensagem }) {
  const { midia, tipo } = mensagem;
  const Icone = ICONES_DA_MIDIA[tipo] ?? File;

  return (
    <div
      className="surface-subtle flex min-w-48 items-center gap-2.5 rounded-lg px-2.5 py-2"
      data-midia={tipo}
    >
      <Icone aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      <span className="grid min-w-0 gap-0.5">
        <span className="truncate text-sm font-medium">
          {midia?.nome || T.tipos[tipo] || T.tipos.outro}
        </span>
        <span className="text-2xs text-muted-foreground">
          {midia && !midia.disponivel ? T.midiaIndisponivel : T.previaEmBreve}
        </span>
      </span>
    </div>
  );
}

/** @param {{ mensagem: import('../api/inbox.api').Mensagem }} props */
function Conteudo({ mensagem }) {
  const { tipo, conteudo, transcricao, template } = mensagem;
  const temMidia = Boolean(ICONES_DA_MIDIA[tipo]) || Boolean(mensagem.midia);

  if (tipo === TIPOS_DA_MENSAGEM.OUTRO) {
    return <p className="text-sm text-muted-foreground italic">{T.naoSuportada}</p>;
  }

  return (
    <div className="grid gap-1.5">
      {template && (
        <p className="flex items-center gap-1 text-2xs text-muted-foreground">
          <LayoutTemplate aria-hidden="true" className="size-3" />
          {T.tipos.template}: {template.nome}
        </p>
      )}
      {temMidia && <Midia mensagem={mensagem} />}
      {transcricao && (
        <div className="grid gap-0.5" data-transcricao="">
          <p className="meta-label text-muted-foreground">{T.transcricao}</p>
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{transcricao}</p>
        </div>
      )}
      {conteudo && (
        <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{conteudo}</p>
      )}
    </div>
  );
}

/**
 * @param {{
 *   mensagem: import('../api/inbox.api').Mensagem,
 *   usuarioLogadoId?: string,
 * }} props
 */
export function BolhaDaMensagem({ mensagem, usuarioLogadoId }) {
  const saida = mensagem.direcao === DIRECOES.SAIDA;
  const tique = tiqueDaMensagem(mensagem);
  const falhou = tique === TIQUES.FALHOU;
  const autor = saida ? nomeDoAutor(mensagem.autor, usuarioLogadoId) : null;
  const motivoId = `motivo-${mensagem.id}`;

  return (
    <li
      className={cn('flex flex-col gap-1', saida ? 'items-end' : 'items-start')}
      data-mensagem-id={mensagem.id}
      data-tique={tique ?? undefined}
    >
      <div
        aria-describedby={mensagem.erroMotivo ? motivoId : undefined}
        className={cn(
          'grid max-w-[min(32rem,85%)] gap-1 rounded-xl border px-3 py-2',
          saida ? 'border-primary/15 bg-primary/8' : 'border-border bg-card',
          falhou && 'border-destructive/30',
        )}
      >
        {autor && <p className="text-2xs font-medium text-muted-foreground">{autor}</p>}
        <Conteudo mensagem={mensagem} />
        <p className="flex items-center justify-end gap-1 text-2xs text-muted-foreground tabular-nums">
          <time dateTime={mensagem.criadaEm}>{horaDaMensagem(mensagem.criadaEm)}</time>
          <TiqueDeEntrega tique={tique} />
        </p>
      </div>
      {mensagem.erroMotivo && (
        <p
          className={cn(
            'flex max-w-[min(32rem,85%)] items-start gap-1 text-xs',
            falhou ? 'text-destructive' : 'text-muted-foreground',
          )}
          id={motivoId}
        >
          {falhou && <CircleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />}
          <span>
            {falhou && <span className="font-medium">{rotuloDoTique(tique)}. </span>}
            <span className="sr-only">{T.motivoDoErro}: </span>
            {mensagem.erroMotivo}
          </span>
        </p>
      )}
    </li>
  );
}
