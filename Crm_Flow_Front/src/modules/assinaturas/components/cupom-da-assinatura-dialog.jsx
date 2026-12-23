/**
 * @file Aplica um cupom na assinatura (M9.2), no lugar do atual.
 */
import { useState } from 'react';

import { aplicarCupom } from '../api/assinaturas.api';
import { useAcaoDaAssinatura } from '../hooks/use-assinaturas';
import { erroPorCampo } from '../lib/assinaturas';
import { CampoDeCupom } from './campo-de-cupom';
import { FormularioEmDialogo } from './formulario-em-dialogo';

/** @param {{ assinatura: any, onClose: () => void, onFeito: (assinatura: any) => void }} props */
export function CupomDaAssinaturaDialog({ assinatura, onClose, onFeito }) {
  const { cupom } = assinatura;
  const [cupomId, setCupomId] = useState('');
  const [erros, setErros] = useState({});
  const gravacao = useAcaoDaAssinatura(assinatura.id, aplicarCupom);

  return (
    <FormularioEmDialogo
      campos={['cupomId']}
      confirmando="Aplicando…"
      confirmar="Aplicar cupom"
      descricao={
        cupom
          ? `Entra no lugar do ${cupom.codigo}, a partir da próxima cobrança.`
          : 'O desconto vale a partir da próxima cobrança.'
      }
      gravacao={gravacao}
      ler={() => (cupomId ? { corpo: cupomId } : { erros: { cupomId: 'Escolha o cupom.' } })}
      onClose={onClose}
      onErros={setErros}
      onFeito={onFeito}
      titulo={cupom ? 'Trocar cupom' : 'Aplicar cupom'}
    >
      <CampoDeCupom
        ajuda="Conta um uso do cupom, que não volta se ele for tirado."
        erro={erroPorCampo(erros, gravacao.error)('cupomId')}
        exceto={cupom?.id}
        onChange={(valor) => {
          setCupomId(valor);
          setErros({});
          gravacao.reset();
        }}
        rotulo="Cupom"
        value={cupomId}
      />
    </FormularioEmDialogo>
  );
}
