/**
 * @file O texto da mensagem aprovada com um seletor em cada lacuna ({{1}}, {{2}}…): a pessoa lê a frase
 * e diz o que entra em cada lugar, sem ordenar variáveis à mão.
 */
import { useId } from 'react';

import { FieldError } from '@/components/field-error';
import { NativeSelect } from '@/components/ui/native-select';

import {
  escolherNaLacuna,
  pedacosDaMensagem,
  totalDeLacunas,
  variaveisPorLacuna,
} from '../../lib/lembretes';
import { TEXTOS_LEMBRETES } from '../../lib/lembretes-textos';

const T = TEXTOS_LEMBRETES.template;
const rotulo = (nome) => T.variavelRotulo[nome] ?? nome;

/**
 * @param {{
 *   corpo: string,
 *   variaveis: string[],
 *   aceitas: readonly string[],
 *   erro?: string,
 *   onChange: (variaveis: string[]) => void,
 * }} props
 */
export function LembretesLacunas({ corpo, variaveis, aceitas, erro, onChange }) {
  const id = useId();
  const escolhidas = variaveisPorLacuna(variaveis, totalDeLacunas(corpo));

  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <p className="text-sm leading-none font-medium" id={`${id}-titulo`}>
        {T.textoDaMensagem}
      </p>
      <div
        aria-labelledby={`${id}-titulo`}
        className="surface-subtle p-3.5 text-sm leading-9 wrap-anywhere whitespace-pre-wrap"
        data-texto-com-lacunas=""
        role="group"
      >
        {pedacosDaMensagem(corpo).map((pedaco, indice) => {
          if (pedaco.texto !== undefined) {
            return <span key={indice}>{pedaco.texto}</span>;
          }

          const escolhida = escolhidas[pedaco.lacuna - 1];

          if (pedaco.repetida) {
            return (
              <span className="font-medium" key={indice}>
                {escolhida ? rotulo(escolhida) : T.semLacuna}
              </span>
            );
          }

          return (
            <NativeSelect
              aria-describedby={erro ? `${id}-erro` : undefined}
              aria-invalid={erro && !escolhida ? true : undefined}
              aria-label={T.lacuna(pedaco.lacuna)}
              key={indice}
              onChange={(event) =>
                onChange(escolherNaLacuna(escolhidas, pedaco.lacuna - 1, event.target.value))
              }
              size="sm"
              value={escolhida}
              wrapperClassName="mx-0.5 inline-flex max-w-full align-middle leading-normal"
            >
              <option value="">{T.escolherLacuna}</option>
              {aceitas.map((nome) => (
                <option key={nome} value={nome}>
                  {rotulo(nome)}
                </option>
              ))}
            </NativeSelect>
          );
        })}
      </div>
      {escolhidas.length > 0 && <p className="text-xs text-muted-foreground">{T.lacunasAjuda}</p>}
      <FieldError id={`${id}-erro`} message={erro} />
    </div>
  );
}
