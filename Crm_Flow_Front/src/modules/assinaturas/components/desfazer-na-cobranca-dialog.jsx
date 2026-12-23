/**
 * @file Desfaz o pagamento ou o desconto de uma cobrança (M9.6): só o motivo.
 */
import { useOperacaoDaCobranca } from '../hooks/use-operacao-da-cobranca';
import { CANCELADA } from '../lib/ciclo';
import { aPagarDe, lerMotivo } from '../lib/operacoes';
import { FormularioEmDialogo } from './formulario-em-dialogo';
import { Aviso, CampoDoMotivo, ValorDaCobranca } from './partes-da-operacao';

const TEXTOS = Object.freeze({
  desfazerPagamento: {
    titulo: 'Desfazer pagamento',
    descricao:
      'Use só se o pagamento foi registrado por engano. A cobrança volta a ficar em aberto. Para devolver dinheiro, use Reembolsar.',
    rotulo: 'Volta a ficar em aberto',
    valor: aPagarDe,
  },
  desfazerDesconto: {
    titulo: 'Desfazer desconto',
    descricao: 'A cobrança volta ao valor original.',
    rotulo: 'A pagar sem o desconto',
    valor: ({ valorCentavos }) => valorCentavos,
  },
});

/** @param {{ assinatura: any, cobranca: any, operacao: 'desfazerPagamento' | 'desfazerDesconto', onClose: () => void, onFeito: (assinatura: any, pedido: any) => void }} props */
export function DesfazerNaCobrancaDialog({ assinatura, cobranca, operacao, onClose, onFeito }) {
  const { titulo, descricao, rotulo, valor } = TEXTOS[operacao];
  const { valores, mudar, erro, formulario } = useOperacaoDaCobranca({
    assinaturaId: assinatura.id,
    cobrancaId: cobranca.id,
    operacao,
    iniciais: { motivo: '' },
    ler: lerMotivo,
  });

  return (
    <FormularioEmDialogo
      {...formulario}
      campos={['motivo']}
      confirmando="Desfazendo…"
      confirmar={titulo}
      descricao={descricao}
      onClose={onClose}
      onFeito={onFeito}
      perigo={operacao === 'desfazerPagamento'}
      titulo={titulo}
    >
      <ValorDaCobranca centavos={valor(cobranca)} cobranca={cobranca} rotulo={rotulo} />
      {operacao === 'desfazerPagamento' && assinatura.situacao !== CANCELADA && (
        <Aviso>
          Se a cobrança já venceu, a régua de atraso volta a valer: a empresa pode ser avisada,
          ficar inadimplente e ser suspensa.
        </Aviso>
      )}
      <CampoDoMotivo
        erro={erro('motivo')}
        onChange={(motivo) => mudar({ motivo })}
        value={valores.motivo}
      />
    </FormularioEmDialogo>
  );
}
