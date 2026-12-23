/**
 * @file Bolha de uma mensagem da conversa: texto, mídia (com a transcrição do áudio abaixo do
 * player e a nota do que o bot leu abaixo da foto ou do PDF), template, autor, hora, tique de entrega e o motivo do erro em português.
 */
import { useState } from 'react';
import { CircleAlert, FileText, LayoutTemplate, Quote } from 'lucide-react';

import { useMontadoAteSair } from '@/components/motion/use-montado-ate-sair';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { AUTORES, DIRECOES, TIPOS_DA_MENSAGEM, TIQUES } from '../constants';
import { TEXTOS_FONTE } from '../lib/fonte-da-resposta';
import { horaDaMensagem, nomeDoAutor, rotuloDoTique, tiqueDaMensagem } from '../lib/inbox';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';
import { rotuloDoOrcamentoEnviado } from '../lib/orcamento-enviado';
import { FonteDaRespostaDialog } from './fonte-da-resposta-dialog';
import { useMarcaOfensiva } from './marca-ofensiva';
import { MidiaDaBolha } from './midia-da-bolha';
import { NotaDaLeitura } from './nota-da-leitura';
import { TiqueDeEntrega } from './tique-de-entrega';

const TIPOS_COM_MIDIA = Object.freeze([
  TIPOS_DA_MENSAGEM.IMAGEM,
  TIPOS_DA_MENSAGEM.AUDIO,
  TIPOS_DA_MENSAGEM.VIDEO,
  TIPOS_DA_MENSAGEM.DOCUMENTO,
]);

/** @param {{ conversaId: string, mensagem: import('../api/inbox.api').Mensagem }} props */
function Conteudo({ conversaId, mensagem }) {
  const { tipo, conteudo, transcricao, template, leituraDaImagem } = mensagem;
  const temMidia = TIPOS_COM_MIDIA.includes(tipo) || Boolean(mensagem.midia);
  const orcamentoEnviado = rotuloDoOrcamentoEnviado(mensagem.orcamentoEnviado);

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
      {orcamentoEnviado && (
        <p
          className="flex items-center gap-1 text-2xs text-muted-foreground"
          data-orcamento-enviado=""
        >
          <FileText aria-hidden="true" className="size-3" />
          {orcamentoEnviado}
        </p>
      )}
      {temMidia && <MidiaDaBolha conversaId={conversaId} mensagem={mensagem} />}
      {leituraDaImagem && <NotaDaLeitura leitura={leituraDaImagem} />}
      {transcricao && (
        <div className="grid gap-0.5" data-transcricao="">
          <p className="meta-label text-muted-foreground">{T.transcricao}</p>
          <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap">{transcricao}</p>
        </div>
      )}
      {conteudo && (
        <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap">{conteudo}</p>
      )}
    </div>
  );
}

/**
 * @param {{
 *   mensagem: import('../api/inbox.api').Mensagem,
 *   conversaId: string,
 *   usuarioLogadoId?: string,
 *   itemAnimado?: string,
 * }} props  `itemAnimado`: a chave do item na `ListaAnimada`.
 */
export function BolhaDaMensagem({ mensagem, conversaId, usuarioLogadoId, itemAnimado }) {
  const saida = mensagem.direcao === DIRECOES.SAIDA;
  const tique = tiqueDaMensagem(mensagem);
  const falhou = tique === TIQUES.FALHOU;
  const autor = saida ? nomeDoAutor(mensagem.autor, usuarioLogadoId) : null;
  const motivoId = `motivo-${mensagem.id}`;
  // `temFonte` vem do back: sem registro, o botão não aparece.
  const comFonte = saida && mensagem.autor?.tipo === AUTORES.BOT && mensagem.temFonte !== false;
  const [fonteAberta, setFonteAberta] = useState(false);
  const fonteMontada = useMontadoAteSair(fonteAberta);
  const ofensiva = useMarcaOfensiva({ conversaId, mensagem });

  return (
    <li
      className={cn('group flex flex-col gap-1', saida ? 'items-end' : 'items-start')}
      data-item-animado={itemAnimado}
      data-mensagem-id={mensagem.id}
      data-tique={tique ?? undefined}
    >
      <div
        aria-describedby={mensagem.erroMotivo ? motivoId : undefined}
        className={cn(
          'grid max-w-[min(32rem,85%)] gap-1 rounded-xl border px-3 py-2',
          saida ? 'border-primary/15 bg-primary/8' : 'border-border bg-card',
          (falhou || ofensiva.marcada) && 'border-destructive/30',
        )}
      >
        {autor && <p className="text-2xs font-medium text-muted-foreground">{autor}</p>}
        <Conteudo conversaId={conversaId} mensagem={mensagem} />
        {ofensiva.aviso}
        <div className="flex items-center justify-end gap-1 text-2xs text-muted-foreground tabular-nums">
          {comFonte && (
            <Button
              aria-haspopup="dialog"
              className="mr-auto"
              onClick={() => setFonteAberta(true)}
              size="xs"
              title={TEXTOS_FONTE.botaoAjuda}
              type="button"
              variant="ghost"
            >
              <Quote aria-hidden="true" />
              {TEXTOS_FONTE.botao}
            </Button>
          )}
          {ofensiva.acao}
          <time dateTime={mensagem.criadaEm}>{horaDaMensagem(mensagem.criadaEm)}</time>
          <TiqueDeEntrega tique={tique} />
        </div>
      </div>
      {comFonte && fonteMontada && (
        <FonteDaRespostaDialog
          aberto={fonteAberta}
          conversaId={conversaId}
          mensagemId={mensagem.id}
          onOpenChange={setFonteAberta}
        />
      )}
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
