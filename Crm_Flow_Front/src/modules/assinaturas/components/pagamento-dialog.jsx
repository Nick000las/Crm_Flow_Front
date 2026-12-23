/**
 * @file Registra o pagamento de uma cobrança em aberto (M9.4). O valor é sempre o total, à vista e sem
 * campo.
 */
import { useState } from 'react';

import { textoDeCentavos } from '@/lib/dinheiro';
import { hojeEmSaoPaulo } from '@/modules/admin/lib/pagamentos';
import {
  CampoDeData,
  CampoDeSelect,
  CampoDeTextoLongo,
} from '@/modules/financeiro/components/campos';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

import { registrarPagamento } from '../api/assinaturas.api';
import { useAcaoDaAssinatura } from '../hooks/use-assinaturas';
import { erroPorCampo } from '../lib/assinaturas';
import { tipoDaCobranca } from '../lib/ciclo';
import { lerPagamento, OBSERVACAO_MAX, opcoesDeForma, valoresDoPagamento } from '../lib/pagamento';
import { FormularioEmDialogo } from './formulario-em-dialogo';

/**
 * @param {{ assinaturaId: string, cobranca: any, formas: string[], onClose: () => void,
 *   onFeito: (assinatura: any) => void }} props
 */
export function PagamentoDialog({ assinaturaId, cobranca, formas, onClose, onFeito }) {
  const [hoje] = useState(() => hojeEmSaoPaulo());
  const [valores, setValores] = useState(() => valoresDoPagamento(hoje));
  const [erros, setErros] = useState({});
  const gravacao = useAcaoDaAssinatura(assinaturaId, registrarPagamento);
  const erro = erroPorCampo(erros, gravacao.error);

  function mudar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setErros({});
    gravacao.reset();
  }

  return (
    <FormularioEmDialogo
      campos={['pagoEm', 'forma', 'observacao']}
      confirmando="Registrando…"
      confirmar="Confirmar pagamento"
      descricao="Confira o valor antes de confirmar: não dá para desfazer."
      gravacao={gravacao}
      ler={() => {
        const { corpo, erros: daTela } = lerPagamento(valores, hoje);

        return daTela ? { erros: daTela } : { corpo: { cobrancaId: cobranca.id, corpo } };
      }}
      onClose={onClose}
      onErros={setErros}
      onFeito={onFeito}
      titulo="Registrar pagamento"
    >
      <div className="rounded-xl border border-border bg-surface/60 px-4 py-3">
        <p className="text-xs text-muted-foreground">Valor pago, sempre o total</p>
        <p className="text-2xl font-semibold tabular-nums">
          {textoDeCentavos(cobranca.valorCentavos)}
        </p>
        <p className="text-sm text-muted-foreground">
          {tipoDaCobranca(cobranca.tipo)} · vence em {formatarDia(cobranca.vencimento)}
        </p>
      </div>
      <CampoDeData
        erro={erro('pagoEm')}
        id="pagamento-dia"
        max={hoje}
        onChange={(pagoEm) => mudar({ pagoEm })}
        rotulo="Pago em"
        value={valores.pagoEm}
      />
      <CampoDeSelect
        erro={erro('forma')}
        id="pagamento-forma"
        onChange={(forma) => mudar({ forma })}
        opcoes={opcoesDeForma(formas)}
        placeholder="Escolha a forma"
        rotulo="Forma"
        value={valores.forma}
      />
      <CampoDeTextoLongo
        ajuda="A empresa não vê."
        erro={erro('observacao')}
        id="pagamento-observacao"
        maxLength={OBSERVACAO_MAX}
        onChange={(observacao) => mudar({ observacao })}
        rotulo="Observação (opcional)"
        value={valores.observacao}
      />
    </FormularioEmDialogo>
  );
}
