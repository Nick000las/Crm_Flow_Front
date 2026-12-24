/**
 * @file Abas de cobranças e histórico de uma assinatura (M9.2 a M9.6), paginadas, da mais
 * nova para a mais antiga.
 */
import { useState } from 'react';
import { ChevronDown, History, Receipt } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { LoadingState } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { textoDeCentavos } from '@/lib/dinheiro';
import { formatarMomento } from '@/lib/status-plataforma';
import { hojeEmSaoPaulo } from '@/modules/admin/lib/pagamentos';
import { Paginacao } from '@/modules/crm/components/paginacao';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

import { useListaDaAssinatura } from '../hooks/use-assinaturas';
import { TAMANHOS_DA_LISTA } from '../lib/assinaturas';
import { rotuloDaForma } from '../lib/catalogo';
import {
  COBRANCA_ABERTA,
  descreverEvento,
  estadoDaCobranca,
  textoDoPeriodo,
  tipoDaCobranca,
} from '../lib/ciclo';
import { aPagarDe, operacoesDaCobranca, recebidoDe } from '../lib/operacoes';
import { CobrancaNoAsaas } from './cobranca-no-asaas';
import { ContaDaCobranca } from './conta-da-cobranca';
import { NotaDaCobranca } from './nota-da-cobranca';

function Lista({ assinaturaId, lista, carregando, erro, porPagina, vazio, children }) {
  const [pagina, setPagina] = useState({ pagina: 1, tamanho: TAMANHOS_DA_LISTA[0] });
  const consulta = useListaDaAssinatura(assinaturaId, lista, pagina);

  if (consulta.isPending) {
    return <LoadingState label={carregando} />;
  }

  if (!consulta.data) {
    return <ApiErrorAlert error={consulta.error} title={erro} />;
  }

  const { itens, total } = consulta.data;

  return (
    <div aria-busy={consulta.isFetching} className="grid gap-3">
      <ApiErrorAlert error={consulta.error} title={erro} />
      {itens.length === 0 ? vazio : <ol className="grid gap-2">{itens.map(children)}</ol>}
      {total > TAMANHOS_DA_LISTA[0] && (
        <Paginacao
          {...pagina}
          onChange={(mudancas) => setPagina((atual) => ({ ...atual, ...mudancas }))}
          rotuloTamanho={porPagina}
          tamanhos={TAMANHOS_DA_LISTA}
          total={total}
        />
      )}
    </div>
  );
}

