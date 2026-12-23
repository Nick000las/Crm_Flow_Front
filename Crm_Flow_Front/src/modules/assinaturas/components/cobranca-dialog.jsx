/**
 * @file Escolhe como um cliente é cobrado (M9.3): à mão ou pelo Asaas, com ou sem cartão automático.
 */
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { CampoDeSelect } from '@/modules/financeiro/components/campos';
import { toApiError } from '@/services/api-error';

import { configurarCobranca } from '../api/assinaturas.api';
import { useGravacao } from '../hooks/use-assinaturas';
import {
  ASAAS,
  corpoDaCobranca,
  efeitoDaMudanca,
  OPCOES_DE_ORIGEM,
  valoresDaCobranca,
} from '../lib/asaas';
import { erroPorCampo } from '../lib/assinaturas';
import { FormularioEmDialogo } from './formulario-em-dialogo';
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

  function mudar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    gravacao.reset();
  }

  return (
    <FormularioEmDialogo
      bloqueado={!efeito}
      campos={['origem', 'cartaoAutomatico']}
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
        <div className="flex items-start gap-2">
          <Switch
            aria-describedby="cobranca-cartao-ajuda"
            checked={valores.cartaoAutomatico}
            id="cobranca-cartao"
            onCheckedChange={(cartaoAutomatico) => mudar({ cartaoAutomatico })}
          />
          <div className="grid gap-0.5">
            <Label htmlFor="cobranca-cartao">Cartão automático</Label>
            <p className="text-xs text-muted-foreground" id="cobranca-cartao-ajuda">
              Cobra sozinho, no vencimento, o cartão com que o cliente já pagou no Asaas.
            </p>
            {erro('cartaoAutomatico') && (
              <p className="text-sm text-destructive">{erro('cartaoAutomatico')}</p>
            )}
          </div>
        </div>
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
