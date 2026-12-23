/**
 * @file Faixa das anamneses enviadas nesta conversa (S2-E02, CRM-08): cada envio com a situação
 * em linguagem simples ("enviada", "preenchida em <data>", "expirada"). Sem envios, ou sem
 * permissão para ler, a faixa não aparece.
 */
import { Recolhivel } from '@/components/motion/recolhivel';
import { Badge } from '@/components/ui/badge';

import { useFormulariosDaConversa } from '../hooks/use-formularios';
import { situacaoDoEnvio } from '../lib/formularios';
import { TEXTOS_FORMULARIOS as T } from '../lib/formularios-textos';

/** Tom da situação para a cor do selo. */
const VARIANTE_DO_TOM = Object.freeze({
  ok: 'success',
  neutro: 'outline',
  alerta: 'warning',
  indisponivel: 'secondary',
});

/**
 * @param {{ conversaId: string }} props
 */
export function FormulariosDaConversa({ conversaId }) {
  const envios = useFormulariosDaConversa(conversaId);
  const itens = Array.isArray(envios.data) ? envios.data : [];

  return (
    <Recolhivel aberto={itens.length > 0} className="shrink-0">
      <section
        aria-label={T.secaoEnvios}
        className="flex flex-wrap items-center gap-1.5 border-b border-border px-3 py-2"
      >
        <h3 className="text-xs font-medium text-muted-foreground">{T.secaoEnvios}</h3>
        <ul className="flex flex-wrap gap-1.5" role="list">
          {itens.map((envio) => {
            const situacao = situacaoDoEnvio(envio);
            const nome = envio.formulario?.nome ?? T.acao;

            return (
              <li key={envio.id}>
                <Badge
                  data-situacao={envio.situacao ?? 'indisponivel'}
                  variant={VARIANTE_DO_TOM[situacao.tom]}
                >
                  <span className="sr-only">{nome}: </span>
                  {situacao.rotulo}
                </Badge>
              </li>
            );
          })}
        </ul>
      </section>
    </Recolhivel>
  );
}
