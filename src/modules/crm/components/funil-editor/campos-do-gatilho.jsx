/**
 * @file Quando uma automação roda: a etapa, a espera e os campos de cada tipo. O tipo é escolhido em
 * "Nova automação" e não muda depois; o que quase ninguém altera fica em "Mais opções".
 */
import { CampoForm } from '@/components/campo-form';
import { SelectSimples } from '@/components/select-simples';
import { Input } from '@/components/ui/input';

import {
  etapasDoTipo,
  LIMITES_DO_GATILHO,
  OPCOES_DE_DIRECAO,
  QUANDO,
  temEtapaOpcional,
  UNIDADES_DE_ESPERA,
} from '../../lib/automacoes-do-funil';
import { TEXTOS_DAS_AUTOMACOES as T } from '../../lib/automacoes-do-funil-textos';
import { Dobra } from './dobra';

const ROTULO_DA_ETAPA = Object.freeze({
  [QUANDO.ENTROU_NA_ETAPA]: 'Quando entrar na etapa',
  [QUANDO.GANHO]: 'Etapa de ganho',
  [QUANDO.SEM_RESPOSTA]: 'Enquanto o negócio estiver na etapa',
  [QUANDO.DATA_DO_CAMPO]: 'Só para quem está na etapa',
  [QUANDO.SEM_INTERACAO]: 'Só para quem está na etapa',
});

const AJUDA_DO_TIPO = Object.freeze({
  [QUANDO.GANHO]: 'Se o cliente responder ou o negócio for reaberto antes, a mensagem não sai.',
  [QUANDO.SEM_RESPOSTA]:
    'O tempo conta da última mensagem da equipe. Quando o cliente responde, a cobrança para.',
  [QUANDO.DATA_DO_CAMPO]:
    'Uma vez por pessoa em cada data, a partir das 9 h. Vale para quem tem negócio neste funil.',
  [QUANDO.SEM_INTERACAO]:
    'Vale para quem tem negócio neste funil e já escreveu pelo WhatsApp. Os envios são aos poucos.',
});

/**
 * @param {{ id: string, label: string, erro: string | null, valor: unknown, min: number,
 *   max?: number, ajuda?: string, onMudar: (valor: string) => void }} props
 */
export function CampoNumero({ id, label, erro, valor, min, max, ajuda, onMudar }) {
  return (
    <CampoForm ajuda={ajuda} erro={erro} id={id} label={label} obrigatorio>
      {(controle) => (
        <Input
          {...controle}
          inputMode="numeric"
          max={max}
          min={min}
          onChange={(event) => onMudar(event.target.value)}
          type="number"
          value={String(valor ?? '')}
        />
      )}
    </CampoForm>
  );
}

/**
 * A etapa da automação. Depois da venda, com uma só etapa de ganho, não há o que escolher: o campo
 * só aparece se houver erro nela.
 *
 * @param {{
 *   id: string,
 *   gatilho: import('../../api/automacoes.api').GatilhoDeEtapa,
 *   etapas: { chave: string, nome: string, categoria: string }[],
 *   erro: string | null,
 *   onMudar: (etapa: string) => void,
 * }} props
 */
export function CampoEtapa({ id, gatilho, etapas, erro, onMudar }) {
  const opcoes = etapasDoTipo(etapas, gatilho.quando);
  const opcional = temEtapaOpcional(gatilho.quando);
  const semEscolha =
    gatilho.quando === QUANDO.GANHO && opcoes.length === 1 && opcoes[0].chave === gatilho.etapa;

  if (semEscolha && !erro) {
    return null;
  }

  return (
    <CampoForm
      erro={erro}
      id={id}
      label={ROTULO_DA_ETAPA[gatilho.quando ?? QUANDO.ENTROU_NA_ETAPA]}
      obrigatorio={!opcional}
    >
      {(controle) => (
        <SelectSimples
          {...controle}
          onChange={onMudar}
          opcoes={opcoes.map((etapa) => ({ valor: etapa.chave, rotulo: etapa.nome }))}
          placeholder="Escolha a etapa"
          value={gatilho.etapa}
          vazio={opcional ? 'Qualquer (aberto ou ganho)' : undefined}
        />
      )}
    </CampoForm>
  );
}

/** Depois da venda e sem resposta: quantidade e unidade. */
function CamposDaEspera({ gatilho, idBase, erroDe, onMudar }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <CampoNumero
        erro={erroDe('espera')}
        id={`${idBase}-espera`}
        label={gatilho.quando === QUANDO.GANHO ? 'Enviar depois de' : 'Sem resposta há'}
        min={0}
        onMudar={(quantidade) => onMudar({ espera: { ...gatilho.espera, quantidade } })}
        valor={gatilho.espera?.quantidade}
      />
      <CampoForm id={`${idBase}-unidade`} label="Horas ou dias">
        {(controle) => (
          <SelectSimples
            {...controle}
            onChange={(unidade) => onMudar({ espera: { ...gatilho.espera, unidade } })}
            opcoes={[...UNIDADES_DE_ESPERA]}
            value={gatilho.espera?.unidade ?? 'dias'}
          />
        )}
      </CampoForm>
    </div>
  );
}

