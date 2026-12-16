/**
 * @file Lista dos casos de teste reprovados que barram publicar ou ligar o bot (S2-AJ11): título,
 * selo de ouro e o motivo de cada falha, com o como corrigir. Não há "publicar mesmo assim".
 */
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

import { TEXTOS_TESTES as T } from '../../lib/testes-do-bot-textos';

/**
 * @param {{
 *   casos: { casoId: string | null, titulo: string | null, ouro: boolean, motivos: string[] }[],
 *   resumo: string,
 * }} props
 */
export function CasosQueBloqueiam({ casos, resumo }) {
  return (
    <Alert variant="destructive">
      <div className="grid gap-2">
        <p className="font-medium">{resumo}</p>
        {casos.length > 0 && (
          <div className="grid gap-1.5">
            <p className="text-xs font-semibold">{T.casosQueBloqueiamTitulo}</p>
            <ul className="grid gap-1.5">
              {casos.map((caso, indice) => (
                <li className="grid gap-0.5" key={caso.casoId ?? indice}>
                  <span className="flex flex-wrap items-center gap-1.5 font-medium">
                    {caso.titulo ?? caso.casoId}
                    {caso.ouro && <Badge variant="outline">{T.ouroSelo}</Badge>}
                  </span>
                  <span className="text-xs">
                    {caso.motivos.length > 0 ? caso.motivos.join(' ') : T.semMotivo}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-xs">{T.comoCorrigirReprovados}</p>
      </div>
    </Alert>
  );
}
