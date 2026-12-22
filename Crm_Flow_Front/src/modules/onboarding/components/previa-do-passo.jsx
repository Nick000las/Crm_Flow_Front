/**
 * @file Prévia de uma proposta no roteiro (Negócio M8.4), com o desenho da tela de cada alvo. Alvo que
 * o front ainda não conhece mostra só os textos do back.
 */
import { PreviaDoAlerta } from '@/modules/alertas/components/previa-do-alerta';
import { PreviaDaProposta } from '@/modules/crm/components/config-lembretes/previa-da-proposta';
import {
  ALVO_ALERTAS,
  ALVO_COMISSAO,
  ALVO_LEMBRETES,
} from '@/modules/crm/lib/assistente-configuracao';
import { PropostaDeComissao } from '@/modules/financeiro/components/comissao/previa-da-comissao';

/** @param {{ alvo: string, proposta: any }} props */
export function PreviaDoPasso({ alvo, proposta }) {
  if (alvo === ALVO_ALERTAS) {
    return <PreviaDoAlerta proposta={proposta} />;
  }

  if (alvo === ALVO_LEMBRETES) {
    return <PreviaDaProposta proposta={proposta} />;
  }

  if (alvo === ALVO_COMISSAO) {
    return <PropostaDeComissao proposta={proposta} />;
  }

  const { texto, antes } = proposta.previa;

  return (
    <div className="grid gap-1 rounded-lg border border-border/70 bg-surface/60 p-3 text-sm">
      {antes && <p className="text-muted-foreground">Hoje: {antes.texto}</p>}
      <p className="font-medium break-words">{texto}</p>
    </div>
  );
}
