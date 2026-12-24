/**
 * @file Assistente de IA do compositor (S2-G01, S2-G02): "Sugerir resposta" escreve um rascunho no
 * campo de texto (só com o campo vazio) e "Melhorar texto" revisa o que a pessoa escreveu, com
 * "Desfazer". Nunca envia: quem lê, ajusta e envia é o atendente. IA barrada ou com falha vira
 * uma frase que explica, sem quebrar o campo.
 */
import { useId, useState } from 'react';
import { Sparkles, WandSparkles } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Presenca } from '@/components/motion/presenca';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/hooks/useAuth';

import { useMelhorarTexto, useSugerirResposta } from '../hooks/use-copiloto';
import { podeMelhorar, podeSugerir, podeUsarCopiloto, textoDoMotivo } from '../lib/copiloto';
import { TEXTOS_COPILOTO as T } from '../lib/copiloto-textos';

/**
 * @param {{
 *   conversaId: string,
 *   texto: string,
 *   onTexto: (texto: string) => void,
 *   desabilitado?: boolean,
 *   children?: import('react').ReactNode,
 * }} props  `texto` e `onTexto` são o valor do campo de resposta, que continua dono do estado.
 *   `children`: botões a mais na mesma linha (a consulta à base).
 */
export function AssistenteDoCompositor({
  conversaId,
  texto,
  onTexto,
  desabilitado = false,
  children,
}) {
  const { user } = useAuth();
  const statusId = useId();
  const sugerir = useSugerirResposta(conversaId);
  const melhorar = useMelhorarTexto(conversaId);
  const [anterior, setAnterior] = useState(null);
  const [aviso, setAviso] = useState('');
  const [semTexto, setSemTexto] = useState('');

  if (!podeUsarCopiloto(user?.role)) {
    return null;
  }

  const ocupado = sugerir.isPending || melhorar.isPending;
  const sugereAgora = podeSugerir(texto);
  const melhoraAgora = podeMelhorar(texto);

  function limpar() {
    setAviso('');
    setSemTexto('');
    setAnterior(null);
  }

  function resultado(resposta, pronto, original) {
    if (!resposta.disponivel) {
      setSemTexto(textoDoMotivo(resposta));

      return;
    }

    setAnterior(original);
    setAviso(pronto);
    onTexto(resposta.texto);
  }

  function pedirSugestao() {
    limpar();
    sugerir.mutate(undefined, { onSuccess: (r) => resultado(r, T.sugestaoPronta, null) });
  }

  function pedirMelhoria() {
    const original = texto;

    limpar();

    melhorar.mutate(original.trim(), {
      onSuccess: (r) => resultado(r, T.melhoriaPronta, original),
    });
  }

  return (
    <div className="grid gap-1" data-assistente-do-compositor="">
      <div className="flex flex-wrap items-center gap-1.5">
        <Tooltip>
          <TooltipTrigger render={<span className="inline-flex" />}>
            <Button
              aria-describedby={statusId}
              disabled={desabilitado || ocupado || !sugereAgora}
              loading={sugerir.isPending}
              loadingText={T.sugerindo}
              onClick={pedirSugestao}
              size="xs"
              type="button"
              variant="outline"
            >
              <Sparkles aria-hidden="true" data-icon="inline-start" />
              {T.sugerir}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{sugereAgora ? T.dicaSugerir : T.dicaSugerirComTexto}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger render={<span className="inline-flex" />}>
            <Button
              aria-describedby={statusId}
              disabled={desabilitado || ocupado || !melhoraAgora}
              loading={melhorar.isPending}
              loadingText={T.melhorando}
              onClick={pedirMelhoria}
              size="xs"
              type="button"
              variant="outline"
            >
              <WandSparkles aria-hidden="true" data-icon="inline-start" />
              {T.melhorar}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{melhoraAgora ? T.dicaMelhorar : T.dicaMelhorarSemTexto}</TooltipContent>
        </Tooltip>
        <Presenca visivel={Boolean(aviso && anterior !== null)} deslocar={false}>
          <Button
            onClick={() => {
              onTexto(anterior);
              limpar();
            }}
            size="xs"
            type="button"
            variant="ghost"
          >
            {T.desfazer}
          </Button>
        </Presenca>
        {children}
      </div>
      <div aria-live="polite" id={statusId} role="status">
        {(sugerir.error || melhorar.error) && (
          <ApiErrorAlert error={sugerir.error ?? melhorar.error} title={T.erro} />
        )}
        {semTexto && <p className="flow-aparece text-2xs text-muted-foreground">{semTexto}</p>}
        {aviso && <p className="flow-aparece text-2xs text-muted-foreground">{aviso}</p>}
      </div>
    </div>
  );
}
