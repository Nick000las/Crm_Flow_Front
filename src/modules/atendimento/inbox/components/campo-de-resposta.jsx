/**
 * @file Campo de resposta da conversa: texto livre dentro da janela de 24 h; fora dela, o aviso
 * com o caminho para o template (S1-F04). Anexo de imagem, áudio e documento com prévia e legenda
 * (S1-E04-front): o arquivo chega por escolha, arrasto ou colagem, tratados em `ConversaAberta`.
 */
import { useId, useRef, useState } from 'react';
import { BookOpenText, Clock, Paperclip, Plus, SendHorizontal, X } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/hooks/useAuth';
import { isMacPlatform } from '@/lib/keyboard-shortcuts';
import { cn } from '@/lib/utils';

import { ACCEPT_DO_ANEXO } from '../anexo-constants';
import { useGravadorDeAudio } from '../hooks/use-gravador-de-audio';
import { useEnviarAnexo, useEnviarMensagem } from '../hooks/use-inbox';
import { useRespostasRapidasNoCampo } from '../hooks/use-respostas-rapidas';
import { arquivosDaLista } from '../lib/anexo';
import { rotuloDoModificador } from '../lib/atalhos';
import { comRespostaDaBase, podeUsarCopiloto } from '../lib/copiloto';
import { TEXTOS_COPILOTO } from '../lib/copiloto-textos';
import { janelaDoErro, rotuloDaJanela } from '../lib/inbox';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';
import { TEXTOS_RESPOSTAS_RAPIDAS as TR } from '../lib/respostas-rapidas-textos';
import { AssistenteDoCompositor } from './assistente-do-compositor';
import { BotaoDeNotaInterna } from './botao-de-nota-interna';
import { BotaoEnviarDaBiblioteca } from './botao-enviar-da-biblioteca';
import { BotaoEnviarTemplate } from './botao-enviar-template';
import { ConsultaABase } from './consulta-a-base';
import { BarraDeGravacao, BotaoDeGravar } from './gravador-de-audio';
import { PreviaDoAnexo } from './previa-do-anexo';
import { SugestoesDeRespostaRapida } from './sugestoes-de-resposta-rapida';

/**
 * Fora da janela só template aprovado sai (S1-F04).
 *
 * @param {{ conversaId: string, nuncaAbriu: boolean, id: string }} props
 */
function AvisoDaJanelaFechada({ conversaId, nuncaAbriu, id }) {
  return (
    <Alert icon={Clock} id={id} variant="warning">
      <div className="grid gap-2 text-foreground">
        <div className="grid gap-0.5">
          <p className="font-medium">{T.janelaFechadaTitulo}</p>
          <p className="leading-relaxed text-muted-foreground">
            {nuncaAbriu ? T.janelaNuncaAberta : T.janelaFechada}
          </p>
        </div>
        <div>
          <BotaoEnviarTemplate conversaId={conversaId} />
        </div>
      </div>
    </Alert>
  );
}

/**
 * @param {{
 *   conversaId: string,
 *   janela: ReturnType<typeof import('../lib/inbox').estadoDaJanela>,
 *   podeEnviar: boolean,
 *   anexo?: File | null,
 *   aviso?: string | null,
 *   onAnexo?: (arquivo: File | null) => void,
 *   onArquivos?: (arquivos: File[]) => void,
 *   onAviso?: (aviso: string | null) => void,
 * }} props  `podeEnviar: false` para o MASTER (lê, mas não responde ao cliente). O anexo e o
 *   aviso de validação vivem em `ConversaAberta`, que também recebe o arrasto e a colagem.
 */
