/**
 * @file Sugestões prontas de um passo do roteiro (Negócio M8.4), sem IA: a prévia e "Confirmar", uma
 * por vez. A que ainda não pode ser salva diz o que falta e leva à tela.
 */
import { TriangleAlert } from 'lucide-react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

import { SITUACAO_IMPEDIDA } from '../lib/roteiro';
import { LinkDaTela } from './link-da-tela';
import { PreviaDoPasso } from './previa-do-passo';

/**
 * @param {{
 *   alvo: string,
 *   link: string,
 *   sugestoes: import('../api/roteiro.api').Sugestao[],
 *   podeSalvar: boolean,
 *   ocupado: boolean,
 *   salvando: unknown,
 *   onConfirmar: (sugestao: import('../api/roteiro.api').Sugestao) => void,
 * }} props `salvando`: a sugestão que está sendo salva; `ocupado` trava as outras
 */
export function SugestoesDoPasso({
  alvo,
  link,
  sugestoes,
  podeSalvar,
  ocupado,
  salvando,
  onConfirmar,
}) {
  if (sugestoes.length === 0) {
    return null;
  }

  return (
    <section aria-label="Sugestões prontas" className="grid gap-3">
      <h3 className="text-sm font-semibold">
        {sugestoes.length === 1 ? 'Sugestão pronta' : 'Sugestões prontas'}
      </h3>
      <ul className="grid gap-4">
        {sugestoes.map((sugestao, indice) => (
          // Sem id no contrato; a lista só muda inteira, ao reler o roteiro.
          <li className="grid gap-3" key={indice}>
            {sugestao.situacao === SITUACAO_IMPEDIDA ? (
              <Alert icon={TriangleAlert} variant="warning">
                <div className="grid justify-items-start gap-2 text-sm">
                  <p>{sugestao.texto}</p>
                  <LinkDaTela link={link} />
                </div>
              </Alert>
            ) : (
              <>
                <PreviaDoPasso alvo={alvo} proposta={sugestao} />
                {podeSalvar && (
                  <div>
                    <Button
                      aria-label={`Confirmar: ${sugestao.previa.texto}`}
                      disabled={ocupado}
                      loading={salvando === sugestao}
                      loadingText="Salvando…"
                      onClick={() => onConfirmar(sugestao)}
                      size="sm"
                      type="button"
                    >
                      Confirmar
                    </Button>
                  </div>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
