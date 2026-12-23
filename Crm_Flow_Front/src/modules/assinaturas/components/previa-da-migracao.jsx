/**
 * @file Prévia da migração (M9.8): como a assinatura vai ficar, o último valor pago por fora ao lado da
 * primeira cobrança e os avisos do que o sistema não faz.
 */
import { TriangleAlert } from 'lucide-react';

import { Alert } from '@/components/ui/alert';
import { textoDeCentavos } from '@/lib/dinheiro';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

import { rotuloDoCiclo, textoDosAddons, textoDoValor } from '../lib/ciclo';
import { detalheDoPagamento, SEM_AVISO_AO_CLIENTE, valorDoPagamento } from '../lib/migracao';
import { ContaDaCobranca } from './conta-da-cobranca';
import { Dados } from './dados';
import { Secao } from './previa-da-assinatura';

function Valor({ rotulo, valor, detalhe }) {
  return (
    <div className="min-w-0 rounded-xl border border-border p-4">
      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
      <dd>
        <span className="block text-lg font-semibold">{valor}</span>
        {detalhe && <span className="text-xs text-muted-foreground">{detalhe}</span>}
      </dd>
    </div>
  );
}

/** @param {{ previa: any }} props */
export function PreviaDaMigracao({ previa }) {
  const { plano, ciclo, addons, diaVencimento, primeiraCobranca, ultimoPagamento } = previa;

  return (
    <div className="grid gap-3">
      {previa.vencimentoJaPago && (
        <Alert icon={TriangleAlert} role="alert" variant="destructive">
          <p className="font-medium">
            Este vencimento já foi pago por fora: o cliente seria cobrado de novo.
          </p>
          <p>
            Volte e escolha o próximo. Se confirmar assim, a cobrança vai nascer, e para resolver
            será preciso dar 100% de desconto nela.
          </p>
        </Alert>
      )}
      <dl className="grid gap-3 sm:grid-cols-2">
        <Valor
          detalhe={ultimoPagamento && detalheDoPagamento(ultimoPagamento)}
          rotulo="Último pagamento por fora"
          valor={valorDoPagamento(ultimoPagamento)}
        />
        <Valor
          detalhe={primeiraCobranca && `Vencimento ${formatarDia(primeiraCobranca.vencimento)}`}
          rotulo="Primeira cobrança"
          valor={textoDeCentavos(primeiraCobranca?.valorCentavos)}
        />
      </dl>
      <Secao titulo="Como vai ficar">
        <Dados
          itens={[
            ['Plano', plano.nome],
            ['Ciclo', rotuloDoCiclo(ciclo)],
            ['Add-ons', textoDosAddons(addons)],
            ['Valor, sem cupom', textoDoValor(previa)],
            ['Vencimento', `Todo dia ${diaVencimento}`],
          ]}
        />
      </Secao>
      {primeiraCobranca && (
        <Secao titulo="Primeira cobrança, em detalhe">
          <ContaDaCobranca cobranca={primeiraCobranca} />
        </Secao>
      )}
      <Alert icon={TriangleAlert} variant="warning">
        {SEM_AVISO_AO_CLIENTE} Nada é cobrado hoje.
      </Alert>
    </div>
  );
}
