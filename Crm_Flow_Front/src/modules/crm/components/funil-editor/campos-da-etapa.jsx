/**
 * @file Campos de uma etapa (nome, cor, probabilidade e dias para esfriar), iguais ao criar e ao
 * editar. Ganho e perdido travam a probabilidade e não têm dias.
 */
import { Input } from '@/components/ui/input';

import { TEXTOS_INATIVIDADE } from '../../lib/inatividade-textos';
import { AJUDA_PROBABILIDADE_PADRAO } from '../../lib/probabilidade';
import { CampoForm } from '../campo-form';
import { CampoCor } from '../config-listas/opcao-dialog';

/**
 * @param {{
 *   idBase: string,
 *   valores: import('../../lib/etapas-funil').ValoresEtapa,
 *   onAlterar: (campo: string, valor: string) => void,
 *   erroDe: (campo: string) => string | null | undefined,
 *   motivoProbabilidadeTravada?: string | null,
 *   comDias: boolean,
 *   criando?: boolean,
 * }} props
 *   `motivoProbabilidadeTravada`: ganho e perdido (texto do motivo); `comDias`: etapa aberta com a
 *   flag de inatividade
 */
export function CamposDaEtapa({
  idBase,
  valores,
  onAlterar,
  erroDe,
  motivoProbabilidadeTravada = null,
  comDias,
  criando = false,
}) {
  return (
    <>
      <CampoForm erro={erroDe('label')} id={`${idBase}-nome`} label="Nome da etapa" obrigatorio>
        {(controle) => (
          <Input
            {...controle}
            autoFocus={criando}
            onChange={(event) => onAlterar('label', event.target.value)}
            value={valores.label}
          />
        )}
      </CampoForm>

      <CampoForm erro={erroDe('color')} id={`${idBase}-cor`} label="Cor">
        {(controle) => (
          <CampoCor
            controle={controle}
            onChange={(cor) => onAlterar('color', cor)}
            value={valores.color}
          />
        )}
      </CampoForm>

      <CampoForm
        ajuda={
          motivoProbabilidadeTravada
            ? null
            : `${AJUDA_PROBABILIDADE_PADRAO}${criando ? ' Vazio usa a sugestão do sistema.' : ''}`
        }
        erro={erroDe('probabilidadePadrao')}
        id={`${idBase}-probabilidade`}
        label="Probabilidade (%)"
        motivoTravado={motivoProbabilidadeTravada}
      >
        {(controle) => (
          <Input
            {...controle}
            className="w-24 tabular-nums"
            inputMode="numeric"
            onChange={(event) => onAlterar('probabilidade', event.target.value)}
            value={valores.probabilidade}
          />
        )}
      </CampoForm>

      {comDias && (
        <CampoForm
          ajuda={TEXTOS_INATIVIDADE.ajudaColunaDias}
          erro={erroDe('staleDays')}
          id={`${idBase}-dias`}
          label={`${TEXTOS_INATIVIDADE.colunaDias} (${TEXTOS_INATIVIDADE.dias})`}
        >
          {(controle) => (
            <Input
              {...controle}
              className="w-24 tabular-nums"
              inputMode="numeric"
              onChange={(event) => onAlterar('dias', event.target.value)}
              value={valores.dias}
            />
          )}
        </CampoForm>
      )}
    </>
  );
}
