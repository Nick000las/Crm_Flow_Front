/**
 * @file Painel "O que o assistente configura hoje" (Negócio M8.4): descrição e exemplos de cada alvo,
 * como o back os envia. Fica recolhido onde o assistente aparece.
 */
import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { useAlvosDoAssistente } from '../../hooks/use-assistente-configuracao';

export function PainelDoAssistente() {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  // Sem exemplo, a empresa ainda não pode pedir nada desse assunto (o roteiro também o esconde).
  const alvos = (useAlvosDoAssistente().data?.alvos ?? []).filter(
    ({ exemplos }) => exemplos?.length > 0,
  );

  if (alvos.length === 0) {
    return null;
  }

  return (
    <div className="grid justify-items-start gap-2">
      <Button
        aria-controls={id}
        aria-expanded={aberto}
        onClick={() => setAberto((atual) => !atual)}
        size="sm"
        type="button"
        variant="ghost"
      >
        <ChevronDown aria-hidden="true" className={aberto ? 'rotate-180' : undefined} />O que o
        assistente configura hoje
      </Button>
      <div className="w-full" id={id}>
        {aberto && (
          <ul className="grid gap-4 rounded-xl border border-border/70 bg-surface/60 p-4 text-sm">
            {alvos.map(({ alvo, titulo, descricao, exemplos }) => (
              <li className="grid gap-1" key={alvo}>
                <p className="font-medium">{titulo}</p>
                <p className="text-muted-foreground">{descricao}</p>
                <ul className="list-disc pl-5 text-muted-foreground">
                  {exemplos.map((exemplo) => (
                    <li key={exemplo}>“{exemplo}”</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
