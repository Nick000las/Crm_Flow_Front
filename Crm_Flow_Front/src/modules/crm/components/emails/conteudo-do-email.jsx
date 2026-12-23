/**
 * @file Texto e anexos de um e-mail, na ficha e na triagem. O conteúdo vem de fora: sempre texto
 * puro, sem transformar endereços em links.
 */
import { useId, useState } from 'react';
import { Paperclip } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Button } from '@/components/ui/button';
import { formatarBytes } from '@/lib/bytes';

import { useAbrirAnexo } from '../../hooks/use-emails';
import { motivoDoAnexo, textosDoEmail } from '../../lib/emails';

const TEXTO_CLASS = 'text-sm break-words whitespace-pre-wrap';

function Texto({ email }) {
  const [verTudo, setVerTudo] = useState(false);
  const id = useId();
  const { principal, inteiro } = textosDoEmail(email);

  if (!principal && !inteiro) {
    return <p className="text-sm text-muted-foreground">E-mail sem texto.</p>;
  }

  return (
    <div className="grid justify-items-start gap-1">
      <p className={TEXTO_CLASS} id={id}>
        {verTudo && inteiro ? inteiro : principal}
      </p>
      {inteiro && (
        <Button
          aria-controls={id}
          aria-expanded={verTudo}
          className="h-auto px-0 text-xs"
          onClick={() => setVerTudo((atual) => !atual)}
          type="button"
          variant="link"
        >
          {verTudo ? 'Ver só a resposta' : 'Ver o e-mail inteiro'}
        </Button>
      )}
    </div>
  );
}

function Anexos({ anexos, naTriagem }) {
  const { abrir, abrindo, erro } = useAbrirAnexo();
  const erroId = useId();

  return (
    <div className="grid gap-2">
      <ul aria-label="Anexos" className="flex flex-wrap gap-2">
        {anexos.map((anexo) => {
          const motivo = motivoDoAnexo(anexo, { naTriagem });

          if (!motivo) {
            return (
              <li className="min-w-0 max-w-full" key={anexo.id}>
                <Button
                  className="max-w-full"
                  disabled={abrindo !== null}
                  loading={abrindo === anexo.id}
                  loadingText="Abrindo…"
                  onClick={() => abrir(anexo.id)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  <Paperclip aria-hidden="true" />
                  <span className="sr-only">Abrir anexo </span>
                  <span className="truncate">{anexo.nome ?? 'Anexo'}</span>
                  <span className="text-muted-foreground">{formatarBytes(anexo.tamanho)}</span>
                </Button>
              </li>
            );
          }

          return (
            <li
              className="flex min-w-0 max-w-full items-center gap-1.5 rounded-md border border-dashed border-border px-2.5 py-1 text-xs text-muted-foreground"
              key={anexo.id}
            >
              <Paperclip aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="min-w-0 break-words">
                {anexo.nome && <span className="text-foreground">{anexo.nome}: </span>}
                {motivo}
              </span>
            </li>
          );
        })}
      </ul>
      <ApiErrorAlert error={erro} id={erroId} title="Não foi possível abrir o anexo" />
    </div>
  );
}

/**
 * @param {{ email: import('../../api/emails.api').EmailDoLead, naTriagem?: boolean }} props na
 *   triagem os anexos ainda não foram baixados
 */
export function ConteudoDoEmail({ email, naTriagem = false }) {
  const anexos = email.anexos ?? [];

  return (
    <div className="grid gap-3">
      <Texto email={email} />
      {anexos.length > 0 && <Anexos anexos={anexos} naTriagem={naTriagem} />}
    </div>
  );
}
