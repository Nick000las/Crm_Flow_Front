/**
 * @file Formas de envio de um link: copiar, WhatsApp e QR Code, tudo no front.
 */
import { useId, useRef, useState } from 'react';
import { Copy, Download, MessageCircle, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

import { Recolhivel } from '@/components/motion/recolhivel';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { salvarBlob } from '@/lib/download';

import {
  linkDoWhatsapp,
  mensagemDoWhatsapp,
  MOTIVOS_LINK,
  telefoneDoWhatsapp,
  urlAbsoluta,
} from '../../lib/links-formulario';
import { ControleTravado } from '../controle-travado';

const TAMANHO_QR = 192;

/**
 * Formas de envio de um link: copiar, WhatsApp e QR Code, tudo no front.
 *
 * @param {{
 *   obtido: import('../../api/links-formulario.api').LinkObtido & { formulario: string },
 *   telefone: string | null,
 *   primeiroNome: string | null,
 * }} props
 */
export function EnvioDoLink({ obtido, telefone, primeiroNome }) {
  const id = useId();
  const campo = useRef(null);
  const qr = useRef(null);
  const [aviso, setAviso] = useState(null);
  const [comQr, setComQr] = useState(false);
  const url = urlAbsoluta(obtido.url, window.location.origin);
  const digitos = telefoneDoWhatsapp(telefone);
  const whatsapp = digitos
    ? linkDoWhatsapp(
        digitos,
        mensagemDoWhatsapp({ primeiroNome, formulario: obtido.formulario, url }),
      )
    : null;
  const motivoWhatsapp = whatsapp ? null : MOTIVOS_LINK.SEM_TELEFONE;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);
      setAviso('Link copiado.');
    } catch {
      campo.current?.select();
      setAviso('Não deu para copiar sozinho: o link está selecionado, use Ctrl+C.');
    }
  }

  function baixarQr() {
    const svg = qr.current?.querySelector('svg');

    if (svg) {
      const conteudo = new XMLSerializer().serializeToString(svg);

      salvarBlob(new Blob([conteudo], { type: 'image/svg+xml' }), `qr-${obtido.formulario}.svg`);
    }
  }

  return (
    <div className="flow-entra surface-subtle grid gap-3 p-3.5">
      <p className="text-sm">
        <span className="font-medium">{obtido.formulario}</span>
        <span className="ml-2 text-xs text-muted-foreground">v{obtido.link.versao.versao}</span>
        <span className="ml-2 text-xs text-muted-foreground">
          {obtido.criado ? 'Link criado agora.' : 'Este é o link que já estava ativo.'}
        </span>
      </p>

      <label className="sr-only" htmlFor={`${id}-url`}>
        Link do formulário
      </label>
      <Input
        className="text-xs"
        id={`${id}-url`}
        onFocus={(event) => event.target.select()}
        readOnly
        ref={campo}
        value={url}
      />

      {/* Sem `gap`: o espaço do QR Code vai dentro do painel, para abrir junto. */}
      <div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={copiar} size="sm" type="button">
            <Copy aria-hidden="true" />
            Copiar
          </Button>
          <ControleTravado motivo={motivoWhatsapp} motivoId={`${id}-whatsapp-motivo`}>
            {whatsapp ? (
              <a
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
                href={whatsapp}
                rel="noopener noreferrer"
                target="_blank"
              >
                <MessageCircle aria-hidden="true" />
                Abrir no WhatsApp
                <span className="sr-only"> (abre em nova aba)</span>
              </a>
            ) : (
              <Button
                aria-describedby={`${id}-whatsapp-motivo`}
                className="pointer-events-none"
                disabled
                size="sm"
                type="button"
                variant="outline"
              >
                <MessageCircle aria-hidden="true" />
                Abrir no WhatsApp
              </Button>
            )}
          </ControleTravado>
          <Button
            aria-controls={comQr ? `${id}-qr` : undefined}
            aria-expanded={comQr}
            onClick={() => setComQr((atual) => !atual)}
            size="sm"
            type="button"
            variant="outline"
          >
            <QrCode aria-hidden="true" />
            {comQr ? 'Esconder QR Code' : 'QR Code'}
          </Button>
        </div>

        <p className={aviso ? 'mt-3 text-xs' : 'sr-only'} role="status">
          {aviso}
        </p>

        <Recolhivel aberto={comQr} id={`${id}-qr`}>
          <div className="grid justify-items-start gap-2 pt-3">
            <div className="rounded-lg border border-border bg-white p-3" ref={qr}>
              <QRCodeSVG
                aria-label={`QR Code do link de ${obtido.formulario}`}
                role="img"
                size={TAMANHO_QR}
                title={`QR Code do link de ${obtido.formulario}`}
                value={url}
              />
            </div>
            <Button onClick={baixarQr} size="sm" type="button" variant="ghost">
              <Download aria-hidden="true" />
              Baixar QR Code
            </Button>
          </div>
        </Recolhivel>
      </div>
    </div>
  );
}
