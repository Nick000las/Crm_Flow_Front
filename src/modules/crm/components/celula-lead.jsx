/**
 * @file Valor de uma célula, renderizado pelo tipo da coluna. `completo` (ficha) mostra o texto
 * longo inteiro; na tabela ele fica em uma linha. `semLink` evita link dentro de link quando a
 * célula já está no link do lead.
 */
import { TextoCortado } from '@/components/texto-cortado';
import { cn } from '@/lib/utils';

import { CHAVE_PROBABILIDADE, CHAVE_SCORE, TIPOS_CAMPO } from '../constants';
import { textoDaCelulaCiclo } from '../lib/celula-ciclo';
import { TIPO_COLUNA } from '../lib/colunas';
import {
  formatarCep,
  formatarCnpj,
  formatarCpf,
  formatarData,
  formatarEndereco,
  formatarInstante,
  formatarIntervalo,
  formatarMoeda,
  formatarNumero,
  formatarTelefone,
  urlSegura,
} from '../lib/formatadores';
import { opcaoDoCampo } from '../lib/opcoes';
import { AcoesDoTelefone } from './acoes-do-telefone';
import { OpcaoBadge } from './opcao-badge';
import { SeloCiclo } from './selo-ciclo';
import { SeloScore } from './selo-score';

const MAX_BADGES = 2;
const TAMANHO_ID_CURTO = 8;
const DADO = 'tabular-nums';
/** Documentos (M11) chegam sem máscara: o front aplica pelo tipo. */
const MASCARA_POR_TIPO = Object.freeze({
  [TIPOS_CAMPO.CPF]: formatarCpf,
  [TIPOS_CAMPO.CNPJ]: formatarCnpj,
  [TIPOS_CAMPO.CEP]: formatarCep,
});

const LINK = 'underline-offset-4 outline-none hover:underline focus-visible:underline';

function Vazio() {
  return (
    <>
      <span className="text-muted-foreground" aria-hidden="true">
        —
      </span>
      <span className="sr-only">Sem valor</span>
    </>
  );
}

function Opcoes({ valores, campo, cortar }) {
  const visiveis = valores.slice(0, MAX_BADGES);
  const restantes = valores.length - visiveis.length;

  return (
    <span className={cn('flex items-center gap-1', !cortar && 'flex-wrap')}>
      {visiveis.map((valor) => (
        <OpcaoBadge
          className={cortar ? 'min-w-0 shrink' : undefined}
          cortar={cortar}
          key={valor}
          opcao={opcaoDoCampo(campo, valor)}
        />
      ))}
      {restantes > 0 && (
        <span
          className={`${DADO} text-xs text-muted-foreground`}
          title={valores
            .slice(MAX_BADGES)
            .map((valor) => opcaoDoCampo(campo, valor).label)
            .join(', ')}
        >
          +{restantes}
        </span>
      )}
    </span>
  );
}

function Responsavel({ id, nomePorId }) {
  const nome = nomePorId.get(id);

  if (nome) {
    return nome;
  }

  // Sem `/crm/usuarios` (ou usuário removido), o ID curto ainda identifica.
  return (
    <span className={`${DADO} text-xs text-muted-foreground`} title={id}>
      {id.slice(0, TAMANHO_ID_CURTO)}
    </span>
  );
}

/** Na coluna da tabela, uma linha só, com o texto inteiro na dica. */
function Texto({ cortar, children }) {
  return cortar ? <TextoCortado className="block truncate">{children}</TextoCortado> : children;
}

/** Só http/https vira link; o resto aparece como texto (nunca num `href`). */
function Url({ valor }) {
  const href = urlSegura(valor);

  if (!href) {
    return String(valor);
  }

  return (
    <a className={`${LINK} break-all`} href={href} rel="noopener noreferrer" target="_blank">
      {String(valor)}
      <span className="sr-only"> (abre em nova aba)</span>
    </a>
  );
}

/**
 * Valor de uma célula, renderizado pelo tipo da coluna. `completo` (ficha)
 * mostra o texto longo inteiro; na tabela ele fica em uma linha. `semLink`
 * evita link dentro de link quando a célula já está no link do lead.
 * `comContato` põe "WhatsApp" e "Ligar" ao lado do telefone.
 *
 * @param {{
 *   coluna: import('../lib/colunas').Coluna,
 *   valor: unknown,
 *   nomePorId: Map<string, string>,
 *   completo?: boolean,
 *   semLink?: boolean,
 *   cortar?: boolean,
 *   comContato?: boolean,
 * }} props
 */
