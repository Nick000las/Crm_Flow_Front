/**
 * @file Controle de um campo de `/crm/leads/fields`, escolhido pelo `tipo`. Campo calculado
 * (Lead score com `crm.score`) ou só de ver (`acesso: 'view'`, permissão por campo) aparece
 * travado, com o motivo.
 */
import { CampoForm } from '@/components/campo-form';
import { SelectSimples } from '@/components/select-simples';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

import {
  MENSAGEM_CALCULADO,
  MENSAGEM_SEM_ACESSO_PIPELINE,
  MENSAGEM_SEM_PERMISSAO,
  MENSAGEM_SOMENTE_LEITURA,
  TIPOS_CAMPO,
  TIPOS_LISTA,
} from '../constants';
import { AJUDA_POR_CHAVE, podeEditarCampo } from '../lib/form-lead';
import { opcoesDoSeletor, rotuloOpcao, sugestoesDoCampo } from '../lib/opcoes';
import { CampoEndereco, CampoIntervalo, CampoUsuario } from './campos-compostos';
import {
  CampoDocumento,
  CampoHora,
  CampoMonetario,
  CampoTelefone,
  CampoTexto,
  CampoTextoLongo,
  INPUT_CLASS,
} from './campos-texto';
import { TagsInput } from './tags-input';

function CampoNumero({ value, onChange, controle }) {
  return (
    <Input
      {...controle}
      className={cn(INPUT_CLASS, 'tabular-nums')}
      inputMode="decimal"
      onChange={(event) => onChange(event.target.value)}
      value={value}
    />
  );
}

function CampoData({ value, onChange, controle }) {
  return (
    <Input
      {...controle}
      className={INPUT_CLASS}
      onChange={(event) => onChange(event.target.value)}
      type="date"
      value={value}
    />
  );
}

function CampoBooleano({ value, onChange, controle }) {
  return <Switch {...controle} checked={value === true} onCheckedChange={onChange} />;
}

function CampoSelecao({ campo, value, onChange, controle, textoVazio = 'Nenhum' }) {
  // Ativas da lista do tenant, mais a inativa que o lead já tem (se tiver).
  const opcoes = opcoesDoSeletor(campo, value);
  // Toda oportunidade tem status: o back dá 400 em `status: null`.
  const aceitaVazio = !campo.obrigatorio && campo.lista !== TIPOS_LISTA.STATUS;

  return (
    <SelectSimples
      {...controle}
      onChange={onChange}
      opcoes={opcoes}
      vazio={aceitaVazio ? textoVazio : undefined}
      value={value}
    />
  );
}

function CampoOpcoesMultiplas({ campo, value, onChange, controle }) {
  function alternar(opcao, marcada) {
    onChange(marcada ? [...value, opcao] : value.filter((atual) => atual !== opcao));
  }

  return (
    <div className="grid gap-2">
      {campo.opcoes.map((opcao) => {
        const opcaoId = `${controle.id}-${opcao}`;

        return (
          <label className="flex items-center gap-2 text-sm" htmlFor={opcaoId} key={opcao}>
            <Checkbox
              checked={value.includes(opcao)}
              disabled={controle.disabled}
              id={opcaoId}
              onCheckedChange={(marcada) => alternar(opcao, marcada)}
            />
            {rotuloOpcao(opcao, campo)}
          </label>
        );
      })}
    </div>
  );
}

/** Tags: entrada livre por nome, com as tags ativas do tenant como sugestão. */
function CampoTags({ campo, value, onChange, controle }) {
  return (
    <TagsInput
      {...controle}
      onChange={onChange}
      sugestoes={sugestoesDoCampo(campo)}
      value={value}
    />
  );
}

