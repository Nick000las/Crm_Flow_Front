/**
 * @file Passos 1 e 2 do assistente de rotina: nome e quando usar; passo a passo, o bloco opcional
 * de botões ou lista e, nas opções avançadas recolhidas, quando a rotina termina e o que acontece depois.
 */
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Radio } from '@/components/ui/radio';
import { cn } from '@/lib/utils';

import { AO_TERMINAR } from '../../lib/rotinas';
import { TEXTOS_ROTINAS as T } from '../../lib/rotinas-textos';
import { BlocoBotoesOuLista } from './bloco-botoes-ou-lista';
import { CampoDaRotina } from './campo-da-rotina';

/**
 * @typedef {{
 *   valores: import('../../lib/rotinas').ValoresDaRotina,
 *   alterar: (campo: string, valor: unknown) => void,
 *   erroDe: (campo: string) => string | undefined,
 *   idDe: (campo: string) => string,
 *   limites: ReturnType<typeof import('../../lib/rotinas').limitesDasRotinas>,
 * }} PropsDoPasso
 */

/** @param {PropsDoPasso} props */
export function PassoNomeEQuando({ valores, alterar, erroDe, idDe, limites }) {
  return (
    <div className="grid gap-5">
      <CampoDaRotina
        ajuda={T.titulo1Ajuda}
        erro={erroDe('titulo')}
        id={idDe('titulo')}
        limite={limites.titulo}
        nome="titulo"
        onChange={(valor) => alterar('titulo', valor)}
        rotulo={T.titulo1Rotulo}
        valor={valores.titulo}
      />
      <CampoDaRotina
        ajuda={T.quandoUsarAjuda}
        erro={erroDe('quandoUsar')}
        id={idDe('quandoUsar')}
        limite={limites.quandoUsar}
        longo
        nome="quandoUsar"
        onChange={(valor) => alterar('quandoUsar', valor)}
        rotulo={T.quandoUsarRotulo2}
        valor={valores.quandoUsar}
      />
    </div>
  );
}

/** @param {PropsDoPasso} props */
export function PassoPassoAPasso({ valores, alterar, erroDe, idDe, limites }) {
  // Nasce aberto só se já há algo avançado preenchido; erro nesses campos também abre.
  const [avancadoAberto, setAvancadoAberto] = useState(
    () => valores.quandoTermina !== '' || valores.aoTerminar !== AO_TERMINAR.VOLTAR_AO_FLUXO,
  );
  const abertas = avancadoAberto || Boolean(erroDe('quandoTermina') || erroDe('aoTerminar'));

  return (
    <div className="grid gap-5">
      <CampoDaRotina
        ajuda={T.passosAjuda}
        erro={erroDe('passos')}
        id={idDe('passos')}
        limite={limites.passos}
        longo
        nome="passos"
        onChange={(valor) => alterar('passos', valor)}
        rotulo={T.passosRotuloCampo}
        valor={valores.passos}
      />

      <BlocoBotoesOuLista
        erro={erroDe('interativas')}
        id={idDe('interativas')}
        limites={limites.interativas}
        onChange={(lista) => alterar('interativas', lista)}
        valores={valores.interativas}
      />

      <section className="grid gap-3">
        <Button
          aria-controls={`${idDe('avancado')}`}
          aria-expanded={abertas}
          className="w-fit"
          onClick={() => setAvancadoAberto((aberto) => !aberto)}
          size="sm"
          type="button"
          variant="ghost"
        >
          <ChevronDown
            aria-hidden="true"
            className={cn('transition-transform', abertas && 'rotate-180')}
            data-icon="inline-start"
          />
          {T.opcoesAvancadas}
        </Button>
        {/* Sem o `gap` da seção entre a ajuda e o painel: o espaço vai dentro dele. */}
        <div className="-mt-2 min-w-0">
          <p className="text-xs text-muted-foreground">{T.opcoesAvancadasAjuda}</p>

          <Recolhivel aberto={abertas} id={idDe('avancado')}>
            <div className="grid gap-5 pt-3">
              <CampoDaRotina
                ajuda={T.quandoTerminaAjuda}
                erro={erroDe('quandoTermina')}
                id={idDe('quandoTermina')}
                limite={limites.quandoTermina}
                longo
                nome="quandoTermina"
                onChange={(valor) => alterar('quandoTermina', valor)}
                rotulo={T.quandoTerminaRotulo}
                valor={valores.quandoTermina}
              />

              <fieldset aria-describedby={`${idDe('aoTerminar')}-erro`} className="grid gap-2">
                <legend className="mb-1 text-sm font-medium">{T.aoTerminarRotulo}</legend>
                {Object.values(AO_TERMINAR).map((valor) => (
                  <div className="flex items-center gap-2" key={valor}>
                    <Radio
                      checked={valores.aoTerminar === valor}
                      id={`${idDe('aoTerminar')}-${valor}`}
                      name="aoTerminar"
                      onChange={() => alterar('aoTerminar', valor)}
                      value={valor}
                    />
                    <Label className="font-normal" htmlFor={`${idDe('aoTerminar')}-${valor}`}>
                      {T.aoTerminar[valor]}
                    </Label>
                  </div>
                ))}
                <FieldError id={`${idDe('aoTerminar')}-erro`} message={erroDe('aoTerminar')} />
              </fieldset>
            </div>
          </Recolhivel>
        </div>
      </section>
    </div>
  );
}