export function CelulaLead({
  coluna,
  valor,
  nomePorId,
  completo = false,
  semLink = false,
  cortar = false,
  comContato = false,
}) {
  if (valor === null || valor === undefined || valor === '') {
    return <Vazio />;
  }

  // Ciclo de vida (FC4): o chip lê o lead inteiro; sem ciclo conhecido, vazio.
  if (coluna.tipo === TIPO_COLUNA.CICLO) {
    return textoDaCelulaCiclo(coluna, valor) ? <SeloCiclo lead={valor} /> : <Vazio />;
  }

  if (
    coluna.tipo === TIPO_COLUNA.MES_ANO ||
    coluna.tipo === TIPO_COLUNA.DIA ||
    coluna.tipo === TIPO_COLUNA.INTEIRO
  ) {
    const texto = textoDaCelulaCiclo(coluna, valor);

    return texto ? <span className={DADO}>{texto}</span> : <Vazio />;
  }

  // Lead score: selo da faixa (`crm.score`; sem a flag, só o número).
  if (coluna.id === CHAVE_SCORE) {
    return <SeloScore valor={valor} />;
  }

  if (coluna.id === CHAVE_PROBABILIDADE) {
    return <span className={DADO}>{formatarNumero(valor) ?? '—'}%</span>;
  }

  const mascara = MASCARA_POR_TIPO[coluna.tipo];

  if (mascara) {
    return <span className={DADO}>{mascara(valor)}</span>;
  }

  switch (coluna.tipo) {
    case TIPO_COLUNA.MOEDA:
    case TIPOS_CAMPO.MONETARIO:
      return <span className={DADO}>{formatarMoeda(valor) ?? '—'}</span>;
    case TIPO_COLUNA.INSTANTE:
      return <span className={DADO}>{formatarInstante(valor) ?? '—'}</span>;
    // Item de layout (`lead.responsavel`) chega com tipo `usuario`.
    case TIPO_COLUNA.RESPONSAVEL:
    case TIPOS_CAMPO.USUARIO:
      return (
        <Texto cortar={cortar}>
          <Responsavel id={String(valor)} nomePorId={nomePorId} />
        </Texto>
      );
    case TIPOS_CAMPO.NUMERO:
      return <span className={DADO}>{formatarNumero(valor) ?? '—'}</span>;
    case TIPOS_CAMPO.DATA:
      return <span className={DADO}>{formatarData(valor) ?? '—'}</span>;
    case TIPOS_CAMPO.BOOLEANO:
      return valor ? 'Sim' : 'Não';
    case TIPOS_CAMPO.TELEFONE: {
      const numero = <span className={`${DADO} whitespace-nowrap`}>{formatarTelefone(valor)}</span>;

      return comContato ? (
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {numero}
          <AcoesDoTelefone telefone={valor} />
        </span>
      ) : (
        numero
      );
    }

    case TIPOS_CAMPO.HORA:
      return <span className={DADO}>{String(valor)}</span>;
    case TIPOS_CAMPO.INTERVALO_DATAS:
      return <span className={DADO}>{formatarIntervalo(valor) ?? '—'}</span>;
    case TIPOS_CAMPO.ENDERECO: {
      const texto = formatarEndereco(valor);

      if (!texto) {
        return <Vazio />;
      }

      return completo ? texto : <TextoCortado className="line-clamp-1">{texto}</TextoCortado>;
    }

    case TIPOS_CAMPO.EMAIL: {
      const texto = cortar ? (
        <TextoCortado className="block truncate">{String(valor)}</TextoCortado>
      ) : (
        String(valor)
      );

      return semLink ? (
        texto
      ) : (
        <a
          className={cortar ? `${LINK} block` : `${LINK} break-all`}
          href={`mailto:${String(valor)}`}
        >
          {texto}
        </a>
      );
    }

    case TIPOS_CAMPO.URL:
      return <Texto cortar={cortar}>{semLink ? String(valor) : <Url valor={valor} />}</Texto>;
    case TIPOS_CAMPO.TEXTO_LONGO:
      return completo ? (
        <span className="whitespace-pre-wrap">{String(valor)}</span>
      ) : (
        <TextoCortado className="line-clamp-1">{String(valor)}</TextoCortado>
      );
    case TIPOS_CAMPO.SELECAO:
      return <OpcaoBadge cortar={cortar} opcao={opcaoDoCampo(coluna.campo, valor)} />;
    case TIPOS_CAMPO.SELECAO_MULTIPLA:
      return Array.isArray(valor) && valor.length > 0 ? (
        <Opcoes campo={coluna.campo} cortar={cortar} valores={valor} />
      ) : (
        <Vazio />
      );
    default:
      return <Texto cortar={cortar}>{String(valor)}</Texto>;
  }
}
