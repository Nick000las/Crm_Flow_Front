/**
 * @file Controles de envio com contagem regressiva e anúncio acessível para bloqueios de limite
 * de tentativas (HTTP 429) nos fluxos de autenticação.
 */
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { anuncioDoBloqueio, estadoDoBotao } from '@/lib/botao-de-envio';
import { cn } from '@/lib/utils';

/**
 * Botão de enviar do login com o bloqueio do 429. Enquanto bloqueado, o rótulo
 * traz a contagem com algarismos tabulares.
 */
export function BotaoDeEnvio({
  enviando,
  bloqueado,
  restantes,
  rotulo,
  rotuloEnviando,
  size = 'lg',
  className,
  icon = null,
}) {
  const { disabled, loading, texto, tempo } = estadoDoBotao({
    enviando,
    bloqueado,
    restantes,
    rotulo,
    rotuloEnviando,
  });
  const prefixo = tempo ? texto.slice(0, texto.length - tempo.length) : texto;

  return (
    <Button
      size={size}
      className={cn('w-full', className)}
      type="submit"
      disabled={disabled}
      loading={loading}
    >
      {prefixo}
      {tempo && <span className="tabular-nums">{tempo}</span>}
      {!tempo && !loading && icon}
    </Button>
  );
}

/**
 * Região `aria-live` que anuncia só as transições: a espera ao bloquear e
 * "pode tentar de novo" ao liberar (nunca a cada segundo). Fica montada, vazia,
 * antes do primeiro anúncio, para o leitor de tela registrá-la.
 */
export function AnuncioDeBloqueio({ bloqueado, restantes }) {
  const [anterior, setAnterior] = useState(bloqueado);
  const [mensagem, setMensagem] = useState('');

  if (anterior !== bloqueado) {
    setAnterior(bloqueado);
    setMensagem(anuncioDoBloqueio({ antes: anterior, agora: bloqueado, restantes }) ?? '');
  }

  return (
    <p className="sr-only" aria-live="polite" aria-atomic="true">
      {mensagem}
    </p>
  );
}
