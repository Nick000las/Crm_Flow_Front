/**
 * @file Registra a devolução de parte ou de tudo o que foi pago numa cobrança (M9.6). Não tem volta:
 * pede confirmação com o valor.
 */
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { reaisDeCentavos, textoDeCentavos } from '@/lib/dinheiro';
import { hojeEmSaoPaulo } from '@/modules/admin/lib/pagamentos';
import {
  CampoDeData,
  CampoDeDinheiro,
  CampoDeSelect,
} from '@/modules/financeiro/components/campos';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';
import { toApiError } from '@/services/api-error';

import { useOperacaoDaCobranca } from '../hooks/use-operacao-da-cobranca';
import { rotuloDaForma } from '../lib/catalogo';
import { lerReembolso, saldoAReembolsar } from '../lib/operacoes';
import { opcoesDeForma } from '../lib/pagamento';
import { FormularioEmDialogo } from './formulario-em-dialogo';
import { Aviso, CampoDoMotivo, ValorDaCobranca } from './partes-da-operacao';

const CAMPOS = ['valorCentavos', 'devolvidoEm', 'forma', 'motivo'];

/**
 * @param {{ assinatura: any, cobranca: any, chave: string, formas: string[],
 *   onCancelarAssinatura: (() => void) | null, onClose: (chaveUsada?: boolean) => void,
 *   onFeito: (assinatura: any, pedido: any) => void }} props
 *   `chave`: a mesma em todo reenvio deste reembolso; `onClose(true)`: ela já é de outro pedido
 */
export function ReembolsoDialog({
  assinatura,
  cobranca,
  chave,
  formas,
  onCancelarAssinatura,
  onClose,
  onFeito,
}) {
  const [hoje] = useState(() => hojeEmSaoPaulo());
  const saldo = saldoAReembolsar(cobranca);
  const { valores, mudar, erro, formulario } = useOperacaoDaCobranca({
    assinaturaId: assinatura.id,
    cobrancaId: cobranca.id,
    operacao: 'reembolso',
    iniciais: { valorCentavos: reaisDeCentavos(saldo), devolvidoEm: hoje, forma: '', motivo: '' },
    ler: (digitado) => lerReembolso(digitado, { cobranca, chave, hoje }),
  });
  const { error, isPending } = formulario.gravacao;
  const chaveUsada = Boolean(error && toApiError(error).fields?.chave);

  return (
    <FormularioEmDialogo
      {...formulario}
      bloqueado={chaveUsada}
      campos={CAMPOS}
      confirmando="Registrando…"
      confirmar="Reembolsar"
      conferir={({ corpo }) => ({
        titulo: `Reembolsar ${textoDeCentavos(corpo.valorCentavos)}?`,
        texto: `${rotuloDaForma(corpo.forma)}, em ${formatarDia(corpo.devolvidoEm)}. O reembolso não pode ser desfeito, e a assinatura continua.`,
        confirmar: `Reembolsar ${textoDeCentavos(corpo.valorCentavos)}`,
      })}
      descricao="Registra o dinheiro devolvido ao cliente. Não pode ser desfeito e não cancela a assinatura."
      onClose={() => onClose(chaveUsada)}
      onFeito={onFeito}
      perigo
      titulo="Reembolsar"
    >
      {chaveUsada && (
        <Aviso>
          Um envio anterior deste reembolso já foi gravado, com outros dados. Volte, confira os
          reembolsos na cobrança e só então, se faltar algo, abra um novo.
        </Aviso>
      )}
      <fieldset className="contents" disabled={chaveUsada}>
        <ValorDaCobranca centavos={saldo} cobranca={cobranca} rotulo="Dá para devolver até">
          {cobranca.reembolsadoCentavos > 0 && (
            <p className="text-sm text-muted-foreground">
              Já devolvido: {textoDeCentavos(cobranca.reembolsadoCentavos)}
            </p>
          )}
        </ValorDaCobranca>
        <CampoDeDinheiro
          erro={erro('valorCentavos')}
          id="reembolso-valor"
          onChange={(valorCentavos) => mudar({ valorCentavos })}
          rotulo="Valor devolvido (R$)"
          value={valores.valorCentavos}
        />
        <CampoDeData
          erro={erro('devolvidoEm')}
          id="reembolso-dia"
          max={hoje}
          min={cobranca.pagamento?.pagoEm}
          onChange={(devolvidoEm) => mudar({ devolvidoEm })}
          rotulo="Devolvido em"
          value={valores.devolvidoEm}
        />
        <CampoDeSelect
          erro={erro('forma')}
          id="reembolso-forma"
          onChange={(forma) => mudar({ forma })}
          opcoes={opcoesDeForma(formas)}
          placeholder="Escolha a forma"
          rotulo="Forma"
          value={valores.forma}
        />
        <CampoDoMotivo
          erro={erro('motivo')}
          onChange={(motivo) => mudar({ motivo })}
          value={valores.motivo}
        />
      </fieldset>
      {onCancelarAssinatura && !chaveUsada && (
        <p className="text-sm text-muted-foreground">
          O cliente vai sair?{' '}
          <Button
            className="h-auto p-0"
            disabled={isPending}
            onClick={onCancelarAssinatura}
            type="button"
            variant="link"
          >
            Cancelar a assinatura
          </Button>
        </p>
      )}
    </FormularioEmDialogo>
  );
}
