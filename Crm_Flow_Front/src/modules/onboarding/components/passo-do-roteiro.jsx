/**
 * @file Um passo do roteiro do assistente (Negócio M8.4): a pergunta, as sugestões prontas, a conversa
 * (com IA) e pular ou retomar. Todos os passos ficam montados e só o aberto aparece: ir a outro e
 * voltar não apaga a conversa.
 */
import { useNavigate } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AssistenteCard } from '@/modules/crm/components/config-lembretes/assistente-card';
import { useAssistenteConfiguracao } from '@/modules/crm/hooks/use-assistente-configuracao';
import { ALVO_COMISSAO } from '@/modules/crm/lib/assistente-configuracao';

import { useMarcarPasso, useSalvarSugestao } from '../hooks/use-roteiro';
import { useTelaDoLink } from '../hooks/use-tela-do-link';
import { ESTADO_PASSO, recebeProposta } from '../lib/roteiro';
import { LinkDaTela } from './link-da-tela';
import { PreviaDoPasso } from './previa-do-passo';
import { SugestoesDoPasso } from './sugestoes-do-passo';

/** A conversa inteira, relida em qualquer tela: o alvo pode ser de um módulo que o front não conhece. */
const TODOS_OS_DADOS = [];

/**
 * @param {{
 *   passo: import('../api/roteiro.api').Passo,
 *   aberto: boolean,
 *   comIa: boolean,
 *   podeEscrever: boolean,
 *   desatualizado: boolean,
 *   onAviso: (texto: string | null) => void,
 *   onSalvo: (alvo: string, item: any) => void,
 *   onPulado: (alvo: string) => void,
 *   temProximo: boolean,
 *   onProximo: () => void,
 * }} props `desatualizado`: o roteiro está sendo relido ou a releitura falhou; nada é salvo
 */
export function PassoDoRoteiro({
  passo,
  aberto,
  comIa,
  podeEscrever,
  desatualizado,
  onAviso,
  onSalvo,
  onPulado,
  temProximo,
  onProximo,
}) {
  const { alvo, estado, link } = passo;
  const navigate = useNavigate();
  const tela = useTelaDoLink(link);
  const salvarSugestao = useSalvarSugestao();
  const marcar = useMarcarPasso();
  const assistente = useAssistenteConfiguracao({
    alvo,
    chaveDosDados: TODOS_OS_DADOS,
    onAviso,
    onSalvo: (item) => onSalvo(alvo, item),
  });
  const conversa = comIa && assistente.visivel;
  const pulado = estado === ESTADO_PASSO.PULADO;
  const ocupado =
    desatualizado || salvarSugestao.isPending || marcar.isPending || assistente.salvando;

  if (!aberto) {
    return null;
  }

  function marcarComo(novoPulado) {
    onAviso(null);

    marcar.mutate(
      { alvo, pulado: novoPulado },
      { onSuccess: () => (novoPulado ? onPulado(alvo) : undefined) },
    );
  }

  return (
    <div className="grid gap-4" data-tour="roteiro-passo">
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            {passo.titulo}
            {estado === ESTADO_PASSO.FEITO && <Badge variant="success">Feito</Badge>}
            {pulado && <Badge variant="outline">Pulado</Badge>}
          </CardTitle>
          <CardDescription>{passo.descricao}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <p className="font-medium">{passo.pergunta}</p>

          {!pulado && (
            <SugestoesDoPasso
              alvo={alvo}
              link={link}
              ocupado={ocupado}
              onConfirmar={(sugestao) => {
                onAviso(null);
                salvarSugestao.mutate(sugestao, { onSuccess: (item) => onSalvo(alvo, item) });
              }}
              podeSalvar={podeEscrever}
              salvando={salvarSugestao.isPending ? salvarSugestao.variables : null}
              sugestoes={passo.sugestoes}
            />
          )}
          <ApiErrorAlert
            error={salvarSugestao.error}
            id="roteiro-sugestao-erro"
            title="Não foi possível salvar"
          />
          <ApiErrorAlert
            error={marcar.error}
            id="roteiro-pular-erro"
            title="Não foi possível mudar o passo"
          />

          {!conversa && !pulado && podeEscrever && (
            <p className="text-sm text-muted-foreground">
              {tela
                ? 'Para configurar do seu jeito, use o formulário da tela.'
                : 'A tela desta configuração não está liberada na sua conta.'}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <LinkDaTela link={link} />
            {podeEscrever && estado !== ESTADO_PASSO.FEITO && (
              <Button
                disabled={ocupado}
                loading={marcar.isPending}
                loadingText="Salvando…"
                onClick={() => marcarComo(!pulado)}
                size="sm"
                type="button"
                variant={pulado ? 'default' : 'ghost'}
              >
                {pulado ? 'Retomar este passo' : 'Está bom assim, pular'}
              </Button>
            )}
            {temProximo && estado !== ESTADO_PASSO.PENDENTE && (
              <Button
                onClick={onProximo}
                size="sm"
                type="button"
                variant={pulado ? 'ghost' : 'default'}
              >
                Próximo passo
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {conversa && !pulado && (
        <AssistenteCard
          assistente={assistente}
          comPainel={false}
          descricao="O assistente monta a configuração e mostra a prévia. Nada é salvo antes de você confirmar."
          exemplo="Escreva com as suas palavras"
          exemplos={passo.exemplos}
          onAjustar={
            tela && recebeProposta(alvo)
              ? (proposta) =>
                  navigate(tela.rota, { state: { propostaDoAssistente: { alvo, proposta } } })
              : undefined
          }
          podeConfirmar={!ocupado}
          // A comissão é salva como rascunho e ainda passa pela prévia de ativação.
          rotuloConfirmar={alvo === ALVO_COMISSAO ? 'Salvar e ver prévia' : undefined}
          renderPrevia={(proposta) => <PreviaDoPasso alvo={alvo} proposta={proposta} />}
        />
      )}
    </div>
  );
}
