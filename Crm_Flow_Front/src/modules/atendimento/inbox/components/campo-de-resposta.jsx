/**
 * @file Campo de resposta da conversa: texto livre dentro da janela de 24 h; fora dela, o aviso
 * com o caminho para o template (S1-F04). Anexo de mídia reservado ao S1-E04-front.
 */
import { useId, useState } from 'react';
import { Clock, LayoutTemplate, Paperclip, SendHorizontal } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { useEnviarMensagem } from '../hooks/use-inbox';
import { janelaDoErro, rotuloDaJanela } from '../lib/inbox';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';

/**
 * Fora da janela só template aprovado sai. O envio de template pelo inbox é do S1-F04: o botão
 * fica visível e desligado até lá.
 *
 * @param {{ nuncaAbriu: boolean, id: string }} props
 */
function AvisoDaJanelaFechada({ nuncaAbriu, id }) {
  return (
    <Alert icon={Clock} id={id} variant="warning">
      <div className="grid gap-2 text-foreground">
        <div className="grid gap-0.5">
          <p className="font-medium">{T.janelaFechadaTitulo}</p>
          <p className="leading-relaxed text-muted-foreground">
            {nuncaAbriu ? T.janelaNuncaAberta : T.janelaFechada}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            aria-describedby={`${id}-breve`}
            disabled
            size="sm"
            type="button"
            variant="outline"
          >
            <LayoutTemplate aria-hidden="true" data-icon="inline-start" />
            {T.enviarTemplate}
          </Button>
          <Badge id={`${id}-breve`} variant="outline">
            Em breve
          </Badge>
          <span className="sr-only">{T.templateEmBreve}</span>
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
 * }} props  `podeEnviar: false` para o MASTER (lê, mas não responde ao cliente).
 */
export function CampoDeResposta({ conversaId, janela, podeEnviar }) {
  const [texto, setTexto] = useState('');
  const envio = useEnviarMensagem(conversaId);
  const id = useId();
  const campoId = `${id}-resposta`;
  const avisoId = `${id}-janela`;
  const dicaId = `${id}-dica`;
  const fechadaPeloEnvio = janelaDoErro(envio.error) !== undefined;
  const bloqueada = !janela.aberta;
  const vazio = texto.trim().length === 0;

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

  return (
    <div className="grid shrink-0 gap-2 border-t border-border px-3 py-3">
      {bloqueada && <AvisoDaJanelaFechada id={avisoId} nuncaAbriu={janela.nuncaAbriu} />}
      {envio.error && !fechadaPeloEnvio && (
        <ApiErrorAlert error={envio.error} title={T.erroEnvio} />
      )}
      <Form className="grid gap-1.5" onSubmit={enviar}>
        <Label className="sr-only" htmlFor={campoId}>
          {T.campoResposta}
        </Label>
        <div className="flex items-end gap-2">
          <Button
            aria-describedby={dicaId}
            aria-label={T.anexar}
            disabled
            size="icon"
            type="button"
            variant="ghost"
          >
            <Paperclip aria-hidden="true" />
          </Button>
          <Textarea
            aria-describedby={bloqueada ? avisoId : dicaId}
            className="max-h-40 min-h-10 flex-1 resize-none"
            disabled={bloqueada}
            id={campoId}
            onChange={(evento) => setTexto(evento.target.value)}
            placeholder={T.placeholderResposta}
            rows={1}
            value={texto}
          />
          <Button
            disabled={bloqueada || vazio}
            loading={envio.isPending}
            loadingText={T.enviando}
            type="submit"
          >
            <SendHorizontal aria-hidden="true" data-icon="inline-start" />
            {T.enviar}
          </Button>
        </div>
        <p className="text-2xs text-muted-foreground" id={dicaId}>
          {janela.aberta && janela.ate ? `${rotuloDaJanela(janela.ate)} ` : ''}
          {T.atalhoEnviar} {T.anexarEmBreve}
        </p>
      </Form>
    </div>
  );
}
