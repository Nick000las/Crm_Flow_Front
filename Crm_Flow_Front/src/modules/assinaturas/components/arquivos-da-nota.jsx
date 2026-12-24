/**
 * @file Os arquivos de uma nota de serviço (M9.5), em nova aba. Sem arquivo, não aparece nada.
 */
import { ExternalLink } from 'lucide-react';

import { arquivosDaNota } from '../lib/faturas';

/** @param {{ nota: { linkPdf?: string | null, linkXml?: string | null }, qual: string }} props `qual`: a nota, para o nome acessível */
export function ArquivosDaNota({ nota, qual }) {
  return arquivosDaNota(nota).map(([tipo, link]) => (
    <a
      className="inline-flex items-center gap-1 rounded-sm text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 print:hidden"
      href={link}
      key={tipo}
      rel="noopener noreferrer"
      target="_blank"
    >
      {tipo}
      <span className="sr-only"> de {qual}, em nova aba</span>
      <ExternalLink aria-hidden="true" className="size-3" />
    </a>
  ));
}
