/**
 * @file Desfaz a migração feita por engano (M9.8), com motivo, enquanto não houver cobrança.
 */
import { useState } from 'react';

import { desfazerMigracao } from '../api/assinaturas.api';
import { useAcaoDaAssinatura } from '../hooks/use-assinaturas';
import { erroPorCampo } from '../lib/assinaturas';
import { lerMotivo } from '../lib/operacoes';
import { FormularioEmDialogo } from './formulario-em-dialogo';
import { CampoDoMotivo } from './partes-da-operacao';

/** @param {{ assinatura: any, onClose: () => void, onFeito: (assinatura: any) => void }} props */
export function DesfazerMigracaoDialog({ assinatura, onClose, onFeito }) {
  const [motivo, setMotivo] = useState('');
  const [erros, setErros] = useState({});
  const gravacao = useAcaoDaAssinatura(assinatura.id, desfazerMigracao);

  return (
    <FormularioEmDialogo
      campos={['motivo']}
      confirmando="Desfazendo…"
      confirmar="Desfazer migração"
      descricao="Use se a migração foi um engano. A empresa continua ativa e volta para a lista A migrar."
      gravacao={gravacao}
      ler={() => lerMotivo({ motivo })}
      onClose={onClose}
      onErros={setErros}
      onFeito={onFeito}
      perigo
      titulo="Desfazer migração"
    >
      <CampoDoMotivo
        erro={erroPorCampo(erros, gravacao.error)('motivo')}
        onChange={(texto) => {
          setMotivo(texto);
          setErros({});
          gravacao.reset();
        }}
        value={motivo}
      />
    </FormularioEmDialogo>
  );
}
