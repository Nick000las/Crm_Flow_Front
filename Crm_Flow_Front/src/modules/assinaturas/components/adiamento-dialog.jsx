/**
 * @file Adia o vencimento de uma cobrança em aberto (M9.6). O valor não muda.
 */
import { useState } from 'react';

import { hojeEmSaoPaulo } from '@/modules/admin/lib/pagamentos';
import { CampoDeData } from '@/modules/financeiro/components/campos';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

import { useOperacaoDaCobranca } from '../hooks/use-operacao-da-cobranca';
import { adiavelDesde, aPagarDe, lerAdiamento } from '../lib/operacoes';
import { FormularioEmDialogo } from './formulario-em-dialogo';
import { AvisoDeReativacao, CampoDoMotivo, ValorDaCobranca } from './partes-da-operacao';

/** @param {{ assinatura: any, cobranca: any, onClose: () => void, onFeito: (assinatura: any, pedido: any) => void }} props */
export function AdiamentoDialog({ assinatura, cobranca, onClose, onFeito }) {
  const [hoje] = useState(() => hojeEmSaoPaulo());
  const { valores, mudar, erro, formulario } = useOperacaoDaCobranca({
    assinaturaId: assinatura.id,
    cobrancaId: cobranca.id,
    operacao: 'adiamento',
    iniciais: { vencimento: '', motivo: '' },
    ler: (digitado) => lerAdiamento(digitado, { cobranca, hoje }),
  });
  const { vencimentoOriginal, adiavelAte } = cobranca;
  const desde = adiavelDesde(cobranca, hoje);

  return (
    <FormularioEmDialogo
      {...formulario}
      campos={['vencimento', 'motivo']}
      confirmando="Adiando…"
      confirmar={
        valores.vencimento ? `Adiar para ${formatarDia(valores.vencimento)}` : 'Adiar vencimento'
      }
      descricao="O valor não muda. Dá para adiar de novo, para corrigir a data."
      onClose={onClose}
      onFeito={onFeito}
      titulo="Adiar vencimento"
    >
      <ValorDaCobranca centavos={aPagarDe(cobranca)} cobranca={cobranca} rotulo="A pagar">
        {vencimentoOriginal && (
          <p className="text-sm text-muted-foreground">
            O vencimento original era {formatarDia(vencimentoOriginal)}.
          </p>
        )}
      </ValorDaCobranca>
      <AvisoDeReativacao assinatura={assinatura} />
      <CampoDeData
        ajuda={`De ${formatarDia(desde)} a ${formatarDia(adiavelAte)}.`}
        erro={erro('vencimento')}
        id="adiamento-vencimento"
        max={adiavelAte}
        min={desde}
        onChange={(vencimento) => mudar({ vencimento })}
        rotulo="Novo vencimento"
        value={valores.vencimento}
      />
      <CampoDoMotivo
        erro={erro('motivo')}
        onChange={(motivo) => mudar({ motivo })}
        value={valores.motivo}
      />
    </FormularioEmDialogo>
  );
}
