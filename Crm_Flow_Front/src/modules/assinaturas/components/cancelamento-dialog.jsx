/**
 * @file Cancela a assinatura (M9.2), com motivo. Se ninguém escolhe quando, vale a regra "Troca de
 * plano e cancelamento".
 */
import { useState } from 'react';

import { CampoDeSelect, CampoDeTextoLongo } from '@/modules/financeiro/components/campos';

import { cancelar } from '../api/assinaturas.api';
import { useAcaoDaAssinatura } from '../hooks/use-assinaturas';
import { erroPorCampo } from '../lib/assinaturas';
import { CANCELAMENTO_AGENDADO, PAUSADA } from '../lib/ciclo';
import { IMEDIATO, lerCancelamento, MOTIVO_MAX, opcoesDeCancelamento } from '../lib/contratacao';
import { FormularioEmDialogo } from './formulario-em-dialogo';

const AGORA =
  'Vale agora, sem reembolso e sem volta. Uma diferença de troca ainda não cobrada sai numa última cobrança.';

/** @param {{ assinatura: any, onClose: () => void, onFeito: (assinatura: any) => void }} props */
export function CancelamentoDialog({ assinatura, onClose, onFeito }) {
  // A situação de quando abriu: uma releitura não muda o que está sendo pedido.
  const [{ situacao, motivoAtual }] = useState({
    situacao: assinatura.situacao,
    motivoAtual: assinatura.cancelamento?.motivo ?? '',
  });
  const [valores, setValores] = useState({
    motivo: motivoAtual,
    quando: situacao === CANCELAMENTO_AGENDADO ? IMEDIATO : '',
  });
  const [erros, setErros] = useState({});
  const gravacao = useAcaoDaAssinatura(assinatura.id, cancelar);
  const erro = erroPorCampo(erros, gravacao.error);
  const opcoes = opcoesDeCancelamento(situacao);
  const agora = situacao === PAUSADA || valores.quando === IMEDIATO;

  function mudar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setErros({});
    gravacao.reset();
  }

  return (
    <FormularioEmDialogo
      campos={['motivo', 'quando']}
      confirmando="Cancelando…"
      confirmar={agora ? 'Cancelar agora' : 'Cancelar assinatura'}
      descricao={
        agora
          ? AGORA
          : 'No fim do período, dá para desfazer até lá. A troca e a pausa agendadas são desfeitas.'
      }
      gravacao={gravacao}
      ler={() => lerCancelamento(valores)}
      onClose={onClose}
      onErros={setErros}
      onFeito={onFeito}
      perigo
      titulo={agora ? 'Cancelar agora' : 'Cancelar assinatura'}
    >
      {opcoes.length > 0 && (
        <CampoDeSelect
          ajuda="Pela regra, é no fim do período, a não ser que você tenha ativado outra em Regras."
          erro={erro('quando')}
          id="cancelamento-quando"
          onChange={(quando) => mudar({ quando })}
          opcoes={opcoes}
          rotulo="Quando"
          value={valores.quando}
          vazio="Como diz a regra"
        />
      )}
      <CampoDeTextoLongo
        ajuda="Fica no histórico."
        erro={erro('motivo')}
        id="cancelamento-motivo"
        maxLength={MOTIVO_MAX}
        onChange={(motivo) => mudar({ motivo })}
        rotulo="Motivo"
        value={valores.motivo}
      />
    </FormularioEmDialogo>
  );
}
