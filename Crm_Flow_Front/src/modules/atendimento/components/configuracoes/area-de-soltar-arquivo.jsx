/**
 * @file Área de soltar arquivo da biblioteca (S2-D01): arrastar e soltar, ou o botão "Escolher
 * arquivo" (alcançável por teclado). Escolhe um arquivo por vez; a validação e o formulário são do
 * diálogo de envio.
 */
import { useId, useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

import { primeiroArquivo } from '../../lib/arquivos-enviaveis';
import { TEXTOS_ARQUIVOS as T } from '../../lib/arquivos-enviaveis-textos';

/**
 * @param {{
 *   onArquivo: (arquivo: File, varios: boolean) => void,
 *   dica: string,
 *   desabilitado?: boolean,
 *   compacto?: boolean,
 * }} props
 */
export function AreaDeSoltarArquivo({ onArquivo, dica, desabilitado = false, compacto = false }) {
  const seletorRef = useRef(null);
  const dicaId = useId();
  const [arrastando, setArrastando] = useState(false);

  function receber(lista) {
    const { arquivo, varios } = primeiroArquivo(lista);

    if (arquivo) {
      onArquivo(arquivo, varios);
    }
  }

  return (
    <div
      className={cn(
        'flex flex-col items-center gap-2 rounded-xl border border-dashed border-border-strong/70 px-4 text-center transition-colors',
        compacto ? 'py-4' : 'py-8',
        arrastando && !desabilitado ? 'border-primary bg-primary/5' : 'bg-surface/60',
      )}
      data-area-de-soltar=""
      onDragLeave={() => setArrastando(false)}
      onDragOver={(evento) => {
        evento.preventDefault();
        setArrastando(true);
      }}
      onDrop={(evento) => {
        evento.preventDefault();
        setArrastando(false);

        if (!desabilitado) {
          receber(evento.dataTransfer?.files);
        }
      }}
    >
      <UploadCloud aria-hidden="true" className="size-6 text-muted-foreground" />
      <p className="text-sm font-medium text-foreground">{arrastando ? T.soltando : T.soltar}</p>
      <p className="max-w-md text-xs text-muted-foreground" id={dicaId}>
        {dica}
      </p>
      <Button
        aria-describedby={dicaId}
        disabled={desabilitado}
        onClick={() => seletorRef.current?.click()}
        size="sm"
        type="button"
        variant="outline"
      >
        {T.escolher}
      </Button>
      <Input
        accept=".pdf,.jpg,.jpeg,.png,.mp3,.ogg,.opus,.m4a,.aac,.amr"
        aria-hidden="true"
        className="hidden"
        data-seletor-de-arquivo=""
        onChange={(evento) => {
          receber(evento.target.files);
          // Permite escolher o mesmo arquivo de novo.
          evento.target.value = '';
        }}
        ref={seletorRef}
        tabIndex={-1}
        type="file"
      />
    </div>
  );
}
