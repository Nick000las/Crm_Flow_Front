/**
 * @file Escolha de um cupom que ainda vale (M9.2).
 */
import { CampoDeSelect } from '@/modules/financeiro/components/campos';

import { useCuponsAtivos } from '../hooks/use-assinaturas';
import { textoDaDuracao, textoDoDesconto } from '../lib/cupons';

const nomear = (cupom) => [cupom.codigo, textoDoDesconto(cupom), textoDaDuracao(cupom)].join(' · ');

/**
 * @param {{ value: string, onChange: (cupomId: string) => void, erro: string | null, ajuda?: string,
 *   rotulo: string, exceto?: string, vazio?: string }} props `exceto`: o cupom que já está aplicado
 */
export function CampoDeCupom({ exceto, ajuda, ...campo }) {
  const cupons = useCuponsAtivos();
  const opcoes = (cupons.data ?? [])
    .filter(({ id }) => id !== exceto)
    .map((cupom) => ({ valor: cupom.id, rotulo: nomear(cupom) }));

  return (
    <CampoDeSelect
      {...campo}
      ajuda={
        cupons.error
          ? 'Não foi possível carregar os cupons. Recarregue a página.'
          : cupons.isPending
            ? 'Carregando os cupons…'
            : opcoes.length === 0
              ? 'Nenhum cupom ativo para aplicar.'
              : ajuda
      }
      disabled={opcoes.length === 0}
      id="assinatura-cupom"
      opcoes={opcoes}
    />
  );
}