function Pagamento({ cobranca }) {
  const { pagamento, asaas, acrescimoCentavos, tarifaCentavos } = cobranca;

  return (
    <div className="mt-3 grid gap-0.5 border-t border-border pt-3 text-sm">
      <p>
        Pago em {formatarDia(pagamento.pagoEm)} · {rotuloDaForma(pagamento.forma)}
      </p>
      {acrescimoCentavos > 0 && (
        <p>
          Recebido: {textoDeCentavos(recebidoDe(cobranca))}, com{' '}
          {textoDeCentavos(acrescimoCentavos)} a mais (multa, juros ou o valor de antes de um
          desconto)
        </p>
      )}
      {tarifaCentavos > 0 && (
        <p className="text-muted-foreground">
          Tarifa do Asaas: {textoDeCentavos(tarifaCentavos)}. Vai para as despesas do financeiro.
        </p>
      )}
      {pagamento.observacao && (
        <p className="break-words whitespace-pre-line text-muted-foreground">
          {pagamento.observacao}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {asaas ? 'Confirmado pelo Asaas' : 'Registrado'} em{' '}
        {formatarMomento(pagamento.registradoEm)}
      </p>
    </div>
  );
}

function Reembolsos({ reembolsos }) {
  return (
    <div className="mt-3 grid gap-2 border-t border-border pt-3 text-sm">
      <p className="font-medium">Reembolsos</p>
      <ul className="grid gap-2">
        {reembolsos.map(({ id, numero, valorCentavos, devolvidoEm, forma, motivo }) => (
          <li className="grid gap-0.5" key={id}>
            <span>
              <span className="font-medium tabular-nums">{textoDeCentavos(valorCentavos)}</span> em{' '}
              {formatarDia(devolvidoEm)} · {rotuloDaForma(forma)}
            </span>
            {numero && (
              <span className="text-muted-foreground">Documento de crédito nº {numero}</span>
            )}
            <span className="break-words whitespace-pre-line text-muted-foreground">
              Motivo: {motivo}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const ROTULO_DA_OPERACAO = Object.freeze({
  reembolso: 'Reembolsar',
  desfazerPagamento: 'Desfazer pagamento',
  desconto: 'Dar desconto',
  desfazerDesconto: 'Desfazer desconto',
  adiamento: 'Adiar vencimento',
});

/** Diz qual é a cobrança, para o nome acessível dos botões. */
const qualCobranca = (cobranca) =>
  `${textoDeCentavos(aPagarDe(cobranca))}, vencimento ${formatarDia(cobranca.vencimento)}`;

/** O que dá para fazer com a cobrança agora. O nome acessível diz qual é ela. */
function AcoesDaCobranca({ cobranca, hoje, onOperar }) {
  const operacoes = operacoesDaCobranca(cobranca, hoje);
  const qual = qualCobranca(cobranca);

  if (operacoes.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap justify-end gap-2 border-t border-border px-4 py-2">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button size="sm" type="button" variant="ghost" />}>
          Mais ações
          <span className="sr-only"> da cobrança de {qual}</span>
          <ChevronDown aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52 ring-border">
          {operacoes.map((operacao) => (
            <DropdownMenuItem key={operacao} onClick={() => onOperar(operacao, cobranca)}>
              {operacao === 'desconto' && cobranca.descontoCentavos > 0
                ? 'Trocar desconto'
                : ROTULO_DA_OPERACAO[operacao]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {cobranca.estado === COBRANCA_ABERTA && (
        <Button
          onClick={() => onOperar('pagamento', cobranca)}
          size="sm"
          type="button"
          variant="outline"
        >
          Registrar pagamento
          <span className="sr-only"> de {qual}</span>
        </Button>
      )}
    </div>
  );
}

function Cobranca({ cobranca, assinaturaId, clienteId, hoje, noAsaas, onOperar }) {
  const { tipo, periodoInicio, periodoFim, vencimento, vencimentoOriginal, pagamento } = cobranca;
  const { valorCentavos, descontoCentavos, reembolsadoCentavos, reembolsos } = cobranca;
  const { rotulo, variante } = estadoDaCobranca(cobranca);

  return (
    <li className="rounded-xl border border-border">
      <details>
        <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl px-4 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
          <span className="min-w-0">
            <span className="font-medium">{tipoDaCobranca(tipo)}</span>
            {cobranca.numero && (
              <span className="text-muted-foreground"> · Fatura nº {cobranca.numero}</span>
            )}
            <span className="block text-muted-foreground">
              {textoDoPeriodo(periodoInicio, periodoFim)} · vence em {formatarDia(vencimento)}
            </span>
            {vencimentoOriginal && (
              <span className="block text-muted-foreground">
                Adiada de {formatarDia(vencimentoOriginal)}
              </span>
            )}
            {reembolsadoCentavos > 0 && (
              <span className="block text-muted-foreground">
                Reembolsado: {textoDeCentavos(reembolsadoCentavos)}
              </span>
            )}
          </span>
          <span className="flex items-center gap-3">
            <Badge variant={variante}>{rotulo}</Badge>
            {descontoCentavos > 0 && (
              <s className="text-muted-foreground tabular-nums">
                <span className="sr-only">Valor original: </span>
                {textoDeCentavos(valorCentavos)}
              </s>
            )}
            <span className="font-medium tabular-nums">{textoDeCentavos(aPagarDe(cobranca))}</span>
          </span>
        </summary>
        <div className="border-t border-border px-4 py-3">
          <ContaDaCobranca cobranca={cobranca} />
          {pagamento && <Pagamento cobranca={cobranca} />}
          {reembolsos?.length > 0 && <Reembolsos reembolsos={reembolsos} />}
        </div>
      </details>
      {cobranca.asaas && (
        <CobrancaNoAsaas acoes={noAsaas} asaas={cobranca.asaas} qual={qualCobranca(cobranca)} />
      )}
      <NotaDaCobranca assinaturaId={assinaturaId} clienteId={clienteId} cobranca={cobranca} />
      {onOperar && <AcoesDaCobranca cobranca={cobranca} hoje={hoje} onOperar={onOperar} />}
    </li>
  );
}

/**
 * @param {{ assinaturaId: string, clienteId: string, noAsaas: import('./cobranca-no-asaas').AcoesNoAsaas,
 *   onOperar: ((operacao: 'pagamento' | import('../lib/operacoes').Operacao, cobranca: any) => void) | null }} props
 *   `onOperar`: só para quem pode
 */
export function CobrancasDaAssinatura({ assinaturaId, clienteId, noAsaas, onOperar }) {
  const hoje = hojeEmSaoPaulo();

  return (
    <Lista
      assinaturaId={assinaturaId}
      carregando="Carregando cobranças…"
      erro="Não foi possível carregar as cobranças"
      lista="cobrancas"
      porPagina="Cobranças por página"
      vazio={<EmptyState icon={Receipt} title="Nenhuma cobrança ainda" />}
    >
      {(cobranca) => (
        <Cobranca
          assinaturaId={assinaturaId}
          clienteId={clienteId}
          cobranca={cobranca}
          hoje={hoje}
          key={cobranca.id}
          noAsaas={noAsaas}
          onOperar={onOperar}
        />
      )}
    </Lista>
  );
}

/** @param {{ assinaturaId: string }} props */
export function HistoricoDaAssinatura({ assinaturaId }) {
  return (
    <Lista
      assinaturaId={assinaturaId}
      carregando="Carregando o histórico…"
      erro="Não foi possível carregar o histórico"
      lista="eventos"
      porPagina="Eventos por página"
      vazio={<EmptyState icon={History} title="Nada no histórico" />}
    >
      {(evento) => {
        const { titulo, detalhe } = descreverEvento(evento);

        return (
          <li
            className="grid gap-0.5 rounded-xl border border-border px-4 py-3 text-sm"
            key={evento.id}
          >
            <p className="font-medium">{titulo}</p>
            {detalhe && <p className="break-words text-muted-foreground">{detalhe}</p>}
            <p className="text-xs text-muted-foreground">
              {formatarMomento(evento.criadoEm)} por {evento.autor?.nome ?? 'sistema'}
            </p>
          </li>
        );
      }}
    </Lista>
  );
}