export function CampoDeResposta({
  conversaId,
  janela,
  podeEnviar,
  anexo = null,
  aviso = null,
  onAnexo = () => {},
  onArquivos = () => {},
  onAviso = () => {},
}) {
  const [texto, setTexto] = useState('');
  const [consultando, setConsultando] = useState(false);
  // Na coluna estreita os botões extras ficam atrás do "+", para o campo e o "Enviar" caberem na tela.
  const [maisOpcoes, setMaisOpcoes] = useState(false);
  const { user } = useAuth();
  const consultaId = useId();
  const envio = useEnviarMensagem(conversaId);
  const envioDoAnexo = useEnviarAnexo(conversaId);
  const seletorRef = useRef(null);
  const id = useId();
  const campoId = `${id}-resposta`;
  const avisoId = `${id}-janela`;
  const dicaId = `${id}-dica`;
  const fechadaPeloEnvio = janelaDoErro(envio.error) !== undefined;
  const enviandoAnexo = envioDoAnexo.isPending;
  const bloqueada = !janela.aberta;
  const vazio = texto.trim().length === 0;
  const mac = isMacPlatform();
  const modificador = rotuloDoModificador(mac);
  // S2-G03: o "/" do campo abre as respostas rápidas (só com o campo liberado).
  // S2-G06: gravar áudio vira o anexo (prévia para ouvir); solta o microfone ao trocar de conversa.
  const gravador = useGravadorDeAudio({
    ativo: podeEnviar && !bloqueada,
    chave: conversaId,
    aoGravar: (arquivo) => {
      onAviso(null);
      onAnexo(arquivo);
    },
  });
  const sugestoes = useRespostasRapidasNoCampo({
    conversaId,
    texto,
    onTexto: setTexto,
    ativo: podeEnviar && !bloqueada,
  });

  if (!podeEnviar) {
    return (
      <div className="shrink-0 border-t border-border px-3 py-3 text-sm text-muted-foreground">
        {T.somenteLeitura}
      </div>
    );
  }

  function enviar(evento) {
    evento.preventDefault();

    if (bloqueada || vazio || envio.isPending) {
      return;
    }

    envio.mutate(texto.trim(), { onSuccess: () => setTexto('') });
  }

  function cancelarAnexo() {
    envioDoAnexo.reset();
    onAviso(null);
    onAnexo(null);
  }

  function enviarAnexo(legenda) {
    onAviso(null);

    envioDoAnexo.mutate(
      { arquivo: anexo, legenda },
      {
        onSuccess: () => onAnexo(null),
        // Janela fechada: o aviso do campo já explica; não há o que reenviar.
        onError: (erro) => (janelaDoErro(erro) === undefined ? undefined : onAnexo(null)),
      },
    );
  }

  return (
    // `@container`: a quebra segue a largura da coluna, não a da janela. O padding centra em 56rem.
    <div className="@container flex shrink-0 flex-col gap-2 border-t border-border px-[max(0.75rem,calc(50%-28rem))] py-3">
      {aviso && (
        <Alert id={`${id}-aviso-anexo`} variant="warning">
          {aviso}
        </Alert>
      )}
      {/* Sempre montada, para a região falada não remontar. */}
      <BarraDeGravacao gravador={gravador} />
      <Recolhivel aberto={Boolean(anexo) && !bloqueada} className="-mt-2 min-w-0">
        <div className="pt-2">
          {anexo && (
            <PreviaDoAnexo
              arquivo={anexo}
              enviando={enviandoAnexo}
              erro={envioDoAnexo.error}
              etapa={envioDoAnexo.etapa}
              id={id}
              onCancelar={cancelarAnexo}
              onEnviar={enviarAnexo}
              onTrocar={() => seletorRef.current?.click()}
            />
          )}
        </div>
      </Recolhivel>
      <Recolhivel aberto={bloqueada} className="-mt-2">
        <div className="pt-2">
          <AvisoDaJanelaFechada
            conversaId={conversaId}
            id={avisoId}
            nuncaAbriu={janela.nuncaAbriu}
          />
        </div>
      </Recolhivel>
      {envio.error && !fechadaPeloEnvio && (
        <ApiErrorAlert error={envio.error} title={T.erroEnvio} />
      )}
      <Recolhivel aberto={consultando} className="-mt-2" id={consultaId}>
        <div className="pt-2">
          <ConsultaABase
            conversaId={conversaId}
            inserirDesabilitado={bloqueada}
            onInserir={(resposta) => setTexto((atual) => comRespostaDaBase(atual, resposta))}
          />
        </div>
      </Recolhivel>
      <SugestoesDeRespostaRapida sugestoes={sugestoes} />
      <Form className="grid gap-1.5" onSubmit={enviar}>
        <Label className="sr-only" htmlFor={campoId}>
          {T.campoResposta}
        </Label>
        <div className="flex flex-wrap items-end gap-2 @lg:flex-nowrap">
          <Button
            aria-controls={`${id}-extras`}
            aria-expanded={maisOpcoes}
            aria-label={maisOpcoes ? T.menosOpcoes : T.maisOpcoes}
            className="@sm:hidden pointer-coarse:size-11"
            onClick={() => setMaisOpcoes((aberto) => !aberto)}
            size="icon"
            type="button"
            variant="outline"
          >
            {maisOpcoes ? <X aria-hidden="true" /> : <Plus aria-hidden="true" />}
          </Button>
          <div
            className={cn(
              '@sm:contents',
              maisOpcoes
                ? 'flow-aparece @max-sm:order-first @max-sm:flex @max-sm:basis-full @max-sm:flex-wrap @max-sm:gap-2'
                : '@max-sm:hidden',
            )}
            id={`${id}-extras`}
          >
            <Button
              aria-describedby={dicaId}
              aria-label={T.anexar}
              disabled={bloqueada || enviandoAnexo}
              onClick={() => seletorRef.current?.click()}
              size="icon"
              type="button"
              variant="ghost"
            >
              <Paperclip aria-hidden="true" />
            </Button>
            <BotaoDeGravar desabilitado={bloqueada || enviandoAnexo} gravador={gravador} />
            <BotaoEnviarDaBiblioteca
              conversaId={conversaId}
              desabilitado={bloqueada || enviandoAnexo}
            />
            <BotaoDeNotaInterna conversaId={conversaId} />
          </div>
          <Input
            accept={ACCEPT_DO_ANEXO}
            aria-hidden="true"
            className="hidden"
            data-seletor-de-anexo=""
            onChange={(evento) => {
              onArquivos(arquivosDaLista(evento.target.files));
              // Permite escolher o mesmo arquivo de novo.
              evento.target.value = '';
            }}
            ref={seletorRef}
            tabIndex={-1}
            type="file"
          />
          <Textarea
            {...sugestoes.ariaDoCampo}
            aria-describedby={bloqueada ? avisoId : dicaId}
            aria-keyshortcuts={mac ? 'Meta+Enter' : 'Control+Enter'}
            className="field-sizing-content h-auto max-h-32 min-h-10 min-w-0 flex-1 resize-none wrap-anywhere @max-lg:order-first @max-lg:basis-full @lg:max-h-40 @lg:basis-0"
            data-campo-de-resposta=""
            disabled={bloqueada}
            id={campoId}
            onChange={(evento) => setTexto(evento.target.value)}
            onKeyDown={sugestoes.aoTeclar}
            placeholder={T.placeholderResposta}
            rows={1}
            value={texto}
          />
          <Tooltip>
            <TooltipTrigger render={<span className="ml-auto inline-flex" />}>
              <Button
                disabled={bloqueada || vazio}
                loading={envio.isPending}
                loadingText={T.enviando}
                type="submit"
              >
                <SendHorizontal aria-hidden="true" data-icon="inline-start" />
                {T.enviar}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{`${T.enviar} (${modificador} + Enter)`}</TooltipContent>
          </Tooltip>
        </div>
        <div className={cn(maisOpcoes ? 'flow-aparece' : '@max-sm:hidden')}>
          <AssistenteDoCompositor
            conversaId={conversaId}
            desabilitado={bloqueada || enviandoAnexo || envio.isPending}
            onTexto={setTexto}
            texto={texto}
          >
            {podeUsarCopiloto(user?.role) && (
              <Button
                aria-controls={consultando ? consultaId : undefined}
                aria-expanded={consultando}
                onClick={() => setConsultando((aberta) => !aberta)}
                size="xs"
                type="button"
                variant="outline"
              >
                <BookOpenText aria-hidden="true" data-icon="inline-start" />
                {TEXTOS_COPILOTO.consulta.abrir}
              </Button>
            )}
          </AssistenteDoCompositor>
        </div>
        <p className="text-2xs text-muted-foreground" id={dicaId}>
          {janela.aberta && janela.ate ? `${rotuloDaJanela(janela.ate)} ` : ''}
          {/* Coluna estreita (celular, tablet): a dica de atalhos só ocuparia a conversa. */}
          <span className="@max-lg:sr-only">
            {T.atalhoEnviar(modificador)} {T.anexarDica} {TR.dicaDoComando}
          </span>
        </p>
      </Form>
    </div>
  );
}
