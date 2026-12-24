/**
 * @file Prévia do anexo antes de enviar (S1-E04-front, INB-09): imagem, áudio ou documento com
 * nome e tamanho, legenda opcional, progresso das duas etapas do envio e Enviar/Cancelar.
 */
import { useEffect, useMemo, useState } from 'react';
import { FileText, Mic, SendHorizontal, X } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { ETAPAS_DO_ENVIO, LEGENDA_MAXIMA, MIDIAS_DO_ANEXO } from '../anexo-constants';
import { aceitaLegenda, formatarTamanho, legendaLonga, validarAnexo } from '../lib/anexo';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';

/** URL local do arquivo para a prévia; liberada ao trocar ou fechar. */
function useUrlLocal(arquivo, ativo) {
  const url = useMemo(() => (ativo ? URL.createObjectURL(arquivo) : null), [arquivo, ativo]);

  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url]);

  return url;
}

/** @param {{ etapa: string | null }} props */
function Progresso({ etapa }) {
  const naMensagem = etapa === ETAPAS_DO_ENVIO.MENSAGEM;
  const valor = naMensagem ? 85 : 40;
  const texto = naMensagem ? T.anexo.etapaMensagem : T.anexo.etapaArquivo;

  return (
    <div className="grid gap-1">
      <div
        aria-label={T.anexo.progresso}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={valor}
        aria-valuetext={texto}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-(--motion-duration-slow)"
          style={{ width: `${valor}%` }}
        />
      </div>
      <p className="text-2xs text-muted-foreground" role="status">
        {texto}
      </p>
    </div>
  );
}

/**
 * @param {{
 *   arquivo: File,
 *   etapa: string | null,
 *   enviando: boolean,
 *   erro: unknown,
 *   id: string,
 *   onCancelar: () => void,
 *   onEnviar: (legenda: string) => void,
 *   onTrocar: () => void,
 * }} props
 */
export function PreviaDoAnexo({
  arquivo,
  etapa,
  enviando,
  erro,
  id,
  onCancelar,
  onEnviar,
  onTrocar,
}) {
  const [legenda, setLegenda] = useState('');
  const validacao = validarAnexo(arquivo);
  const midia = validacao.ok ? validacao.midia : MIDIAS_DO_ANEXO.DOCUMENTO;
  const url = useUrlLocal(arquivo, validacao.ok && midia !== MIDIAS_DO_ANEXO.DOCUMENTO);
  const comLegenda = aceitaLegenda(midia);
  const longa = comLegenda && legendaLonga(legenda);
  const legendaId = `${id}-legenda`;

  return (
    <section
      aria-label={T.anexo.titulo}
      className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3"
      data-previa-anexo={midia}
    >
      <div className="flex items-start gap-3">
        {midia === MIDIAS_DO_ANEXO.IMAGEM && url && (
          <img
            alt={arquivo.name}
            className="max-h-40 max-w-[min(14rem,45%)] rounded-md border border-border object-contain"
            src={url}
          />
        )}
        {midia === MIDIAS_DO_ANEXO.AUDIO && (
          <Mic aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
        )}
        {midia === MIDIAS_DO_ANEXO.DOCUMENTO && (
          <FileText aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
        )}
        <div className="grid min-w-0 flex-1 gap-1">
          <TextoCortado as="p" className="truncate text-sm font-medium" data-previa-nome="">
            {arquivo.name}
          </TextoCortado>
          <p className="text-2xs text-muted-foreground tabular-nums">
            {T.tipos[midia]} · {formatarTamanho(arquivo.size)}
          </p>
          {midia === MIDIAS_DO_ANEXO.AUDIO && url && (
            <audio className="w-full max-w-72" controls src={url} />
          )}
        </div>
        <Button
          aria-label={T.anexo.cancelar}
          disabled={enviando}
          onClick={onCancelar}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <X aria-hidden="true" />
        </Button>
      </div>

      {comLegenda ? (
        <div className="grid gap-1">
          <Label className="text-xs" htmlFor={legendaId}>
            {T.anexo.legenda}
          </Label>
          <Input
            aria-describedby={longa ? `${legendaId}-erro` : undefined}
            aria-invalid={longa || undefined}
            disabled={enviando}
            id={legendaId}
            onChange={(evento) => setLegenda(evento.target.value)}
            value={legenda}
          />
          <FieldError
            id={`${legendaId}-erro`}
            message={longa ? T.anexo.legendaLonga(LEGENDA_MAXIMA) : null}
          />
        </div>
      ) : (
        <p className="text-2xs text-muted-foreground">{T.anexo.semLegendaNoAudio}</p>
      )}

      <Recolhivel aberto={enviando} className="-mt-2">
        <div className="pt-2">
          <Progresso etapa={etapa} />
        </div>
      </Recolhivel>
      {erro && !enviando && <ApiErrorAlert error={erro} title={T.anexo.erro} />}

      <div className="flex justify-end gap-2">
        <Button disabled={enviando} onClick={onTrocar} size="sm" type="button" variant="ghost">
          {T.anexo.trocar}
        </Button>
        <Button disabled={enviando} onClick={onCancelar} size="sm" type="button" variant="outline">
          {T.anexo.cancelar}
        </Button>
        <Button
          disabled={!validacao.ok || longa}
          loading={enviando}
          loadingText={T.enviando}
          onClick={() => onEnviar(legenda)}
          size="sm"
          type="button"
        >
          <SendHorizontal aria-hidden="true" data-icon="inline-start" />
          {T.anexo.enviarArquivo}
        </Button>
      </div>
    </section>
  );
}
