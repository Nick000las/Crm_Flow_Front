/**
 * @file Aba "Histórico" da ficha: um lugar só para o que aconteceu com o lead. "Interações" são
 * conversas, atividades, agendamentos, orçamentos e formulários; "Alterações" são as mudanças nos
 * dados. Quem só tem um dos dois não vê a escolha.
 */
import { useState } from 'react';

import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Button } from '@/components/ui/button';
import { LinhaDoTempoDaPessoa } from '@/modules/atendimento/components/historico-da-pessoa/linha-do-tempo';

import { AbaHistorico } from './aba-historico';

const VISOES = Object.freeze([
  { valor: 'interacoes', rotulo: 'Interações' },
  { valor: 'alteracoes', rotulo: 'Alterações' },
]);

/**
 * @param {{
 *   leadId: string,
 *   nomePorId: Map<string, string>,
 *   comAlteracoes: boolean,
 *   comInteracoes: boolean,
 *   inicial?: 'interacoes' | 'alteracoes',
 *   onAbrirResposta?: (respostaId: string) => void,
 * }} props
 */
export function HistoricoDoLead({
  leadId,
  nomePorId,
  comAlteracoes,
  comInteracoes,
  inicial = 'alteracoes',
  onAbrirResposta,
}) {
  const [escolhida, setEscolhida] = useState(inicial);
  const visao = !comInteracoes ? 'alteracoes' : !comAlteracoes ? 'interacoes' : escolhida;

  return (
    <div className="grid gap-4">
      {comAlteracoes && comInteracoes && (
        <div aria-label="O que mostrar no histórico" className="flex gap-1.5" role="group">
          {VISOES.map(({ valor, rotulo }) => (
            <Button
              aria-pressed={visao === valor}
              key={valor}
              onClick={() => setEscolhida(valor)}
              size="sm"
              type="button"
              variant={visao === valor ? 'secondary' : 'outline'}
            >
              {rotulo}
            </Button>
          ))}
        </div>
      )}
      <TrocaDeConteudo chave={visao}>
        {visao === 'interacoes' ? (
          <LinhaDoTempoDaPessoa pessoaId={leadId} />
        ) : (
          <AbaHistorico leadId={leadId} nomePorId={nomePorId} onAbrirResposta={onAbrirResposta} />
        )}
      </TrocaDeConteudo>
    </div>
  );
}
