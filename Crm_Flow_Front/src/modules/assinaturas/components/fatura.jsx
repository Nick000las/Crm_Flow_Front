/**
 * @file A página da fatura (M9.5), igual na conta da empresa e na Matiz: quem emite e recebe, itens, total,
 * documentos de crédito e a nota. Imprime pelo navegador; na impressão sai só a folha (`index.css`).
 */
import { ExternalLink, Printer, SearchX } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { FormSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { textoDeCentavos } from '@/lib/dinheiro';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';
import { toApiError } from '@/services/api-error';

import { rotuloDaForma } from '../lib/catalogo';
import { estadoDaCobranca, textoDoPeriodo } from '../lib/ciclo';
import {
  linkSeguro,
  partesDaFatura,
  rotuloDoTotal,
  textoDaNotaNaFatura,
  textoDoCredito,
} from '../lib/faturas';
import { ArquivosDaNota } from './arquivos-da-nota';

const NAO_ENCONTRADA = 404;

function Parte({ titulo, parte }) {
  return (
    <section className="min-w-0">
      <h3 className="text-xs text-muted-foreground">{titulo}</h3>
      <p className="font-medium break-words">{parte.nome}</p>
      {parte.linhas.map((linha) => (
        <p className="break-words" key={linha}>
          {linha}
        </p>
      ))}
    </section>
  );
}

function Linha({ rotulo, centavos, forte = false }) {
  return (
    <p className={`flex justify-between gap-3 ${forte ? 'text-base font-semibold' : ''}`}>
      <span className="min-w-0 break-words">{rotulo}</span>
      <span className="shrink-0 tabular-nums">{textoDeCentavos(centavos)}</span>
    </p>
  );
}

function Conta({ fatura }) {
  const { itens, valorCentavos, descontoCentavos, acrescimoCentavos, totalCentavos } = fatura;

  return (
    <section className="grid gap-2 border-t border-border pt-4">
      <h3 className="font-semibold">Itens</h3>
      {itens.map(({ descricao, quantidade, valorCentavos: valor }, indice) => (
        // As linhas não têm id e a ordem não muda.
        <Linha
          centavos={valor}
          key={indice}
          rotulo={
            quantidade > 1 ? `${descricao} (${quantidade.toLocaleString('pt-BR')})` : descricao
          }
        />
      ))}
      <div className="grid gap-2 border-t border-border pt-2">
        {(descontoCentavos > 0 || acrescimoCentavos > 0) && (
          <Linha centavos={valorCentavos} rotulo="Subtotal" />
        )}
        {descontoCentavos > 0 && <Linha centavos={-descontoCentavos} rotulo="Desconto" />}
        {acrescimoCentavos > 0 && <Linha centavos={acrescimoCentavos} rotulo="Acréscimos" />}
        <Linha centavos={totalCentavos} forte rotulo={rotuloDoTotal(fatura.estado)} />
      </div>
    </section>
  );
}

function Nota({ nota }) {
  const texto = textoDaNotaNaFatura(nota);

  return (
    texto && (
      <section className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-4">
        <p className="font-medium">{texto}</p>
        {nota.codigoVerificacao && (
          <p className="text-muted-foreground">Código de verificação: {nota.codigoVerificacao}</p>
        )}
        <ArquivosDaNota nota={nota} qual={texto} />
      </section>
    )
  );
}

function Folha({ fatura }) {
  const { numero, emitidaEm, vencimento, periodoInicio, periodoFim, pagamento, creditos } = fatura;
  const { rotulo, variante } = estadoDaCobranca(fatura);
  const { emissor, cliente } = partesDaFatura(fatura);

  return (
    <article
      aria-label={`Fatura nº ${numero}`}
      className="grid gap-5 rounded-xl border border-border bg-card p-5 text-sm text-card-foreground sm:p-8"
      data-folha
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Fatura nº {numero}</h2>
          <p className="text-muted-foreground">Emitida em {formatarDia(emitidaEm)}</p>
        </div>
        <Badge variant={variante}>{rotulo}</Badge>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
        <Parte parte={emissor} titulo="Emitida por" />
        <Parte parte={cliente} titulo="Cliente" />
      </div>
      <div className="grid gap-0.5">
        <p>Vencimento: {formatarDia(vencimento)}</p>
        <p>Período: {textoDoPeriodo(periodoInicio, periodoFim)}</p>
        {pagamento && (
          <p>
            Pago em {formatarDia(pagamento.pagoEm)}
            {pagamento.forma && ` · ${rotuloDaForma(pagamento.forma)}`}
          </p>
        )}
      </div>
      <Conta fatura={fatura} />
      {creditos.length > 0 && (
        <section className="grid gap-1 border-t border-border pt-4">
          <h3 className="font-semibold">Devoluções</h3>
          {creditos.map((credito) => (
            <p key={credito.numero}>{textoDoCredito(credito)}</p>
          ))}
        </section>
      )}
      <Nota nota={fatura.nota} />
      <p className="border-t border-border pt-4 text-muted-foreground">
        Este documento não é uma nota fiscal.
      </p>
    </article>
  );
}

function Conteudo({ consulta }) {
  const { data: fatura, error } = consulta;

  if (error && toApiError(error).status === NAO_ENCONTRADA) {
    return (
      <EmptyState
        description="Confira o endereço ou procure na lista."
        icon={SearchX}
        title="Fatura não encontrada"
      />
    );
  }

  if (consulta.isPending) {
    return <FormSkeleton fields={6} label="Carregando a fatura…" />;
  }

  return fatura ? (
    <Folha fatura={fatura} />
  ) : (
    <ApiErrorAlert error={error} title="Não foi possível carregar a fatura" />
  );
}

/**
 * @param {{ consulta: import('@tanstack/react-query').UseQueryResult<any>,
 *   trilha: { label: string, to: string }[], paraPagar?: boolean }} props `paraPagar`: mostra "Pagar" a quem deve
 */
export function PaginaDaFatura({ consulta, trilha, paraPagar = false }) {
  const { data: fatura } = consulta;
  const link = paraPagar && linkSeguro(fatura?.link);

  return (
    <div className="mx-auto w-full max-w-3xl">
      <PageHeader
        actions={
          fatura && (
            <>
              <Button
                data-tour="fatura-imprimir"
                onClick={() => window.print()}
                type="button"
                variant="outline"
              >
                <Printer aria-hidden="true" />
                Imprimir
              </Button>
              {link && (
                <a
                  className={buttonVariants()}
                  href={link}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <ExternalLink aria-hidden="true" />
                  Pagar
                  <span className="sr-only">, em nova aba</span>
                </a>
              )}
            </>
          )
        }
        title={fatura ? `Fatura nº ${fatura.numero}` : 'Fatura'}
        trail={trilha}
      />
      <Conteudo consulta={consulta} />
    </div>
  );
}
