/**
 * @file Uma ação do bot na seção Autonomia (S2-A08, S3-A07): título e explicação simples, os níveis
 * que ela aceita num grupo de rádio (setas mudam), o motivo do teto, a falta de teto de desconto, o
 * aviso de que o assunto ainda vale o padrão e os casos que sempre pedem aprovação.
 */
import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { Radio } from '@/components/ui/radio';
import { cn } from '@/lib/utils';

import {
  ehAssunto,
  estaBloqueadaPorDesconto,
  opcoesDaAcao,
  semTetoParaFazerSozinho,
  textoDoTeto,
} from '../../lib/autonomia';
import { TEXTOS_AUTONOMIA as T } from '../../lib/autonomia-textos';
import { TaxaDeAprovacao } from './taxa-de-aprovacao';

/**
 * @param {{
 *   item: import('../../api/autonomia.api').FerramentaDeAutonomia,
 *   somenteLeitura?: boolean,
 *   onEscolher: (nome: string, autonomia: string, anterior: string) => void,
 *   onIrParaTeto?: () => void,
 *   metrica?: import('../../api/autonomia.api').MetricaDeAprovacao | null,
 *   comMetrica?: boolean,
 * }} props
 */
export function LinhaDeAcaoAutonomia({
  item,
  somenteLeitura = false,
  onEscolher,
  onIrParaTeto,
  metrica = null,
  comMetrica = false,
}) {
  const id = useId();
  const opcoes = opcoesDaAcao(item);
  const motivoDoTeto = textoDoTeto(item);
  const semTeto = estaBloqueadaPorDesconto(item);
  const assuntoSemTeto = semTetoParaFazerSozinho(item);

  return (
    <li className="grid min-w-0 gap-3 px-5 py-4" data-acao={item.nome}>
      <div className="grid min-w-0 gap-1">
        <h4 className="text-sm font-medium" id={`${id}-titulo`}>
          {item.titulo}
        </h4>
        <p className="text-sm text-muted-foreground">{item.explicacao}</p>
      </div>

      <div
        aria-describedby={`${id}-avisos`}
        aria-labelledby={`${id}-titulo`}
        className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap"
        role="radiogroup"
      >
        {opcoes.map((opcao) => {
          const marcada = item.autonomia === opcao.valor;
          const desabilitada = somenteLeitura || !opcao.habilitada;

          return (
            <label
              className={cn(
                'flex min-w-0 items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors',
                desabilitada ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
                marcada ? 'border-primary/40 bg-primary/5' : 'border-border',
                !desabilitada && !marcada && 'hover:bg-surface/60',
              )}
              key={opcao.valor}
            >
              <Radio
                checked={marcada}
                disabled={desabilitada}
                name={`${id}-nivel`}
                onChange={() => onEscolher(item.nome, opcao.valor, item.autonomia)}
                value={opcao.valor}
              />
              <span className="font-medium">{opcao.rotulo}</span>
            </label>
          );
        })}
      </div>

      {comMetrica && <TaxaDeAprovacao metrica={metrica} />}

      <div className="grid gap-1.5" id={`${id}-avisos`}>
        {motivoDoTeto && !semTeto && (
          <p className="text-xs text-muted-foreground">{motivoDoTeto}</p>
        )}
        {(semTeto || assuntoSemTeto) && (
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-warning" role="note">
            <span>{semTeto ? T.semTetoAviso : T.semTetoAssunto}</span>
            {onIrParaTeto && (
              <Button onClick={onIrParaTeto} size="sm" type="button" variant="link">
                {T.irParaTeto}
              </Button>
            )}
          </p>
        )}
        {ehAssunto(item) && item.padrao && (
          <p className="text-xs text-muted-foreground">{T.assuntoPadrao}</p>
        )}
        {item.casosQuePedemAprovacao && (
          <p className="text-xs text-muted-foreground">{item.casosQuePedemAprovacao}</p>
        )}
      </div>
    </li>
  );
}
