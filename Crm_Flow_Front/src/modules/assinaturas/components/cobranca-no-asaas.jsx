/**
 * @file A situação de uma cobrança no Asaas (M9.3 e M9.3b): débito, falha, cartão recusado, contestação, reembolso em
 * andamento e o link de pagamento.
 */
import { useState } from 'react';
import { Clock, Copy, ExternalLink, TriangleAlert } from 'lucide-react';

import { Button, buttonVariants } from '@/components/ui/button';

import { avisosNoAsaas, linkDaCobranca } from '../lib/asaas';

/** @typedef {{ configurado: boolean, atualizando: boolean, onAtualizar: (() => void) | null }} AcoesNoAsaas `onAtualizar`: só para quem pode */

/** @param {{ link: string, qual: string }} props */
function Link({ link, qual }) {
  const [aviso, setAviso] = useState('');

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      setAviso('Link copiado.');
    } catch {
      setAviso(`Não deu para copiar sozinho. O link é ${link}`);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button onClick={copiar} size="sm" type="button" variant="outline">
        <Copy aria-hidden="true" />
        Copiar link
        <span className="sr-only"> da cobrança de {qual}</span>
      </Button>
      <a
        className={buttonVariants({ size: 'sm', variant: 'outline' })}
        href={link}
        rel="noopener noreferrer"
        target="_blank"
      >
        <ExternalLink aria-hidden="true" />
        Abrir
        <span className="sr-only"> a cobrança de {qual} no Asaas, em nova aba</span>
      </a>
      <span className="min-w-0 text-xs break-all text-muted-foreground" role="status">
        {aviso}
      </span>
    </div>
  );
}

/** @param {{ asaas: any, qual: string, acoes: AcoesNoAsaas }} props `qual`: a cobrança, para o nome acessível */
export function CobrancaNoAsaas({ asaas, qual, acoes }) {
  const avisos = avisosNoAsaas(asaas);
  const link = acoes.configurado ? linkDaCobranca(asaas) : null;

  if (avisos.length === 0 && !link) {
    return null;
  }

  return (
    <div className="grid gap-2 border-t border-border px-4 py-3 text-sm">
      {avisos.map(({ chave, texto, detalhe, grave }) => {
        const Icone = grave ? TriangleAlert : Clock;

        return (
          <div className="flex flex-wrap items-center justify-between gap-2" key={chave}>
            <div className="flex min-w-0 flex-1 basis-60 items-start gap-2 break-words">
              <Icone
                aria-hidden="true"
                className={`mt-0.5 size-4 shrink-0 ${grave ? 'text-destructive' : 'text-muted-foreground'}`}
              />
              <div className="min-w-0">
                <p>{texto}</p>
                {detalhe && <p className="text-xs text-muted-foreground">{detalhe}</p>}
              </div>
            </div>
            {chave === 'falha' && acoes.onAtualizar && (
              <Button
                loading={acoes.atualizando}
                loadingText="Tentando…"
                onClick={acoes.onAtualizar}
                size="sm"
                type="button"
                variant="outline"
              >
                Tentar de novo
                <span className="sr-only"> a cobrança de {qual}</span>
              </Button>
            )}
          </div>
        );
      })}
      {link && <Link link={link} qual={qual} />}
    </div>
  );
}

/** Acima da lista: depois que o cliente paga, a baixa leva alguns segundos. @param {{ acoes: AcoesNoAsaas, children?: import('react').ReactNode }} props `children`: o selo */
export function BarraDoAsaas({ acoes, children }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm">
      <div className="flex min-w-0 flex-1 basis-60 flex-wrap items-center gap-2">
        <p className="text-muted-foreground">
          Cobrança pelo Asaas. Depois que o cliente paga, a baixa leva alguns segundos.
        </p>
        {children}
      </div>
      {acoes.onAtualizar && (
        <Button
          loading={acoes.atualizando}
          loadingText="Atualizando…"
          onClick={acoes.onAtualizar}
          size="sm"
          type="button"
          variant="outline"
        >
          Atualizar
        </Button>
      )}
    </div>
  );
}