const CONTROLE_POR_TIPO = Object.freeze({
  [TIPOS_CAMPO.TEXTO]: CampoTexto,
  [TIPOS_CAMPO.NUMERO]: CampoNumero,
  [TIPOS_CAMPO.DATA]: CampoData,
  [TIPOS_CAMPO.BOOLEANO]: CampoBooleano,
  [TIPOS_CAMPO.SELECAO]: CampoSelecao,
  [TIPOS_CAMPO.TEXTO_LONGO]: CampoTextoLongo,
  [TIPOS_CAMPO.MONETARIO]: CampoMonetario,
  [TIPOS_CAMPO.TELEFONE]: CampoTelefone,
  // E-mail e URL: input de texto com `type` próprio (ver `campos-texto`).
  [TIPOS_CAMPO.CPF]: CampoDocumento,
  [TIPOS_CAMPO.CNPJ]: CampoDocumento,
  [TIPOS_CAMPO.CEP]: CampoDocumento,
  [TIPOS_CAMPO.HORA]: CampoHora,
  [TIPOS_CAMPO.USUARIO]: CampoUsuario,
  [TIPOS_CAMPO.INTERVALO_DATAS]: CampoIntervalo,
  [TIPOS_CAMPO.ENDERECO]: CampoEndereco,
});

/** Controles com mais de um input: o rótulo nomeia o grupo (`fieldset`). */
const CONTROLES_EM_GRUPO = new Set([CampoOpcoesMultiplas, CampoIntervalo, CampoEndereco]);

function temOpcoes(campo) {
  return Array.isArray(campo.opcoes) && campo.opcoes.length > 0;
}

function escolherControle(campo) {
  if (campo.tipo === TIPOS_CAMPO.SELECAO_MULTIPLA) {
    // Sem `opcoes` (caso de `tags`), a seleção múltipla é entrada livre.
    return temOpcoes(campo) ? CampoOpcoesMultiplas : CampoTags;
  }

  return CONTROLE_POR_TIPO[campo.tipo] ?? CampoTexto;
}

/** Por que o campo não se edita (`null` = editável). */
function motivoTravado(campo) {
  if (campo.calculado) {
    return MENSAGEM_CALCULADO;
  }

  if (campo.somenteLeitura) {
    return MENSAGEM_SOMENTE_LEITURA;
  }

  if (campo.semAcessoComercial) {
    return MENSAGEM_SEM_ACESSO_PIPELINE;
  }

  return podeEditarCampo(campo) ? null : MENSAGEM_SEM_PERMISSAO;
}

/**
 * Controle de um campo de `/crm/leads/fields`, escolhido pelo `tipo`.
 * Campo calculado (Lead score com `crm.score`) ou só de ver (`acesso:
 * 'view'`, permissão por campo) aparece travado, com o motivo.
 *
 * @param {{
 *   campo: import('../types').Campo,
 *   id: string,
 *   value: unknown,
 *   onChange: (valor: unknown) => void,
 *   erro?: string | null,
 *   onBlur?: () => void,
 *   ajuda?: string | null,
 *   textoVazio?: string,
 * }} props `onBlur` vai para o input (ex.: checar duplicidade ao sair do campo);
 *   `ajuda` troca a dica padrão da chave (a pergunta do formulário traz a sua)
 */
export function CampoDinamico({ campo, id, value, onChange, erro, onBlur, ajuda, textoVazio }) {
  const Controle = escolherControle(campo);

  return (
    <CampoForm
      ajuda={ajuda ?? AJUDA_POR_CHAVE[campo.chave]}
      comoGrupo={CONTROLES_EM_GRUPO.has(Controle)}
      erro={erro}
      id={id}
      label={campo.label}
      motivoTravado={motivoTravado(campo)}
      obrigatorio={campo.obrigatorio && podeEditarCampo(campo)}
    >
      {(controle) => (
        <Controle
          campo={campo}
          controle={onBlur ? { ...controle, onBlur } : controle}
          onChange={onChange}
          textoVazio={textoVazio}
          value={value}
        />
      )}
    </CampoForm>
  );
}
