/**
 * @file Recusa da tela inteira, quando não há campo a marcar: um alerta com uma mensagem por linha.
 */
import { CircleAlert } from 'lucide-react';

import { Alert } from '@/components/ui/alert';

/** @param {{ mensagens: string[], id?: string }} props sem mensagem, não desenha nada */
export function ListaDeErros({ mensagens, id }) {
  return mensagens.length > 0 ? (
    <Alert icon={CircleAlert} id={id} variant="destructive">
      <ul className="grid gap-1">
        {mensagens.map((mensagem) => (
          <li key={mensagem}>{mensagem}</li>
        ))}
      </ul>
    </Alert>
  ) : null;
}
