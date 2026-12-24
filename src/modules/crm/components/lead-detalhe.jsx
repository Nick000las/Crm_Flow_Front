/**
 * @file Lead em modo leitura. Com layout, pelas seções configuradas; sem, por camada. A
 * formatação é a mesma da tabela (`CelulaLead`), para o valor nunca aparecer de dois jeitos.
 * O que já aparece no topo da ficha não se repete, e a venda fica na aba Negócios.
 * Campos sem valor ficam recolhidos sob demanda para manter a leitura direta.
 */
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { Surge } from '@/components/motion/surge';
import { Button } from '@/components/ui/button';
import { textoDaOrigem } from '@/lib/origem-whatsapp';
import { cn } from '@/lib/utils';

import { CAMADA, TIPOS_CAMPO } from '../constants';
import { textoDaCelulaCiclo } from '../lib/celula-ciclo';
import { lerValorDaColuna, lerValorDoCampo, TIPO_COLUNA } from '../lib/colunas';
import { ehCampoComercial } from '../lib/form-lead';
import { formatarEndereco } from '../lib/formatadores';
import { colunaDoItem } from '../lib/layout';
import { CelulaLead } from './celula-lead';

const GRUPOS = Object.freeze([
  { camada: CAMADA.CAMADA_1, titulo: 'Contato' },
  { camada: CAMADA.CAMADA_2, titulo: 'Dados adicionais' },
  { camada: CAMADA.CAMADA_3, titulo: 'Campos personalizados' },
]);

const COLUNA_RESPONSAVEL = {
  id: 'responsavel',
  label: 'Responsável',
  tipo: TIPO_COLUNA.RESPONSAVEL,
};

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

function Item({ label, className, children }) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-0.5 py-2.5 sm:grid-cols-[minmax(8.5rem,11rem)_minmax(0,1fr)] sm:items-baseline sm:gap-4',
        className,
      )}
    >
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm text-foreground break-words">{children}</dd>
    </div>
  );
}

function Grupo({ titulo, quantidade, children }) {
  return (
    <section className="grid gap-2">
      <h3 className="eyebrow px-0.5 text-muted-foreground">{titulo}</h3>
      <AlturaNaTroca chave={quantidade ?? 0}>
        <dl className="surface-subtle divide-y divide-border/60 px-4">{children}</dl>
      </AlturaNaTroca>
    </section>
  );
}

/** Constrói a lista normalizada de seções com seus itens e valores já resolvidos. */
function montarSecoes({ lead, campos, layout }) {
  const secoes = [];
  // Os destaques já aparecem no topo da ficha: não se repetem aqui.
  const noTopo = new Set((layout?.destaques ?? []).map((item) => colunaDoItem(item).id));

  if (layout) {
    for (const secao of layout.secoes) {
      secoes.push({
        key: secao.nome,
        titulo: secao.nome,
        itens: secao.campos
          .filter((item) => !noTopo.has(colunaDoItem(item).id))
          .map((item) => {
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
      // Os dados da venda ficam em cada negócio (aba Negócios).
      const doGrupo = campos.filter(
        (campo) =>
          campo.camada === camada && (camada === CAMADA.CAMADA_3 || !ehCampoComercial(campo.chave)),
      );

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

  if (!nasSecoes.has(COLUNA_RESPONSAVEL.id) && !noTopo.has(COLUNA_RESPONSAVEL.id)) {
    const valor = lerValorDaColuna(lead, COLUNA_RESPONSAVEL);

    secoes.push({
      key: '__equipe',
      titulo: 'Equipe',
      itens: [
        {
          key: COLUNA_RESPONSAVEL.id,
          label: COLUNA_RESPONSAVEL.label,
          coluna: COLUNA_RESPONSAVEL,
          valor,
          completo: false,
          preenchido: temValor(COLUNA_RESPONSAVEL, valor),
        },
      ],
    });
  }

  return secoes;
}

/**
 * Lead em modo leitura. Com layout, pelas seções configuradas; sem, por
 * camada. A formatação é a mesma da tabela (`CelulaLead`), para o valor
 * nunca aparecer de dois jeitos.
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
    <div className="flex flex-col gap-5">
      {secoes.map((secao) => {
        const visiveis = exibirVazios ? secao.itens : secao.itens.filter((item) => item.preenchido);

        return (
          <Surge gap={5} key={secao.key} visivel={visiveis.length > 0}>
            <Grupo quantidade={visiveis.length} titulo={secao.titulo}>
              {visiveis.map((item) => (
                <Item
                  // Os vazios se intercalam com os preenchidos: só esmaecem, sem `Recolhivel`.
                  className={mostrarVazios && !item.preenchido ? 'flow-aparece' : undefined}
                  key={item.key}
                  label={item.label}
                >
                  <CelulaLead
                    comContato
                    completo={item.completo}
                    coluna={item.coluna}
                    nomePorId={nomePorId}
                    valor={item.valor}
                  />
                </Item>
              ))}
            </Grupo>
          </Surge>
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
