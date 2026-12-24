/**
 * @file A fatura e a nota de serviço de uma cobrança da assinatura (M9.5), com os atalhos.
 */
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';

import { rotaDaFatura } from '../lib/faturas';
import { descreverNota, rotaDasNotasDoCliente, tituloDaNota } from '../lib/notas';
import { ArquivosDaNota } from './arquivos-da-nota';

const LINK =
  'rounded-sm text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50';

function Nota({ nota, clienteId }) {
  const { rotulo, variante, detalhe, aviso, grave } = descreverNota(nota);
  const titulo = tituloDaNota(nota);

  return (
    <div className="grid min-w-0 flex-1 basis-60 gap-1">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {titulo}
        <Badge variant={variante}>{rotulo}</Badge>
        <ArquivosDaNota nota={nota} qual={titulo} />
        <Link className={LINK} to={rotaDasNotasDoCliente(clienteId)}>
          Ver nas notas
        </Link>
      </p>
      {aviso && <p className={grave ? 'font-medium text-destructive' : undefined}>{aviso}</p>}
      {detalhe && <p className="break-words text-muted-foreground">{detalhe}</p>}
    </div>
  );
}

/** @param {{ assinaturaId: string, clienteId: string, cobranca: any }} props */
export function NotaDaCobranca({ assinaturaId, clienteId, cobranca }) {
  const { id, numero, nota } = cobranca;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2 text-sm">
      {nota && <Nota clienteId={clienteId} nota={nota} />}
      <Link
        className={`${buttonVariants({ size: 'sm', variant: 'ghost' })} ml-auto`}
        to={rotaDaFatura(assinaturaId, id)}
      >
        Ver fatura
        <span className="sr-only"> nº {numero}</span>
      </Link>
    </div>
  );
}
