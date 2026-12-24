/**
 * @file Diálogo "Gerar link de WhatsApp" de um canal (S2-E05, CAN-06): número, origem (lista
 * curta ou livre) e mensagem inicial viram um `wa.me` com o código de origem, pronto para copiar.
 */
import { useId, useRef, useState } from 'react';
import { Copy, MessageCircle } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { Presenca } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Button, buttonVariants } from '@/components/ui/button';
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
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { ORIGENS_USUAIS } from '@/lib/origem-whatsapp';

import {
  montarLink,
  TAMANHO_MAXIMO_DA_MENSAGEM,
  validarLink,
  valoresIniciaisDoLink,
} from '../lib/link-whatsapp';
import { TEXTOS_LINK_WHATSAPP as T } from '../lib/link-whatsapp-textos';

const OUTRA = '__outra__';

/** Rótulo + controle + ajuda + erro, ligados por aria-describedby. */
function Campo({ id, label, ajuda, erro, children }) {
  const ajudaId = `${id}-ajuda`;
  const erroId = `${id}-erro`;
  const describedBy = [ajuda ? ajudaId : null, erro ? erroId : null].filter(Boolean).join(' ');

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        'aria-describedby': describedBy || undefined,
        'aria-invalid': erro ? true : undefined,
      })}
      {ajuda && (
        <p className="text-xs text-muted-foreground" id={ajudaId}>
          {ajuda}
        </p>
      )}
      <FieldError id={erroId} message={erro} />
    </div>
  );
}

/** Montado só com o diálogo aberto: cada abertura recomeça do número do canal. */
function FormLink({ canal }) {
  const prefixo = useId();
  const campoLink = useRef(null);
  const [valores, setValores] = useState(() => valoresIniciaisDoLink(canal));
  const [escolha, setEscolha] = useState('');
  const [aviso, setAviso] = useState('');
  const [mostrarErros, setMostrarErros] = useState(false);
  const id = (campo) => `${prefixo}-${campo}`;
  const erros = validarLink(valores);
  const link = montarLink(valores);
  const erroDe = (campo) => (mostrarErros ? erros[campo] : undefined);
  const origemLivre = escolha === OUTRA;

  function alterar(campo, valor) {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setAviso('');
  }

  function escolherOrigem(valor) {
    setEscolha(valor);
    alterar('origem', valor === OUTRA ? '' : valor);
  }

  async function copiar() {
    if (!link) {
      setMostrarErros(true);

      return;
    }

    try {
      await navigator.clipboard.writeText(link);
      setAviso(T.copiado);
    } catch {
      campoLink.current?.select();
      setAviso(T.copiarManual);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Campo ajuda={T.ajudaNumero} erro={erroDe('numero')} id={id('numero')} label={T.campoNumero}>
        {(props) => (
          <Input
            {...props}
            autoComplete="off"
            className="tabular-nums"
            inputMode="tel"
            onChange={(e) => alterar('numero', e.target.value)}
            value={valores.numero}
          />
        )}
      </Campo>

      <Campo
        ajuda={T.ajudaOrigem}
        erro={origemLivre ? undefined : erroDe('origem')}
        id={id('origem')}
        label={T.campoOrigem}
      >
        {(props) => (
          <NativeSelect {...props} onChange={(e) => escolherOrigem(e.target.value)} value={escolha}>
            <option value="">{T.origemEscolha}</option>
            {ORIGENS_USUAIS.map((origem) => (
              <option key={origem.codigo} value={origem.codigo}>
                {origem.rotulo}
              </option>
            ))}
            <option value={OUTRA}>{T.origemOutra}</option>
          </NativeSelect>
        )}
      </Campo>

      <Recolhivel aberto={origemLivre} className="-mt-4">
        <div className="pt-4">
          <Campo
            ajuda={T.ajudaOrigemLivre}
            erro={erroDe('origem')}
            id={id('origem-livre')}
            label={T.campoOrigemLivre}
          >
            {(props) => (
              <Input
                {...props}
                autoComplete="off"
                maxLength={60}
                onChange={(e) => alterar('origem', e.target.value)}
                value={valores.origem}
              />
            )}
          </Campo>
        </div>
      </Recolhivel>

      <Campo
        ajuda={T.ajudaMensagem}
        erro={erroDe('mensagem')}
        id={id('mensagem')}
        label={T.campoMensagem}
      >
        {(props) => (
          <Textarea
            {...props}
            maxLength={TAMANHO_MAXIMO_DA_MENSAGEM + 50}
            onChange={(e) => alterar('mensagem', e.target.value)}
            rows={3}
            value={valores.mensagem}
          />
        )}
      </Campo>

      <div className="surface-subtle grid gap-2 p-3.5">
        <Label htmlFor={id('link')}>{T.campoLink}</Label>
        <Input
          className="font-mono text-xs"
          id={id('link')}
          onFocus={(event) => event.target.select()}
          placeholder={Object.keys(erros).length > 0 ? T.preencher : undefined}
          readOnly
          ref={campoLink}
          value={link ?? ''}
        />
        <div className="flex flex-wrap gap-2">
          <Button onClick={copiar} size="sm" type="button">
            <Copy aria-hidden="true" />
            {T.copiar}
          </Button>
          <Presenca visivel={Boolean(link)} deslocar={false}>
            {link && (
              <a
                className={buttonVariants({
                  variant: 'outline',
                  size: 'sm',
                })}
                href={link}
                rel="noopener noreferrer"
                target="_blank"
              >
                <MessageCircle aria-hidden="true" />
                {T.abrir}
                <span className="sr-only">{T.abrirAvisoAbaNova}</span>
              </a>
            )}
          </Presenca>
        </div>
        <p aria-live="polite" className="min-h-4 text-xs text-muted-foreground" role="status">
          {aviso}
        </p>
      </div>

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>{T.fechar}</DialogClose>
      </DialogFooter>
    </div>
  );
}

/**
 * Gera o link `wa.me` com origem para um canal.
 *
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   canal: import('../api/canais.api').Canal | null,
 *   abertura: number,
 * }} props
 */
export function LinkWhatsappDialog({ open, onOpenChange, canal, abertura }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{T.titulo}</DialogTitle>
          <DialogDescription>{T.descricao}</DialogDescription>
        </DialogHeader>
        {open && <FormLink canal={canal} key={`${canal?.id ?? 'sem'}-${abertura}`} />}
      </DialogContent>
    </Dialog>
  );
}
