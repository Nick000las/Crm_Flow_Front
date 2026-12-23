/**
 * @file Dá um desconto numa cobrança em aberto (M9.6), em % ou em reais, sempre sobre o valor original.
 * O de 100% quita e não tem volta: pede confirmação.
 */
import { textoDeCentavos } from '@/lib/dinheiro';
import {
  CampoDeDinheiro,
  CampoDeSelect,
  CampoDeTexto,
} from '@/modules/financeiro/components/campos';

import { useOperacaoDaCobranca } from '../hooks/use-operacao-da-cobranca';
import { opcoesDeTipo } from '../lib/cupons';
import {
  aPagarDe,
  lerDesconto,
  previaDoDesconto,
  quitaACobranca,
  TIPOS_DE_DESCONTO,
} from '../lib/operacoes';
import { FormularioEmDialogo } from './formulario-em-dialogo';
import { Aviso, AvisoDeReativacao, CampoDoMotivo, ValorDaCobranca } from './partes-da-operacao';

const CAMPOS = ['tipo', 'percentual', 'valorCentavos', 'motivo'];

/** @param {{ assinatura: any, cobranca: any, onClose: () => void, onFeito: (assinatura: any, pedido: any) => void }} props */
export function DescontoDialog({ assinatura, cobranca, onClose, onFeito }) {
  const { valores, mudar, erro, formulario } = useOperacaoDaCobranca({
    assinaturaId: assinatura.id,
    cobrancaId: cobranca.id,
    operacao: 'desconto',
    iniciais: { tipo: 'percentual', percentual: '', valorCentavos: '', motivo: '' },
    ler: (digitado) => lerDesconto(digitado, cobranca),
  });
  const previa = previaDoDesconto(valores, cobranca);
  const { valorCentavos, descontoCentavos } = cobranca;

  return (
    <FormularioEmDialogo
      {...formulario}
      campos={CAMPOS}
      confirmando="Gravando…"
      confirmar="Dar desconto"
      conferir={({ corpo }) =>
        quitaACobranca(corpo, cobranca) && {
          titulo: `Quitar ${textoDeCentavos(valorCentavos)} com desconto de 100%?`,
          texto:
            'A cobrança fica quitada, sem nada a pagar, e isso não pode ser desfeito. Se a empresa está suspensa pela régua, ela pode voltar a ter acesso.',
          confirmar: 'Quitar a cobrança',
        }
      }
      descricao={
        descontoCentavos > 0
          ? `Entra no lugar do desconto atual, de ${textoDeCentavos(descontoCentavos)}, e é sobre o valor original.`
          : 'É sobre o valor original da cobrança.'
      }
      onClose={onClose}
      onFeito={onFeito}
      titulo={descontoCentavos > 0 ? 'Trocar desconto' : 'Dar desconto'}
    >
      <ValorDaCobranca
        centavos={previa?.aPagarCentavos ?? aPagarDe(cobranca)}
        cobranca={cobranca}
        rotulo={previa ? 'A pagar com este desconto' : 'A pagar hoje'}
      >
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {textoDeCentavos(valorCentavos)} de valor original
          {previa && `, menos ${textoDeCentavos(previa.descontoCentavos)}`}
        </p>
      </ValorDaCobranca>
      {previa?.aPagarCentavos === 0 && (
        <>
          <Aviso>O desconto de 100% quita a cobrança e não pode ser desfeito.</Aviso>
          <AvisoDeReativacao assinatura={assinatura} />
        </>
      )}
      <CampoDeSelect
        erro={erro('tipo')}
        id="desconto-tipo"
        onChange={(tipo) => mudar({ tipo })}
        opcoes={opcoesDeTipo(TIPOS_DE_DESCONTO)}
        rotulo="Tipo do desconto"
        value={valores.tipo}
      />
      {valores.tipo === 'percentual' ? (
        <CampoDeTexto
          autoComplete="off"
          erro={erro('percentual')}
          id="desconto-percentual"
          inputMode="decimal"
          onChange={(percentual) => mudar({ percentual })}
          placeholder="10"
          rotulo="Desconto (%)"
          value={valores.percentual}
        />
      ) : (
        <CampoDeDinheiro
          erro={erro('valorCentavos')}
          id="desconto-valor"
          onChange={(valor) => mudar({ valorCentavos: valor })}
          rotulo="Desconto (R$)"
          value={valores.valorCentavos}
        />
      )}
      <CampoDoMotivo
        erro={erro('motivo')}
        onChange={(motivo) => mudar({ motivo })}
        value={valores.motivo}
      />
    </FormularioEmDialogo>
  );
}
