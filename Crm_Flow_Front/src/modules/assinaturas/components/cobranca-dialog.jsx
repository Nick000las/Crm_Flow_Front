/**
 * @file Escolhe como um cliente é cobrado (M9.3 e M9.3b): à mão ou pelo Asaas, com ou sem cartão
 * automático e com ou sem a oferta do Pix Automático.
 */
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { CampoDeSelect } from '@/modules/financeiro/components/campos';
import { toApiError } from '@/services/api-error';

import { configurarCobranca } from '../api/assinaturas.api';
import { useGravacao } from '../hooks/use-assinaturas';
import {
  ASAAS,
  conferirCobranca,
  corpoDaCobranca,
  efeitoDaMudanca,
  OPCOES_DE_ORIGEM,
  temPixAutomaticoAtivo,
  valoresDaCobranca,
} from '../lib/asaas';
import { erroPorCampo } from '../lib/assinaturas';
import { FormularioEmDialogo } from './formulario-em-dialogo';
import { OpcaoComAjuda } from './opcao-com-ajuda';
import { Aviso } from './partes-da-operacao';

/**
 * @param {{ cliente: any, onClose: () => void, onFeito: (cliente: any) => void,
 *   onPreencherDados: () => void }} props `onPreencherDados`: leva ao que falta na ficha
 */
export function CobrancaDialog({ cliente: atual, onClose, onFeito, onPreencherDados }) {
  // O de quando abriu: depois de um erro, a ficha é relida.
  const [cliente] = useState(atual);
  const [valores, setValores] = useState(() => valoresDaCobranca(cliente));
  const gravacao = useGravacao((api, corpo) => configurarCobranca(api, cliente.id, corpo));
  const erro = erroPorCampo({}, gravacao.error);
  const faltamDados = Boolean(gravacao.error && toApiError(gravacao.error).fields?.cliente);
  const efeito = efeitoDaMudanca(cliente, valores);
  // Um método automático por vez: a API recusa ligar o cartão.
  const pixNoLugar = temPixAutomaticoAtivo(cliente) && valores.pixAutomatico;

  function mudar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    gravacao.reset();
  }

  return (
    <FormularioEmDialogo
      bloqueado={!efeito}
      campos={['origem', 'cartaoAutomatico', 'pixAutomatico']}
      conferir={(corpo) => conferirCobranca(cliente, corpo)}
      confirmando="Salvando…"
      confirmar="Salvar"
      descricao="Pelo Asaas, o cliente recebe o link por e-mail e paga na página do Asaas, com Pix, boleto ou cartão."
      gravacao={gravacao}
      ler={() => ({ corpo: corpoDaCobranca(valores) })}
      onClose={onClose}
      onErros={() => {}}
      onFeito={onFeito}
      titulo="Como cobrar este cliente"
    >
      <CampoDeSelect
        erro={erro('origem')}
        id="cobranca-origem"
        onChange={(origem) => mudar({ origem })}
        opcoes={OPCOES_DE_ORIGEM}
        rotulo="Origem"
        value={valores.origem}
      />
      {valores.origem === ASAAS && (
        <>
          <OpcaoComAjuda
            ajuda={
              pixNoLugar
                ? 'Para usar o cartão, desligue antes o Pix Automático, que está ativo.'
                : 'Cobra sozinho, no vencimento, o cartão com que o cliente já pagou no Asaas.'
            }
            checked={valores.cartaoAutomatico}
            disabled={pixNoLugar && !valores.cartaoAutomatico}
            erro={erro('cartaoAutomatico')}
            id="cobranca-cartao"
            onChange={(cartaoAutomatico) => mudar({ cartaoAutomatico })}
            rotulo="Cartão automático"
          />
          <OpcaoComAjuda
            ajuda="Oferece ao cliente autorizar, no banco dele, o débito das mensalidades. Quando ele autoriza, o cartão automático é desligado."
            checked={valores.pixAutomatico}
            erro={erro('pixAutomatico')}
            id="cobranca-pix"
            onChange={(pixAutomatico) => mudar({ pixAutomatico })}
            rotulo="Pix Automático"
          />
        </>
      )}
      {efeito && <Aviso>{efeito}</Aviso>}
      {faltamDados && (
        <div>
          <Button onClick={onPreencherDados} size="sm" type="button" variant="outline">
            Preencher os dados
          </Button>
        </div>
      )}
    </FormularioEmDialogo>
  );
}
