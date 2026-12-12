/**
 * @file A situação dos lembretes de uma reserva para a equipe (S2-B06 e S2-B07): presença
 * (confirmou, pediu para remarcar), lembrete e anamnese (pendente, enviada ou preenchida). Mostra
 * o motivo quando algo não saiu (por exemplo, janela de 24 horas fechada). Sem dados, não renderiza.
 */
import { Badge } from '@/components/ui/badge';

import { situacaoDaAnamnese, situacaoDaPresenca, situacaoDoEnvio } from '../lib/lembretes';
import { TEXTOS_SITUACAO_DOS_LEMBRETES as T } from '../lib/lembretes-textos';

const VARIANTE_DO_TOM = Object.freeze({
  sucesso: 'success',
  erro: 'destructive',
  aviso: 'warning',
  neutro: 'secondary',
});

/**
 * @param {{
 *   estado: import('../api/lembretes.api').EstadoDosLembretesDaReserva | undefined,
 *   className?: string,
 * }} props
 */
export function SituacaoDosLembretes({ estado, className }) {
  if (!estado) {
    return null;
  }

  const linhas = [
    [T.presenca, situacaoDaPresenca(estado)],
    [T.confirmacao, situacaoDoEnvio(estado.confirmacao)],
    [T.lembrete, situacaoDoEnvio(estado.lembrete)],
    [T.anamnese, situacaoDaAnamnese(estado.anamnese)],
  ].filter(([, situacao]) => situacao);

  if (linhas.length === 0) {
    return null;
  }

  return (
    <ul
      aria-label={T.titulo}
      className={`flex flex-wrap gap-1.5 ${className ?? ''}`.trim()}
      data-lembretes-da-reserva={estado.reservaId}
    >
      {linhas.map(([rotulo, situacao]) => (
        <li key={rotulo}>
          <Badge variant={VARIANTE_DO_TOM[situacao.tom] ?? 'secondary'}>
            {`${rotulo}: ${situacao.texto}`}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
