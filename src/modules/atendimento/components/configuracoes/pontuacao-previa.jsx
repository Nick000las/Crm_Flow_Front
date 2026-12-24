/**
 * @file Prévia do efeito da mudança na pontuação (S2-E06): quantas pessoas ficariam em cada faixa
 * hoje e com a mudança ("Hoje 12 pessoas estão em Quente; com esta mudança, 18."). Não grava nada.
 * Sem conversas pontuadas, a tela ensina o que acontece quando houver.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { classeDoMarcador } from '@/modules/crm/lib/pontuacao';

import { descreverPrevia } from '../../lib/pontuacao';
import { TEXTOS_PONTUACAO_CONFIG as T } from '../../lib/pontuacao-textos';

/**
 * @param {{
 *   previa: { data?: object, error: unknown, isPending: boolean, isIdle: boolean },
 *   temMudanca: boolean,
 *   valido: boolean,
 *   onTentarDeNovo: () => void,
 * }} props
 */
export function PontuacaoPrevia({ previa, temMudanca, valido, onTentarDeNovo }) {
  const descricao = descreverPrevia(previa.data);
  let corpo;
  let estado = 'pronta';

  if (!temMudanca || !valido) {
    estado = 'sem-mudanca';
    corpo = <p className="text-sm text-muted-foreground">{T.previa.semMudanca}</p>;
  } else if (previa.error) {
    estado = 'erro';

    corpo = (
      <div className="grid gap-2">
        <ApiErrorAlert error={previa.error} title={T.previa.erro} />
        <Button
          className="w-fit"
          onClick={onTentarDeNovo}
          size="xs"
          type="button"
          variant="outline"
        >
          {T.previa.tentarDeNovo}
        </Button>
      </div>
    );
  } else if (previa.isPending) {
    estado = 'calculando';
    corpo = <LoadingState inline label={T.previa.calculando} />;
  } else if (!previa.data) {
    estado = 'sem-mudanca';
    corpo = <p className="text-sm text-muted-foreground">{T.previa.semMudanca}</p>;
  } else if (descricao.vazia) {
    corpo = (
      <div className="grid gap-0.5 rounded-lg border border-dashed border-border-strong/70 px-3 py-3 text-sm">
        <p className="font-medium text-foreground">{T.previa.vazioTitulo}</p>
        <p className="text-muted-foreground">{T.previa.vazioAjuda}</p>
      </div>
    );
  } else {
    corpo = (
      <div className="grid gap-3" data-pontuacao-previa="">
        <p className="text-sm font-medium break-words">{descricao.frase}</p>
        <ul className="grid gap-1.5 text-xs">
          {descricao.linhas.map((linha) => (
            <li className="flex min-w-0 items-center gap-2" key={linha.chave}>
              <span
                aria-hidden="true"
                className={cn('size-2 shrink-0', classeDoMarcador(linha.cor))}
              />
              <span className="min-w-0 break-words">{linha.texto}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">{descricao.resumo}</p>
        <p className="text-xs text-muted-foreground">{descricao.media}</p>
        <p className="text-xs text-muted-foreground">{T.previa.total(previa.data.total)}</p>
      </div>
    );
  }

  return (
    <Card className="grid gap-3 p-5" layout="plain">
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold">{T.previa.titulo}</h3>
        <p className="text-xs text-muted-foreground">{T.previa.ajuda}</p>
      </div>
      <div aria-live="polite">
        <TrocaDeConteudo chave={estado} deslocar={false}>
          {corpo}
        </TrocaDeConteudo>
      </div>
    </Card>
  );
}
