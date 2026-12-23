/**
 * @file Seções das métricas (M9.7): MRR mês a mês com o que entrou e saiu, MRR por plano e
 * inadimplência (o atraso de hoje e o que aconteceu com o que venceu em cada mês).
 */
import { SectionIntro } from '@/components/section-intro';
import { textoDeCentavos } from '@/lib/dinheiro';
import { rotuloDoMes } from '@/modules/crm/lib/forecast-textos';

import { contar } from '../../lib/ciclo';
import {
  barrasDoAtraso,
  barrasPorPlano,
  dicaDoMrr,
  dicaDosVencimentos,
  linhaDoMovimento,
  MOVIMENTOS,
  pontosDoGrafico,
  SERIES_DO_MRR,
  SERIES_DOS_VENCIMENTOS,
  textoDoPercentual,
} from '../../lib/metricas';
import { BarrasPorItem } from './barras-por-item';
import { GraficoMensal } from './grafico-mensal';
import { TabelaMensal } from './tabela-mensal';

function Secao({ id, titulo, descricao, children, ...props }) {
  return (
    <section aria-labelledby={id} className="grid min-w-0 content-start gap-3" {...props}>
      <SectionIntro description={descricao} title={titulo} titleId={id} />
      {children}
    </section>
  );
}

function Vazio({ children }) {
  return (
    <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
      {children}
    </p>
  );
}

const COLUNAS_DO_MOVIMENTO = [
  'MRR no começo',
  ...MOVIMENTOS.map(({ rotulo }) => rotulo),
  'MRR no fim',
];

const celulasDoMovimento = ({ movimento, mrrCentavos, entraramESairam }) => [
  { texto: textoDeCentavos(movimento.inicialCentavos) },
  ...linhaDoMovimento(movimento).map(({ texto, clientes }) => ({ texto, detalhe: clientes })),
  {
    texto: textoDeCentavos(mrrCentavos),
    forte: true,
    detalhe:
      entraramESairam > 0
        ? contar(entraramESairam, 'entrou e saiu no mês', 'entraram e saíram no mês')
        : null,
  },
];

/** @param {{ meses: any[] }} props */
export function ReceitaMesAMes({ meses }) {
  const pontos = pontosDoGrafico(meses, SERIES_DO_MRR);

  return (
    <Secao
      descricao="O que entrou e o que saiu em cada mês. Migrado é quem já pagava por fora, e não conta como novo. Reativação é de quem cancelou e voltou; retomada, de quem estava em pausa ou com a conta suspensa."
      id="metricas-receita"
      titulo="MRR mês a mês"
      data-tour="assinaturas-metricas-receita"
    >
      {pontos && (
        <GraficoMensal
          linhasDaDica={dicaDoMrr}
          pontos={pontos}
          series={SERIES_DO_MRR}
          titulo="Gráfico do MRR por mês"
        />
      )}
      <TabelaMensal
        celulas={celulasDoMovimento}
        colunas={COLUNAS_DO_MOVIMENTO}
        meses={meses}
        rotulo="O que entrou e saiu do MRR"
      />
    </Secao>
  );
}

/** @param {{ mes: any }} props o atual */
export function ReceitaPorPlano({ mes }) {
  const itens = barrasPorPlano(mes);

  return (
    <Secao
      descricao={`Em ${rotuloDoMes(mes.mes)}. Os add-ons contam no plano da assinatura.`}
      id="metricas-planos"
      titulo="MRR por plano"
    >
      {itens.length > 0 ? (
        <BarrasPorItem cor="var(--primary)" itens={itens} rotulo="MRR por plano" />
      ) : (
        <Vazio>Nenhum plano com receita neste mês.</Vazio>
      )}
    </Secao>
  );
}

/** @param {{ atraso: any[] }} props a foto de hoje */
export function AtrasoDeHoje({ atraso }) {
  const itens = barrasDoAtraso(atraso);
  const total = itens.reduce((soma, { valorCentavos }) => soma + valorCentavos, 0);

  return (
    <Secao
      descricao={`Cobranças vencidas e em aberto, por dias de atraso. Total: ${textoDeCentavos(total)}.`}
      id="metricas-atraso"
      titulo="Atraso de hoje"
      data-tour="assinaturas-metricas-atraso"
    >
      {total > 0 ? (
        <BarrasPorItem cor="var(--destructive)" itens={itens} rotulo="Atraso de hoje por faixa" />
      ) : (
        <Vazio>Nenhuma cobrança em atraso hoje.</Vazio>
      )}
    </Secao>
  );
}

const COLUNAS_DOS_VENCIMENTOS = [
  'Venceu',
  ...SERIES_DOS_VENCIMENTOS.map(({ rotulo }) => rotulo),
  'Inadimplência',
];

const celulasDosVencimentos = (mes) => [
  { texto: textoDeCentavos(mes.vencimentos.vencidoCentavos) },
  ...SERIES_DOS_VENCIMENTOS.map(({ ler }) => ({ texto: textoDeCentavos(ler(mes)) })),
  { texto: textoDoPercentual(mes.vencimentos.inadimplenciaPercentual), forte: true },
];

/** @param {{ meses: any[] }} props */
export function VencimentosPorMes({ meses }) {
  const pontos = pontosDoGrafico(meses, SERIES_DOS_VENCIMENTOS);

  return (
    <Secao
      descricao="O que aconteceu com o que venceu em cada mês. Inadimplência é a parte que continua sem pagar; um mês antigo melhora se alguém pagar depois."
      id="metricas-vencimentos"
      titulo="Vencimentos por mês"
    >
      {pontos && (
        <GraficoMensal
          linhasDaDica={dicaDosVencimentos}
          pontos={pontos}
          series={SERIES_DOS_VENCIMENTOS}
          titulo="Gráfico dos vencimentos por mês"
        />
      )}
      <TabelaMensal
        celulas={celulasDosVencimentos}
        colunas={COLUNAS_DOS_VENCIMENTOS}
        meses={meses}
        rotulo="Vencimentos por mês"
      />
    </Secao>
  );
}
