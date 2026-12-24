/**
 * @file Campo de busca da lista de conversas (S2-G04, INB-16): texto de mensagem, nome, telefone
 * e pessoa. Debounce na URL (`useBuscaDaLista`); abaixo do mínimo, avisa em vez de consultar.
 */
import { Search, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlturaNaTroca } from '@/modules/crm/components/altura-na-troca';

import { BUSCA_DA_LISTA } from '../constants';
import { useBuscaDaLista } from '../hooks/use-busca-da-lista';
import { buscaDaUrl } from '../lib/busca';
import { TEXTOS_BUSCA as T } from '../lib/busca-textos';

export function BuscaDaLista() {
  const { texto, aguardando, mudar, limpar } = useBuscaDaLista();
  const curta = buscaDaUrl(texto).length > 0 && buscaDaUrl(texto).length < BUSCA_DA_LISTA.MINIMO;

  return (
    <div className="grid gap-1 border-b border-border px-3 py-2" data-inbox-espaco="busca">
      <div className="flex items-center gap-1.5">
        <Input
          aria-label={T.rotulo}
          autoComplete="off"
          // Um "x" só: o do botão ao lado (o do navegador fica escondido).
          className="[&::-webkit-search-cancel-button]:hidden"
          maxLength={BUSCA_DA_LISTA.MAXIMO}
          onChange={(evento) => mudar(evento.target.value)}
          placeholder={T.placeholder}
          size="sm"
          startIcon={Search}
          type="search"
          value={texto}
        />
        {texto && (
          <Button
            aria-label={T.limpar}
            className="flow-aparece"
            onClick={limpar}
            size="icon-sm"
            type="button"
            variant="ghost"
          >
            <X aria-hidden="true" />
          </Button>
        )}
      </div>
      <AlturaNaTroca chave={String(curta || aguardando)}>
        <p aria-live="polite" className="text-2xs text-muted-foreground" role="status">
          {curta && <span className="flow-aparece">{T.curta(BUSCA_DA_LISTA.MINIMO)}</span>}
          {!curta && aguardando && <span className="flow-aparece">{T.buscando}</span>}
        </p>
      </AlturaNaTroca>
    </div>
  );
}
