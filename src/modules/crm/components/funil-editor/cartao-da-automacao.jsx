/**
 * @file Uma automação na lista: a frase que a resume, a chave de ligar e, ao clicar na frase, os
 * campos. A sequência de pós-venda (régua) são três gatilhos num cartão só.
 */
import { ChevronRight, Trash2 } from 'lucide-react';

import { Recolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

import { LIMITES_DO_GATILHO } from '../../lib/automacoes-do-funil';
import { TEXTOS_DAS_AUTOMACOES as T } from '../../lib/automacoes-do-funil-textos';
import { CampoMensagem, CampoQuemFaz } from './acoes-do-gatilho';
import { CampoEtapa, CampoNumero } from './campos-do-gatilho';

/**
 * @param {{
 *   id: string,
 *   resumo: string,
 *   ativo: boolean,
 *   aberto: boolean,
 *   onAlternar: () => void,
 *   onLigar: (ativo: boolean) => void,
 *   onRemover: () => void,
 *   children: import('react').ReactNode,
 * }} props
 */
export function CartaoDaAutomacao({
  id,
  resumo,
  ativo,
  aberto,
  onAlternar,
  onLigar,
  onRemover,
  children,
}) {
  const painelId = `${id}-painel`;

  return (
    <Card className="block p-0" layout="plain">
      <div className="flex items-center gap-3 pr-4">
        <button
          aria-controls={aberto ? painelId : undefined}
          aria-expanded={aberto}
          className="flex min-w-0 flex-1 cursor-pointer items-start gap-2 rounded-xl py-3 pl-3 text-left text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          onClick={onAlternar}
          type="button"
        >
          <ChevronRight
            aria-hidden="true"
            className={cn(
              'mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-(--motion-duration-fast) motion-reduce:transition-none',
              aberto && 'rotate-90',
            )}
          />
          <span className="min-w-0 wrap-anywhere">{resumo}</span>
        </button>
        <label
          className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground"
          htmlFor={`${id}-ativo`}
        >
          <span aria-hidden="true">{ativo ? 'Ligada' : 'Desligada'}</span>
          <Switch
            aria-label={`Ligar: ${resumo}`}
            checked={ativo}
            id={`${id}-ativo`}
            onCheckedChange={onLigar}
          />
        </label>
      </div>
      <Recolhivel aberto={aberto} id={painelId}>
        <div className="flex flex-col gap-4 border-t border-border p-4">
          <Surge primeiro visivel={!ativo}>
            <p className="text-xs text-muted-foreground">{T.desligada}</p>
          </Surge>
          {children}
          <Button
            className="self-start"
            onClick={onRemover}
            size="sm"
            type="button"
            variant="ghost"
          >
            <Trash2 aria-hidden="true" />
            {T.remover}
          </Button>
        </div>
      </Recolhivel>
    </Card>
  );
}

/**
 * Os campos da sequência: quem envia vale para as três; cada uma tem a mensagem e o dia dela.
 *
 * @param {{
 *   passos: import('../../api/automacoes.api').GatilhoDeEtapa[],
 *   idBase: string,
 *   erroDe: (passo: number, campo: string) => string | null,
 *   etapas: { chave: string, nome: string, categoria: string }[],
 *   templates: { id: string, nome: string, categoria: string }[],
 *   onMudarTodos: (trocar: (gatilho: any) => any) => void,
 *   onMudarPasso: (passo: number, trocar: (gatilho: any) => any) => void,
 * }} props
 */
export function CamposDaSequencia({
  passos,
  idBase,
  erroDe,
  etapas,
  templates,
  onMudarTodos,
  onMudarPasso,
}) {
  const mudarAcao = (parcial) => (gatilho) => ({
    ...gatilho,
    acoes: gatilho.acoes.map((acao) => ({ ...acao, ...parcial })),
  });
  const erroDaEtapa = passos.map((_, passo) => erroDe(passo, 'etapa')).find(Boolean) ?? null;

  return (
    <>
      <CampoEtapa
        erro={erroDaEtapa}
        etapas={etapas}
        gatilho={passos[0]}
        id={`${idBase}-etapa`}
        onMudar={(etapa) => onMudarTodos((gatilho) => ({ ...gatilho, etapa }))}
      />
      <ol className="grid gap-4">
        {passos.map((gatilho, passo) => (
          <li className="grid gap-3 sm:grid-cols-[1fr_11rem]" key={gatilho.id}>
            <CampoMensagem
              ajuda={null}
              erro={erroDe(passo, 'acoes.0.templateId')}
              id={`${idBase}-mensagem-${passo}`}
              label={`${passo + 1}ª mensagem`}
              onMudar={(templateId) => onMudarPasso(passo, mudarAcao({ templateId }))}
              templates={templates}
              valor={/** @type {any} */ (gatilho.acoes[0]).templateId}
            />
            <CampoNumero
              erro={erroDe(passo, 'espera')}
              id={`${idBase}-dias-${passo}`}
              label={T.diasDepoisDaVenda}
              max={LIMITES_DO_GATILHO.PRAZO_MAXIMO_DIAS}
              min={0}
              onMudar={(quantidade) =>
                onMudarPasso(passo, (atual) => ({
                  ...atual,
                  espera: { quantidade, unidade: 'dias' },
                }))
              }
              valor={gatilho.espera?.quantidade}
            />
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted-foreground">
        {T.ajudaDaMensagem} Se o cliente responder, as mensagens que faltam não saem.
      </p>
      <CampoQuemFaz
        id={`${idBase}-autonomia`}
        label={T.quemEnvia}
        onMudar={(autonomia) => onMudarTodos(mudarAcao({ autonomia }))}
        valor={passos[0].acoes[0].autonomia}
      />
    </>
  );
}
