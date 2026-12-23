/**
 * @file "Por que o bot respondeu isso" (S2-AJ06): o mesmo painel do "Ver fonte" do inbox (S2-C04),
 * alimentado pelo resumo de fontes que o back devolve junto com a resposta simulada. Nada é lido
 * do servidor ao abrir e nada foi gravado: só títulos, páginas e trechos curtos.
 */
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { FonteDaRespostaSecoes } from '../../inbox/components/fonte-da-resposta-secoes';
import { secoesDaFonte, TEXTOS_FONTE } from '../../inbox/lib/fonte-da-resposta';
import { TEXTOS_SIMULADOR as T } from '../../lib/simulador-textos';

/**
 * @param {{
 *   aberto: boolean,
 *   onOpenChange: (aberto: boolean) => void,
 *   fonte: object | null,
 * }} props
 */
export function PorQueRespondeuDialog({ aberto, onOpenChange, fonte }) {
  const secoes = secoesDaFonte(fonte);

  return (
    <Dialog onOpenChange={onOpenChange} open={aberto}>
      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{T.porQue}</DialogTitle>
          <DialogDescription>{T.porQueAjuda}</DialogDescription>
        </DialogHeader>

        {secoes.length === 0 && (
          <p className="text-sm text-muted-foreground">{TEXTOS_FONTE.semFontes}</p>
        )}

        <FonteDaRespostaSecoes secoes={secoes} />
      </DialogContent>
    </Dialog>
  );
}
