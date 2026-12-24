/**
 * @file Contexto da venda na linha da conversa (S1-E08): chip da etapa com menu para trocá-la e
 * o valor da oportunidade, sem abrir a conversa.
 */
import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { useEtapasDaVenda, useTrocarEtapaDaVenda } from '../hooks/use-inbox';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';
import { valorDaVenda } from '../lib/venda';

/**
 * Fica fora do `Link` da linha e acima da área clicável dela (`relative z-10`): clicar ou usar
 * o teclado aqui não abre a conversa.
 *
 * @param {{
 *   pessoaId: string,
 *   venda: import('../api/inbox.api').ResumoDaVenda,
 *   aoFalhar?: (erro: unknown) => void,
 * }} props
 */
export function VendaDaConversa({ pessoaId, venda, aoFalhar }) {
  const [aberto, setAberto] = useState(false);
  const { etapas, carregando, erro } = useEtapasDaVenda(venda, aberto);
  const trocar = useTrocarEtapaDaVenda(pessoaId);
  const valor = valorDaVenda(venda);

  const escolher = (etapa) => {
    if (etapa.key === venda.etapaId) {
      return;
    }

    trocar.mutate({ oportunidadeId: venda.oportunidadeId, etapa }, { onError: aoFalhar });
  };

  let corpo;

  if (carregando) {
    corpo = <p className="px-2 py-1.5 text-xs text-muted-foreground">{T.carregandoEtapas}</p>;
  } else if (erro) {
    corpo = <FieldError className="px-2 py-1.5" message={T.erroEtapas} />;
  } else if (etapas.length === 0) {
    corpo = <p className="px-2 py-1.5 text-xs text-muted-foreground">{T.semEtapas}</p>;
  } else {
    corpo = etapas.map((etapa) => (
      <DropdownMenuItem
        key={etapa.key}
        className="flex items-center justify-between gap-2 text-xs"
        onClick={() => escolher(etapa)}
      >
        <TextoCortado className="truncate">{etapa.label}</TextoCortado>
        {etapa.key === venda.etapaId && <Check aria-hidden="true" className="size-3.5" />}
      </DropdownMenuItem>
    ));
  }

  return (
    <span
      className="relative z-10 flex min-w-0 items-center gap-2"
      data-venda-da-conversa={venda.oportunidadeId}
    >
      <DropdownMenu onOpenChange={setAberto}>
        <DropdownMenuTrigger
          aria-label={`${T.etapaDaVenda}: ${venda.etapaNome}. ${T.trocarEtapa}`}
          className="inline-flex min-h-6 max-w-40 items-center gap-1 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
          data-etapa-chip
        >
          <Badge className="max-w-full gap-1" variant="outline">
            <TextoCortado className="truncate">{T.etapaDaLista(venda.etapaNome)}</TextoCortado>
            <ChevronDown aria-hidden="true" className="size-3 shrink-0" />
          </Badge>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          {corpo}
        </DropdownMenuContent>
      </DropdownMenu>
      {valor && (
        <TextoCortado className="truncate text-2xs font-medium text-muted-foreground tabular-nums">
          {valor}
        </TextoCortado>
      )}
    </span>
  );
}
