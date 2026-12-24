/**
 * @file Pede o cancelamento de uma nota de serviço (M9.5), com motivo. A prefeitura pode negar.
 */
import { useState } from 'react';

import { cancelarNota } from '../api/assinaturas.api';
import { useGravacao } from '../hooks/use-assinaturas';
import { erroPorCampo } from '../lib/assinaturas';
import { tituloDaNota } from '../lib/notas';
import { lerMotivo } from '../lib/operacoes';
import { FormularioEmDialogo } from './formulario-em-dialogo';
import { CampoDoMotivo } from './partes-da-operacao';

/** @param {{ nota: any, onClose: () => void, onFeito: (nota: any) => void }} props */
export function CancelarNotaDialog({ nota, onClose, onFeito }) {
  const [motivo, setMotivo] = useState('');
  const [erros, setErros] = useState({});
  const gravacao = useGravacao((api, corpo) => cancelarNota(api, nota.id, corpo));

  return (
    <FormularioEmDialogo
      campos={['motivo']}
      confirmando="Cancelando…"
      confirmar="Cancelar nota"
      descricao={`${tituloDaNota(nota)}, da fatura nº ${nota.fatura}, de ${nota.cliente.nome}. O pagamento não muda. Depois de emitida, quem decide é a prefeitura.`}
      gravacao={gravacao}
      ler={() => lerMotivo({ motivo })}
      onClose={onClose}
      onErros={setErros}
      onFeito={onFeito}
      perigo
      titulo="Cancelar nota fiscal"
    >
      <CampoDoMotivo
        ajuda="Fica registrado."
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
