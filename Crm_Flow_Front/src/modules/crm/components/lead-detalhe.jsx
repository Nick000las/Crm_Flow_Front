/**
 * @file Lead em modo leitura. Com layout, pelas seções configuradas; sem, por camada. A
 * formatação é a mesma da tabela (`CelulaLead`), para o valor nunca aparecer de dois jeitos.
 * Valor e Responsável ficam em "Negócio", a não ser que o layout já os tenha posto numa seção.
 * Campos sem valor ficam recolhidos sob demanda para manter a leitura direta.
 */
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { textoDaOrigem } from '@/lib/origem-whatsapp';

import { CAMADA, TIPOS_CAMPO } from '../constants';
import { textoDaCelulaCiclo } from '../lib/celula-ciclo';
import { lerValorDaColuna, lerValorDoCampo, TIPO_COLUNA } from '../lib/colunas';
import { formatarEndereco } from '../lib/formatadores';
import { colunaDoItem } from '../lib/layout';
import { CelulaLead } from './celula-lead';

const GRUPOS = Object.freeze([
  { camada: CAMADA.CAMADA_1, titulo: 'Contato' },
  { camada: CAMADA.CAMADA_2, titulo: 'Dados adicionais' },
  { camada: CAMADA.CAMADA_3, titulo: 'Campos personalizados' },
]);

const COLUNA_VALOR = { id: 'valor', label: 'Valor', tipo: TIPO_COLUNA.MOEDA };
const COLUNA_RESPONSAVEL = {
  id: 'responsavel',
  label: 'Responsável',
  tipo: TIPO_COLUNA.RESPONSAVEL,
};
const COLUNAS_NEGOCIO = Object.freeze([COLUNA_VALOR, COLUNA_RESPONSAVEL]);

const TIPOS_CICLO = new Set([
  TIPO_COLUNA.CICLO,
  TIPO_COLUNA.MES_ANO,
  TIPO_COLUNA.DIA,
  TIPO_COLUNA.INTEIRO,
]);

/** Verifica se um campo tem valor visível (espelha o critério de vazio de `CelulaLead`). */
function temValor(coluna, valor) {
  if (valor === null || valor === undefined || valor === '') {
    return false;
  }

  if (Array.isArray(valor)) {
    return valor.length > 0;
  }

  if (TIPOS_CICLO.has(coluna.tipo)) {
    return Boolean(textoDaCelulaCiclo(coluna, valor));
  }

  if (coluna.tipo === TIPOS_CAMPO.ENDERECO) {
    return Boolean(formatarEndereco(valor));
  }

  return true;
}

function Item({ label, children }) {
  return (
    <div className="grid grid-cols-1 gap-0.5 py-2.5 sm:grid-cols-[minmax(8.5rem,11rem)_minmax(0,1fr)] sm:items-baseline sm:gap-4">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm text-foreground break-words">{children}</dd>
    </div>
  );
}

function Grupo({ titulo, children }) {
  return (
    <section className="grid gap-2">
      <h3 className="eyebrow px-0.5 text-muted-foreground">{titulo}</h3>
      <dl className="divide-y divide-border/60 rounded-xl border border-border/80 bg-surface/40 px-4">
        {children}
      </dl>
    </section>
  );
}

