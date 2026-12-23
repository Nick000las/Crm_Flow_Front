/**
 * @file Moldura do painel lateral da conversa (S2-E03): ao lado da conversa nas telas largas
 * (colapsável, com a preferência salva) e gaveta (`Sheet`) nas estreitas, para o layout da
 * conversa no celular não mudar. O botão do cabeçalho e a tecla `P` abrem e fecham; `Esc`
 * fecha a gaveta e devolve o foco ao botão.
 */
import { useState } from 'react';
import { PanelRight, PanelRightClose } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';

import { useConversa } from '../hooks/use-inbox';
import { TEXTOS_PAINEL as T } from '../lib/painel-da-conversa-textos';
import { PainelDaConversa } from './painel-da-conversa';

/** O `id` que o botão do cabeçalho aponta em `aria-controls`. */
export const ID_DO_PAINEL = 'painel-da-conversa';

/**
 * O botão do cabeçalho da conversa. `aria-expanded` e `aria-controls` dizem o estado a quem usa
 * leitor de tela.
 *
 * @param {{ aberto: boolean, onAlternar: () => void }} props
 */
export function BotaoDoPainel({ aberto, onAlternar }) {
  const Icone = aberto ? PanelRightClose : PanelRight;

  return (
    <Button
      aria-controls={ID_DO_PAINEL}
      aria-expanded={aberto}
      aria-keyshortcuts="P"
      aria-label={aberto ? T.fechar : T.abrir}
      className="pointer-coarse:size-11"
      data-botao-painel=""
      onClick={onAlternar}
      size="icon-sm"
      title={`${aberto ? T.fechar : T.abrir} (P)`}
      type="button"
      variant={aberto ? 'secondary' : 'ghost'}
    >
      <Icone aria-hidden="true" />
    </Button>
  );
}

/** @param {{ conversaId: string }} props */
function ConteudoDoPainel({ conversaId }) {
  const { data: conversa } = useConversa(conversaId);
  const [veioDoEsqueleto] = useState(!conversa);

  if (!conversa) {
    return (
      <div aria-busy="true" className="grid gap-3 p-4" role="status">
        <span className="sr-only">Carregando o painel…</span>
        <Skeleton className="h-16" />
        <Skeleton className="h-10" />
        <Skeleton className="h-20" />
      </div>
    );
  }

  return (
    <div className={veioDoEsqueleto ? 'flow-aparece' : undefined}>
      <PainelDaConversa conversa={conversa} />
    </div>
  );
}

/**
 * @param {{
 *   conversaId: string,
 *   abertura: ReturnType<typeof import('../hooks/use-painel-da-conversa').useAberturaDoPainel>,
 * }} props
 *   Monte com `key={conversaId}` junto da conversa. Fechado nas telas largas, não ocupa coluna.
 */
export function PainelLateral({ conversaId, abertura }) {
  const { larga, aberto, alternar } = abertura;

  if (larga) {
    return aberto ? (
      <aside
        aria-label={T.titulo}
        className="flex min-h-0 min-w-0 flex-col overflow-y-auto overscroll-contain border-l border-border bg-card"
        data-painel-lateral="fixo"
        id={ID_DO_PAINEL}
      >
        <div className="flow-entra">
          <ConteudoDoPainel conversaId={conversaId} />
        </div>
      </aside>
    ) : null;
  }

  return (
    <Sheet onOpenChange={(proximo) => proximo !== aberto && alternar()} open={aberto}>
      <SheetContent
        className="max-w-[min(24rem,100vw)] gap-0 overflow-y-auto"
        data-painel-lateral="gaveta"
        id={ID_DO_PAINEL}
        size="sm"
      >
        <SheetHeader className="border-b border-border pr-12">
          <SheetTitle>{T.titulo}</SheetTitle>
          <SheetDescription>
            Pessoa, etiquetas, negócios e agendamentos desta conversa.
          </SheetDescription>
        </SheetHeader>
        <ConteudoDoPainel conversaId={conversaId} />
      </SheetContent>
    </Sheet>
  );
}