/** Data do cliente: qual data, quantos dias e se é antes ou depois. */
function CamposDaData({ gatilho, idBase, erroDe, campos, onMudar }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <CampoForm erro={erroDe('campo')} id={`${idBase}-campo`} label="Qual data" obrigatorio>
        {(controle) => (
          <SelectSimples
            {...controle}
            onChange={(campo) => onMudar({ campo })}
            opcoes={campos.map((campo) => ({ valor: campo.chave, rotulo: campo.nome }))}
            placeholder="Escolha a data"
            value={gatilho.campo ?? ''}
          />
        )}
      </CampoForm>
      <CampoNumero
        ajuda={T.noDia}
        erro={erroDe('espera')}
        id={`${idBase}-espera`}
        label="Quantos dias"
        max={LIMITES_DO_GATILHO.DIAS_DA_DATA_MAXIMO}
        min={0}
        onMudar={(quantidade) => onMudar({ espera: { quantidade, unidade: 'dias' } })}
        valor={gatilho.espera?.quantidade}
      />
      <CampoForm erro={erroDe('direcao')} id={`${idBase}-direcao`} label="Antes ou depois">
        {(controle) => (
          <SelectSimples
            {...controle}
            onChange={(direcao) => onMudar({ direcao })}
            opcoes={[...OPCOES_DE_DIRECAO]}
            value={gatilho.direcao ?? 'antes'}
          />
        )}
      </CampoForm>
    </div>
  );
}

/**
 * Os campos de "quando" de uma automação avulsa.
 *
 * @param {{
 *   gatilho: import('../../api/automacoes.api').GatilhoDeEtapa,
 *   idBase: string,
 *   erroDe: (campo: string) => string | null,
 *   etapas: { chave: string, nome: string, categoria: string }[],
 *   campos: { chave: string, nome: string }[],
 *   travas: import('../../api/automacoes.api').GatilhosDoFunil['opcoes']['travas'],
 *   onMudar: (parcial: object) => void,
 * }} props
 */
export function CamposDoGatilho({ gatilho, idBase, erroDe, etapas, campos, travas, onMudar }) {
  const { quando } = gatilho;
  const comum = { gatilho, idBase, erroDe, onMudar };
  const ajuda = AJUDA_DO_TIPO[quando];

  return (
    <>
      <CampoEtapa
        erro={erroDe('etapa')}
        etapas={etapas}
        gatilho={gatilho}
        id={`${idBase}-etapa`}
        onMudar={(etapa) => onMudar({ etapa })}
      />
      {(quando === QUANDO.GANHO || quando === QUANDO.SEM_RESPOSTA) && <CamposDaEspera {...comum} />}
      {quando === QUANDO.DATA_DO_CAMPO && <CamposDaData {...comum} campos={campos} />}
      {quando === QUANDO.SEM_INTERACAO && (
        <CampoNumero
          erro={erroDe('espera')}
          id={`${idBase}-espera`}
          label="Sem conversar há (dias)"
          max={LIMITES_DO_GATILHO.SEM_INTERACAO_MAXIMO_DIAS}
          min={LIMITES_DO_GATILHO.SEM_INTERACAO_MINIMO_DIAS}
          onMudar={(quantidade) => onMudar({ espera: { quantidade, unidade: 'dias' } })}
          valor={gatilho.espera?.quantidade}
        />
      )}
      {ajuda && (
        <p className="text-xs text-muted-foreground">
          {ajuda}
          {quando === QUANDO.SEM_INTERACAO &&
            travas.reativacoesPorDia &&
            ` No máximo ${travas.reativacoesPorDia} por dia.`}
        </p>
      )}
      {quando === QUANDO.SEM_RESPOSTA && (
        <Dobra forcar={Boolean(erroDe('maximoDeFollowUps'))} titulo={T.maisOpcoes}>
          <CampoNumero
            ajuda="Por pessoa, até ela responder."
            erro={erroDe('maximoDeFollowUps')}
            id={`${idBase}-maximo`}
            label="Cobrar no máximo quantas vezes"
            max={travas.followUpsTeto ?? LIMITES_DO_GATILHO.FOLLOW_UPS_TETO}
            min={1}
            onMudar={(maximoDeFollowUps) => onMudar({ maximoDeFollowUps })}
            valor={gatilho.maximoDeFollowUps}
          />
        </Dobra>
      )}
      {quando === QUANDO.SEM_INTERACAO && (
        <Dobra forcar={Boolean(erroDe('intervaloMinimoDias'))} titulo={T.maisOpcoes}>
          <CampoNumero
            erro={erroDe('intervaloMinimoDias')}
            id={`${idBase}-intervalo`}
            label="Dias até poder chamar a mesma pessoa de novo"
            max={LIMITES_DO_GATILHO.INTERVALO_MAXIMO_DIAS}
            min={LIMITES_DO_GATILHO.INTERVALO_MINIMO_DIAS}
            onMudar={(intervaloMinimoDias) => onMudar({ intervaloMinimoDias })}
            valor={gatilho.intervaloMinimoDias}
          />
        </Dobra>
      )}
    </>
  );
}