/** Constrói a lista normalizada de seções com seus itens e valores já resolvidos. */
function montarSecoes({ lead, campos, layout }) {
  const secoes = [];

  if (layout) {
    for (const secao of layout.secoes) {
      secoes.push({
        key: secao.nome,
        titulo: secao.nome,
        itens: secao.campos.map((item) => {
          const coluna = colunaDoItem(item);
          const valor = lerValorDaColuna(lead, coluna);

          return {
            key: item.ref,
            label: item.label,
            coluna,
            valor,
            completo: true,
            preenchido: temValor(coluna, valor),
          };
        }),
      });
    }
  } else {
    for (const { camada, titulo } of GRUPOS) {
      const doGrupo = campos.filter((campo) => campo.camada === camada);

      if (doGrupo.length > 0) {
        secoes.push({
          key: camada,
          titulo,
          itens: doGrupo.map((campo) => {
            const coluna = { id: campo.chave, label: campo.label, tipo: campo.tipo, campo };
            const valor = lerValorDoCampo(lead, campo);

            return {
              key: campo.chave,
              label: campo.label,
              coluna,
              valor,
              completo: true,
              preenchido: temValor(coluna, valor),
            };
          }),
        });
      }
    }
  }

  const nasSecoes = new Set(
    (layout?.secoes ?? []).flatMap((secao) => secao.campos.map((item) => colunaDoItem(item).id)),
  );
  const negocio = COLUNAS_NEGOCIO.filter((coluna) => !nasSecoes.has(coluna.id));

  if (negocio.length > 0) {
    secoes.push({
      key: '__negocio',
      titulo: 'Negócio',
      itens: negocio.map((coluna) => {
        const valor = lerValorDaColuna(lead, coluna);

        return {
          key: coluna.id,
          label: coluna.label,
          coluna,
          valor,
          completo: false,
          preenchido: temValor(coluna, valor),
        };
      }),
    });
  }

  return secoes;
}

/**
 * Lead em modo leitura. Com layout, pelas seções configuradas; sem, por
 * camada. A formatação é a mesma da tabela (`CelulaLead`), para o valor
 * nunca aparecer de dois jeitos. Valor e Responsável ficam em "Negócio",
 * a não ser que o layout já os tenha posto numa seção.
 *
 * @param {{
 *   lead: import('../types').Lead,
 *   campos: import('../types').Campo[],
 *   layout: import('../lib/layout').LayoutEfetivo | null,
 *   nomePorId: Map<string, string>,
 * }} props
 */
export function LeadDetalhe({ lead, campos, layout, nomePorId }) {
  const [mostrarVazios, setMostrarVazios] = useState(false);
  const secoes = montarSecoes({ lead, campos, layout });
  // S2-E05: link `wa.me` com código ou anúncio; o back grava uma vez, só leitura.
  const origemDoAtendimento = textoDaOrigem(lead.origem_codigo, lead.origem_detalhe);
  const totalPreenchidos = secoes.reduce(
    (acc, secao) => acc + secao.itens.filter((item) => item.preenchido).length,
    0,
  );
  const totalVazios = secoes.reduce(
    (acc, secao) => acc + secao.itens.filter((item) => !item.preenchido).length,
    0,
  );
  // Se o lead não tem nenhum campo preenchido, exibe tudo para não deixar a aba vazia.
  const exibirVazios = mostrarVazios || totalPreenchidos === 0;

  return (
    <div className="grid gap-5">
      {secoes.map((secao) => {
        const visiveis = exibirVazios ? secao.itens : secao.itens.filter((item) => item.preenchido);

        if (visiveis.length === 0) {
          return null;
        }

        return (
          <Grupo key={secao.key} titulo={secao.titulo}>
            {visiveis.map((item) => (
              <Item key={item.key} label={item.label}>
                <CelulaLead
                  completo={item.completo}
                  coluna={item.coluna}
                  nomePorId={nomePorId}
                  valor={item.valor}
                />
              </Item>
            ))}
          </Grupo>
        );
      })}

      {origemDoAtendimento && (
        <Grupo titulo="Origem do atendimento">
          <Item label="Chegou por">
            <span data-testid="origem-do-atendimento">{origemDoAtendimento}</span>
          </Item>
        </Grupo>
      )}

      {totalVazios > 0 && totalPreenchidos > 0 && (
        <div>
          <Button
            aria-expanded={mostrarVazios}
            className="text-muted-foreground hover:text-foreground"
            onClick={() => setMostrarVazios((atual) => !atual)}
            size="sm"
            type="button"
            variant="ghost"
          >
            <ChevronDown
              aria-hidden="true"
              className={`size-4 transition-transform ${mostrarVazios ? 'rotate-180' : ''}`}
            />
            {mostrarVazios
              ? 'Ocultar campos vazios'
              : `Mostrar ${totalVazios} ${totalVazios === 1 ? 'campo vazio' : 'campos vazios'}`}
          </Button>
        </div>
      )}
    </div>
  );
}
