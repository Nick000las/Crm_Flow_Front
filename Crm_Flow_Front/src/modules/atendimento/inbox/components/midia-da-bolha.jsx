/**
 * @file Mídia dentro da bolha (S1-E04-front, com o endpoint do S1-E05): busca a URL só quando a
 * bolha aparece e mostra a miniatura da imagem (abre maior), o player do áudio ou o link do
 * documento. A URL expira e é renovada pelo hook; 404/410 viram "Arquivo indisponível".
 */
import { useRef, useState } from 'react';
import { ExternalLink, File, FileText, Image, Mic, Video } from 'lucide-react';

import { TextoCortado } from '@/components/texto-cortado';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

import { STATUS_MIDIA_INDISPONIVEL } from '../anexo-constants';
import { TIPOS_DA_MENSAGEM } from '../constants';
import { useAoAparecer } from '../hooks/use-ao-aparecer';
import { useMidiaDaMensagem } from '../hooks/use-inbox';
import { formatarTamanho } from '../lib/anexo';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';

const ICONES_DA_MIDIA = Object.freeze({
  [TIPOS_DA_MENSAGEM.IMAGEM]: Image,
  [TIPOS_DA_MENSAGEM.AUDIO]: Mic,
  [TIPOS_DA_MENSAGEM.VIDEO]: Video,
  [TIPOS_DA_MENSAGEM.DOCUMENTO]: FileText,
});

/** Cartão de texto: ícone, nome e uma linha de estado (carregando, indisponível, tamanho). */
function Cartao({ tipo, nome, detalhe, children }) {
  const Icone = ICONES_DA_MIDIA[tipo] ?? File;

  return (
    <div
      className="surface-subtle flex min-w-48 items-center gap-2.5 rounded-lg px-2.5 py-2"
      data-midia={tipo}
    >
      <Icone aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      <span className="grid min-w-0 gap-0.5">
        <TextoCortado className="truncate text-sm font-medium">{nome}</TextoCortado>
        {detalhe && <span className="text-2xs text-muted-foreground">{detalhe}</span>}
        {children}
      </span>
    </div>
  );
}

/** @param {{ url: string, nome: string }} props */
function ImagemAmpliavel({ url, nome }) {
  const [aberta, setAberta] = useState(false);

  return (
    <>
      <button
        aria-label={`${T.abrirImagem}: ${nome}`}
        className="block cursor-zoom-in overflow-hidden rounded-lg border border-border focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        data-midia="imagem"
        onClick={() => setAberta(true)}
        type="button"
      >
        <img alt={nome} className="max-h-48 max-w-full object-cover" loading="lazy" src={url} />
      </button>
      <Dialog onOpenChange={setAberta} open={aberta}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="wrap-anywhere pr-8">{nome}</DialogTitle>
          </DialogHeader>
          <img alt={nome} className="max-h-[75dvh] w-full rounded-md object-contain" src={url} />
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * @param {{
 *   conversaId: string,
 *   mensagem: import('../api/inbox.api').Mensagem,
 * }} props  A transcrição do áudio fica por conta da bolha, logo abaixo.
 */
export function MidiaDaBolha({ conversaId, mensagem }) {
  const { midia, tipo } = mensagem;
  const alvoRef = useRef(null);
  const [visivel, setVisivel] = useState(false);
  const semArquivo = midia?.disponivel === false;
  const rotulo = midia?.nome || T.tipos[tipo] || T.tipos.outro;

  useAoAparecer(alvoRef, () => setVisivel(true), { ativo: !visivel && !semArquivo });

  const consulta = useMidiaDaMensagem(conversaId, mensagem.id, visivel && !semArquivo);
  const dados = consulta.data;
  const nome = dados?.nome || rotulo;
  const indisponivel = semArquivo || STATUS_MIDIA_INDISPONIVEL.includes(consulta.error?.status);

  let corpo;

  if (indisponivel) {
    corpo = <Cartao detalhe={T.midiaIndisponivel} nome={rotulo} tipo={tipo} />;
  } else if (consulta.error && !dados) {
    corpo = (
      <Cartao detalhe={T.midiaIndisponivel} nome={rotulo} tipo={tipo}>
        <Button
          className="w-fit"
          onClick={() => void consulta.refetch()}
          size="xs"
          type="button"
          variant="ghost"
        >
          {T.tentarDeNovo}
        </Button>
      </Cartao>
    );
  } else if (!dados) {
    corpo = <Cartao detalhe={T.carregandoMidia} nome={rotulo} tipo={tipo} />;
  } else if (tipo === TIPOS_DA_MENSAGEM.IMAGEM) {
    corpo = <ImagemAmpliavel nome={nome} url={dados.url} />;
  } else if (tipo === TIPOS_DA_MENSAGEM.AUDIO) {
    corpo = (
      <audio
        aria-label={nome}
        className="w-full max-w-72"
        controls
        data-midia="audio"
        src={dados.url}
      />
    );
  } else {
    corpo = (
      <Cartao
        detalhe={dados.tamanho ? formatarTamanho(dados.tamanho) : null}
        nome={nome}
        tipo={tipo}
      >
        <a
          className="inline-flex w-fit items-center gap-1 text-xs font-medium text-primary underline-offset-2 hover:underline"
          href={dados.url}
          rel="noopener noreferrer"
          target="_blank"
        >
          {T.abrirArquivo}
          <ExternalLink aria-hidden="true" className="size-3" />
        </a>
      </Cartao>
    );
  }

  return <div ref={alvoRef}>{corpo}</div>;
}
