/**
 * @file Abre o formulário da ação pedida numa cobrança (M9.4 e M9.6) e guarda a chave de cada reembolso.
 */
import { useState } from 'react';

import { novaChave } from '@/modules/financeiro/lib/financeiro';

import { avisoDaOperacao } from '../lib/operacoes';
import { avisoComReativacao } from '../lib/pagamento';
import { AdiamentoDialog } from './adiamento-dialog';
import { DescontoDialog } from './desconto-dialog';
import { DesfazerNaCobrancaDialog } from './desfazer-na-cobranca-dialog';
import { PagamentoDialog } from './pagamento-dialog';
import { ReembolsoDialog } from './reembolso-dialog';

/**
 * A chave sobrevive ao fechar: se o envio caiu sem resposta, reabrir e mandar de novo não devolve duas
 * vezes. Sai quando o reembolso é gravado ou quando a API diz que ela já é de outro pedido.
 *
 * @param {string | undefined} cobrancaId a do reembolso aberto
 */
function useChaveDoReembolso(cobrancaId) {
  const [chaves, setChaves] = useState({});

  if (cobrancaId && !chaves[cobrancaId]) {
    setChaves({ ...chaves, [cobrancaId]: novaChave() });
  }

  return {
    chave: chaves[cobrancaId],
    descartar: () => setChaves((atuais) => ({ ...atuais, [cobrancaId]: undefined })),
  };
}

/**
 * Deixe montado mesmo sem pedido, para a chave não se perder.
 *
 * @param {{ assinatura: any, formas: string[],
 *   pedido: { operacao: 'pagamento' | import('../lib/operacoes').Operacao, cobranca: any } | null,
 *   onCancelarAssinatura: (() => void) | null, onClose: () => void, onAviso: (aviso: string) => void }} props
 */
export function OperacaoNaCobranca({
  assinatura,
  formas,
  pedido,
  onCancelarAssinatura,
  onClose,
  onAviso,
}) {
  const { operacao, cobranca } = pedido ?? {};
  const { chave, descartar } = useChaveDoReembolso(
    operacao === 'reembolso' ? cobranca.id : undefined,
  );

  function concluir(aviso) {
    onClose();
    onAviso(aviso);
  }

  const comum = {
    assinatura,
    cobranca,
    onClose,
    onFeito: (atualizada, enviado) => concluir(avisoDaOperacao(enviado, cobranca, atualizada)),
  };

  switch (operacao) {
    case 'pagamento':
      return (
        <PagamentoDialog
          assinaturaId={assinatura.id}
          cobranca={cobranca}
          formas={formas}
          onClose={onClose}
          onFeito={(atualizada) =>
            concluir(avisoComReativacao('Pagamento registrado.', atualizada))
          }
        />
      );
    case 'reembolso':
      return (
        chave && (
          <ReembolsoDialog
            {...comum}
            chave={chave}
            formas={formas}
            onCancelarAssinatura={onCancelarAssinatura}
            onClose={(chaveUsada) => {
              onClose();

              if (chaveUsada) {
                descartar();
              }
            }}
            onFeito={(atualizada, enviado) => {
              comum.onFeito(atualizada, enviado);
              descartar();
            }}
          />
        )
      );
    case 'desconto':
      return <DescontoDialog {...comum} />;
    case 'adiamento':
      return <AdiamentoDialog {...comum} />;
    case 'desfazerPagamento':
    case 'desfazerDesconto':
      return <DesfazerNaCobrancaDialog {...comum} operacao={operacao} />;
    default:
      return null;
  }
}
