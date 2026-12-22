/**
 * @file Campo "Descreva o que você quer" (Negócio M8.2): o DONO escreve em português, o assistente
 * pergunta o que faltar e mostra a prévia. Confirmar grava; ajustar abre o formulário de sempre.
 */
import { Sparkles } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';

import { LIMITES_ASSISTENTE } from '../../lib/assistente-configuracao';
import { CampoForm } from '../campo-form';
import { PainelDoAssistente } from './painel-do-assistente';
import { PreviaDaProposta } from './previa-da-proposta';

/**
 * @param {{
 *   assistente: ReturnType<typeof import('../../hooks/use-assistente-configuracao').useAssistenteConfiguracao>,
 *   onAjustar?: (proposta: import('../../api/assistente-configuracao.api').Proposta) => void,
 *   descricao?: string,
 *   exemplo?: string,
 *   exemplos?: string[],
 *   comPainel?: boolean,
 *   renderPrevia?: (proposta: any) => import('react').ReactNode,
 *   extras?: import('react').ReactNode,
 *   rotuloConfirmar?: string,
 *   podeConfirmar?: boolean,
 *   onConfirmar?: () => void,
 * }} props os opcionais adaptam o cartão a outra tela: a prévia do alvo, campos editáveis antes de
 *   confirmar (`extras`) e o que o botão diz e faz. `exemplos`: pedidos que preenchem o
 *   campo ao clicar. Sem `onAjustar`, não há formulário para abrir
 */
export function AssistenteCard({
  assistente,
  onAjustar,
  descricao = 'O assistente monta a regra e mostra a prévia. Nada é salvo antes de você confirmar.',
  exemplo = 'Ex.: mande um e-mail ao cliente 1 dia antes de cada reunião',
  exemplos = [],
  comPainel = true,
  renderPrevia = (proposta) => <PreviaDaProposta proposta={proposta} />,
  extras = null,
  rotuloConfirmar = 'Confirmar',
  podeConfirmar = true,
  onConfirmar = () => assistente.confirmar(),
}) {
  const { mensagens, proposta, cheia, texto, enviando, salvando } = assistente;
  const ocupado = enviando || salvando;
  const comecou = mensagens.length > 0;
  // A última fala da proposta é o texto da prévia, que já aparece logo abaixo.
  const falas = proposta ? mensagens.slice(0, -1) : mensagens;

  function handleSubmit(event) {
    event.preventDefault();
    assistente.enviar();
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="grid gap-1">
            <CardTitle className="flex items-center gap-2">
              <Sparkles aria-hidden="true" className="size-4 text-primary" />
              Descreva o que você quer
            </CardTitle>
            <CardDescription>{descricao}</CardDescription>
          </div>
          {comecou && (
            <Button
              disabled={ocupado}
              onClick={assistente.recomecar}
              size="sm"
              type="button"
              variant="ghost"
            >
              Começar de novo
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div aria-label="Conversa com o assistente" className="grid gap-3 empty:hidden" role="log">
          {falas.map((mensagem, indice) => (
            <p
              className={
                mensagem.autor === 'cliente'
                  ? 'max-w-prose justify-self-end rounded-xl bg-primary/10 px-3 py-2 text-sm break-words whitespace-pre-wrap'
                  : 'max-w-prose justify-self-start rounded-xl border border-border/70 bg-surface/60 px-3 py-2 text-sm break-words whitespace-pre-wrap'
              }
              // A conversa só cresce no fim.
              key={indice}
            >
              <span className="sr-only">
                {mensagem.autor === 'cliente' ? 'Você: ' : 'Assistente: '}
              </span>
              {mensagem.texto}
            </p>
          ))}
          {proposta && renderPrevia(proposta)}
        </div>

        {proposta && (
          <div className="grid gap-3">
            {extras}
            <ApiErrorAlert
              error={assistente.erroAoSalvar}
              id="assistente-salvar-erro"
              title="Não foi possível salvar"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={ocupado || !podeConfirmar}
                loading={salvando}
                loadingText="Salvando…"
                onClick={onConfirmar}
                size="sm"
                type="button"
              >
                {rotuloConfirmar}
              </Button>
              {onAjustar && (
                <Button
                  disabled={ocupado}
                  onClick={() => onAjustar(proposta)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Ajustar
                </Button>
              )}
            </div>
          </div>
        )}

        {cheia ? (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <p>Esta conversa chegou ao limite. Vamos começar de novo?</p>
            {!proposta && (
              <Button onClick={assistente.recomecar} size="sm" type="button">
                Nova conversa
              </Button>
            )}
          </div>
        ) : (
          <Form className="grid gap-3" noValidate onSubmit={handleSubmit}>
            <CampoForm
              id="assistente-pedido"
              label={
                proposta ? 'Quer mudar algo? Escreva aqui' : comecou ? 'Sua resposta' : 'Seu pedido'
              }
            >
              {(controle) => (
                <Textarea
                  {...controle}
                  className="min-h-20"
                  disabled={ocupado}
                  maxLength={LIMITES_ASSISTENTE.TEXTO}
                  onChange={(event) => assistente.setTexto(event.target.value)}
                  placeholder={comecou ? undefined : exemplo}
                  value={texto}
                />
              )}
            </CampoForm>
            {!comecou && exemplos.length > 0 && (
              <div aria-label="Exemplos de pedido" className="flex flex-wrap gap-2" role="group">
                {exemplos.map((pedido) => (
                  <Button
                    className="h-auto min-h-8 max-w-full py-1.5 text-left whitespace-normal"
                    disabled={ocupado}
                    key={pedido}
                    onClick={() => {
                      assistente.setTexto(pedido);
                      document.getElementById('assistente-pedido')?.focus();
                    }}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    {pedido}
                  </Button>
                ))}
              </div>
            )}
            {enviando && (
              <LoadingState inline label="O assistente está pensando. Pode levar até um minuto…" />
            )}
            <ApiErrorAlert
              error={assistente.erroDoTurno}
              id="assistente-turno-erro"
              title="O assistente não respondeu"
            />
            <div>
              <Button
                disabled={ocupado || !texto.trim()}
                loading={enviando}
                loadingText="Enviando…"
                size="sm"
                type="submit"
                variant={proposta ? 'outline' : 'default'}
              >
                Enviar
              </Button>
            </div>
          </Form>
        )}
        {comPainel && <PainelDoAssistente />}
      </CardContent>
    </Card>
  );
}
