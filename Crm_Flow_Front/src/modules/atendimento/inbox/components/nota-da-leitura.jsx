/**
 * @file Nota "Lido por IA, confira" abaixo da foto na bolha (S2-D05): o que o bot leu na imagem
 * (ex.: "Comprovante de pagamento detectado: R$ 150,00 em 11/12"). É só uma ajuda: quem confere o
 * pagamento é a equipe. No PDF (S3-F04) o selo é "Texto do PDF, confira".
 */
import { FileText, Sparkles } from 'lucide-react';

import { notaDaLeitura } from '@/modules/atendimento/lib/entender-imagens';

/** @param {{ leitura: { tipo?: string | null, nota?: string | null, origem?: string } | null | undefined }} props */
export function NotaDaLeitura({ leitura }) {
  const nota = notaDaLeitura(leitura);

  if (!nota) {
    return null;
  }

  const Icone = nota.documento ? FileText : Sparkles;

  return (
    <div
      className="grid gap-0.5 rounded-lg border border-dashed border-border bg-muted/40 px-2 py-1.5"
      data-leitura-da-imagem=""
    >
      <p className="flex items-center gap-1 text-2xs font-medium text-muted-foreground">
        <Icone aria-hidden="true" className="size-3" />
        <span>{nota.selo}</span>
        <span className="sr-only">: {nota.rotulo}</span>
      </p>
      <p className="text-sm leading-relaxed wrap-anywhere">{nota.texto}</p>
    </div>
  );
}
