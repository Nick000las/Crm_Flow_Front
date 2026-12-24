/**
 * @file Um orçamento na lista do painel do negócio (S2-D02): número, situação, total, validade
 * ("vence hoje"/"expirado"), itens, exceção de teto, histórico e as ações que a situação permite.
 */
import { useState } from 'react';
import { Check, Copy, FileDown, History, LoaderCircle, Pencil, Send, X } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { ItemRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';

import { useHistoricoDoOrcamento } from '../../hooks/use-orcamentos';
import { useBaixarPdfDoOrcamento } from '../../hooks/use-pdf-do-orcamento';
import { formatarData } from '../../lib/formatadores';
import {
  acoesDoOrcamento,
  avisoDeValidade,
  formatarCentavos,
  resumoDoItem,
  rotuloDoHistorico,
  situacaoDoOrcamento,
  tituloDoOrcamento,
} from '../../lib/orcamento';
import { mensagemDoErroDoPdf, TEXTOS_DO_PDF } from '../../lib/orcamento-pdf';
import { MenuExcluir } from '../menu-excluir';

function dataEHora(iso) {
  const data = new Date(iso);

  return Number.isNaN(data.getTime())
    ? ''
    : data.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

/** Histórico simples do orçamento, carregado só ao abrir. */
function HistoricoDoOrcamento({ oportunidadeId, orcamentoId }) {
  const query = useHistoricoDoOrcamento(oportunidadeId, orcamentoId);
  const esperou = useEsperou(!query.data);

  let conteudo;

  if (query.error) {
    conteudo = <ApiErrorAlert error={query.error} title="Não foi possível carregar o histórico" />;
  } else if (!query.data) {
    conteudo = <p className="text-xs text-muted-foreground">Carregando histórico…</p>;
  } else if (query.data.itens.length === 0) {
    conteudo = (
      <p className={cn('text-xs text-muted-foreground', esperou && 'flow-aparece')}>
        Sem registros ainda.
      </p>
    );
  } else {
    conteudo = (
      <ul
        aria-label="Histórico do orçamento"
        className={cn('grid gap-1 text-xs', esperou && 'flow-aparece')}
      >
        {query.data.itens.map((registro) => (
          <li className="flex flex-wrap gap-x-2 text-muted-foreground" key={registro.id}>
            <span className="font-medium text-foreground">{rotuloDoHistorico(registro.acao)}</span>
            <span>{registro.por?.nome ?? 'Sistema'}</span>
            <span>{dataEHora(registro.em)}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <AlturaNaTroca chave={query.error ? 'erro' : (query.data?.itens.length ?? 'carregando')}>
      {conteudo}
    </AlturaNaTroca>
  );
}

/**
 * @param {{
 *   orcamento: import('../../lib/orcamento.js').Orcamento,
 *   oportunidadeId: string,
 *   hoje: string,
 *   podeExcederTeto: boolean,
 *   somenteLeitura: boolean,
 *   ocupado: boolean,
 *   erro: ReturnType<typeof import('../../lib/orcamento.js').interpretarErro> | null,
 *   acao: { situacao: string } | null,
 *   onEditar: () => void,
 *   onSituacao: (situacao: 'enviado' | 'aceito' | 'recusado', excederTeto?: boolean) => void,
 *   onNovaVersao: () => void,
 *   onExcluir: () => void,
 * }} props
 */
export function CartaoDoOrcamento({
  orcamento,
  oportunidadeId,
  hoje,
  podeExcederTeto,
  somenteLeitura,
  ocupado,
  erro,
  acao,
  onEditar,
  onSituacao,
  onNovaVersao,
  onExcluir,
}) {
  const [historico, setHistorico] = useState(false);
  const pdf = useBaixarPdfDoOrcamento(oportunidadeId, orcamento);
  const situacao = situacaoDoOrcamento(orcamento.situacao);
  const aviso = avisoDeValidade(orcamento, hoje);
  const acoes = acoesDoOrcamento(orcamento);
  const titulo = tituloDoOrcamento(orcamento.numero);
  const podeAgir = !somenteLeitura;
  const erroDoPdf = pdf.isError ? mensagemDoErroDoPdf(pdf.error) : null;

  return (
    <ItemRecolhivel
      aria-label={titulo}
      as="li"
      className="pb-3"
      data-item-animado={orcamento.id}
      data-testid={`orcamento-${orcamento.numero}`}
      role="group"
    >
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <TrocaDeConteudo
            chave={orcamento.situacao}
            className="flex flex-wrap items-center gap-2"
            deslocar={false}
          >
            <h4 className="text-sm font-semibold">{titulo}</h4>
            <Badge variant={situacao.variante}>{situacao.rotulo}</Badge>
            {aviso === 'vence hoje' && <Badge variant="warning">Vence hoje</Badge>}
            {aviso === 'expirado' && orcamento.situacao !== 'expirado' && (
              <Badge variant="warning">Expirado</Badge>
            )}
          </TrocaDeConteudo>
          <p className="text-base font-semibold tabular-nums">
            {formatarCentavos(orcamento.totalCentavos)}
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          Válido até {formatarData(orcamento.validade) ?? orcamento.validade}
          {orcamento.criadoPor ? ` · criado por ${orcamento.criadoPor.nome}` : ''}
          {orcamento.descontoCentavos > 0
            ? ` · desconto total ${formatarCentavos(orcamento.descontoCentavos)}`
            : ''}
        </p>

        <ul aria-label={`Itens do ${titulo}`} className="grid gap-1 text-sm">
          {orcamento.itens.map((item) => (
            <li className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3" key={item.id}>
              <span className="min-w-0 wrap-anywhere">
                {item.nome}
                <span className="text-xs text-muted-foreground"> · {resumoDoItem(item)}</span>
              </span>
              <span className="tabular-nums">{formatarCentavos(item.totalCentavos)}</span>
            </li>
          ))}
        </ul>

        <Surge gap={3} visivel={Boolean(orcamento.observacoes)}>
          <p className="text-xs break-words text-muted-foreground">{orcamento.observacoes}</p>
        </Surge>
        <Surge gap={3} visivel={Boolean(orcamento.excecaoDeTeto)}>
          <p className="text-xs text-muted-foreground">
            Exceção do teto de desconto autorizada
            {orcamento.excecaoDeTeto?.por ? ` por ${orcamento.excecaoDeTeto.por.nome}` : ''}.
          </p>
        </Surge>

        <Surge gap={3} visivel={Boolean(erro)}>
          <Alert role="alert" variant="destructive">
            <p className="font-medium">{erro?.mensagem}</p>
            {erro?.acimaDoTeto && erro.podeExceder && podeExcederTeto && acao && (
              <Button
                className="mt-2"
                disabled={ocupado}
                onClick={() => onSituacao(acao.situacao, true)}
                type="button"
                variant="outline"
              >
                Marcar como enviado mesmo assim (exceção do dono)
              </Button>
            )}
          </Alert>
        </Surge>

        {/* Sem `gap`: o espaço do histórico vai dentro do painel, para abrir junto. */}
        <div>
          {/* A situação troca os botões, e a fileira pode ganhar ou perder uma linha. */}
          <AlturaNaTroca chave={orcamento.situacao}>
            <TrocaDeConteudo
              chave={orcamento.situacao}
              className="flex flex-wrap gap-2"
              deslocar={false}
            >
              {podeAgir && acoes.editar && (
                <Button
                  aria-label={`Editar ${titulo}`}
                  disabled={ocupado}
                  onClick={onEditar}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  <Pencil aria-hidden="true" />
                  Editar
                </Button>
              )}
              {podeAgir && acoes.enviar && (
                <Button
                  aria-label={`Marcar ${titulo} como enviado`}
                  disabled={ocupado}
                  onClick={() => onSituacao('enviado')}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  <Send aria-hidden="true" />
                  Marcar como enviado
                </Button>
              )}
              {podeAgir && acoes.aceitar && (
                <Button
                  aria-label={`Marcar ${titulo} como aceito`}
                  disabled={ocupado}
                  onClick={() => onSituacao('aceito')}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  <Check aria-hidden="true" />
                  Marcar aceito
                </Button>
              )}
              {podeAgir && acoes.recusar && (
                <Button
                  aria-label={`Marcar ${titulo} como recusado`}
                  disabled={ocupado}
                  onClick={() => onSituacao('recusado')}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  <X aria-hidden="true" />
                  Marcar recusado
                </Button>
              )}
              {podeAgir && acoes.novaVersao && (
                <Button
                  aria-label={`Criar nova versão do ${titulo}`}
                  disabled={ocupado}
                  onClick={onNovaVersao}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  <Copy aria-hidden="true" />
                  Nova versão
                </Button>
              )}
              <Button
                aria-busy={pdf.isPending}
                aria-label={`${pdf.isPending ? 'Gerando' : 'Baixar'} PDF do ${titulo}`}
                disabled={pdf.isPending}
                onClick={() => pdf.mutate()}
                size="sm"
                title={TEXTOS_DO_PDF.DICA}
                type="button"
                variant="outline"
              >
                {pdf.isPending ? (
                  <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />
                ) : (
                  <FileDown aria-hidden="true" />
                )}
                {pdf.isPending ? TEXTOS_DO_PDF.GERANDO : TEXTOS_DO_PDF.BOTAO}
              </Button>
              <Button
                aria-expanded={historico}
                aria-label={`${historico ? 'Ocultar' : 'Ver'} histórico do ${titulo}`}
                onClick={() => setHistorico((atual) => !atual)}
                size="sm"
                type="button"
                variant="ghost"
              >
                <History aria-hidden="true" />
                Histórico
              </Button>
              {podeAgir && acoes.excluir && (
                <MenuExcluir disabled={ocupado} nome={titulo} onExcluir={onExcluir} />
              )}
            </TrocaDeConteudo>
          </AlturaNaTroca>

          <Recolhivel aberto={Boolean(erroDoPdf)}>
            <Alert className="mt-3" role="alert" variant="destructive">
              <p className="font-medium">{erroDoPdf?.mensagem}</p>
              {erroDoPdf?.tentarDeNovo && (
                <Button
                  className="mt-2"
                  disabled={pdf.isPending}
                  onClick={() => pdf.mutate()}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Tentar de novo
                </Button>
              )}
            </Alert>
          </Recolhivel>
          <p aria-live="polite" className="sr-only">
            {pdf.isSuccess ? TEXTOS_DO_PDF.PRONTO : ''}
          </p>

          <Recolhivel aberto={historico}>
            <div className="pt-3">
              <HistoricoDoOrcamento oportunidadeId={oportunidadeId} orcamentoId={orcamento.id} />
            </div>
          </Recolhivel>
        </div>
      </div>
    </ItemRecolhivel>
  );
}
