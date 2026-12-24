/**
 * @file Campos de uma etapa (nome, cor, probabilidade, dias para esfriar e texto para o cliente).
 * Ganho e perdido travam a probabilidade e não têm dias nem texto; o texto só aparece ao editar.
 */
import { CampoForm } from '@/components/campo-form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

import { LIMITE_TEXTO_PUBLICO } from '../../lib/etapas-funil';
import { TEXTOS_INATIVIDADE } from '../../lib/inatividade-textos';
import { AJUDA_PROBABILIDADE_PADRAO } from '../../lib/probabilidade';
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
 *   comTextoPublico?: boolean,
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
  comTextoPublico = false,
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

      {comTextoPublico && (
        <CampoForm
          ajuda="O Assistente responde com este texto quando o cliente pergunta o status. Escreva só o que o cliente pode ler. Vazio: a conversa passa para a equipe."
          erro={erroDe('textoPublico')}
          id={`${idBase}-texto-publico`}
          label="Texto para o cliente"
        >
          {(controle) => (
            <Textarea
              {...controle}
              maxLength={LIMITE_TEXTO_PUBLICO}
              onChange={(event) => onAlterar('textoPublico', event.target.value)}
              value={valores.textoPublico}
            />
          )}
        </CampoForm>
      )}
    </>
  );
}
