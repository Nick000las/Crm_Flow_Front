/**
 * @file Pessoa do CRM ligada ao card. Fica fora do form do card e vale na hora, sem "Salvar": o
 * vínculo não entra no rascunho.
 */
import { useId, useState } from 'react';
import { Search, UserRound, X } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { LoadingState } from '@/components/loading-state';
import { ModalPresence } from '@/components/motion/modal-presence';
import { ItemRecolhivel, ListaRecolhivel } from '@/components/motion/recolhivel';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { Surge } from '@/modules/crm/components/surge';

import { useBuscaPessoas } from '../hooks/use-busca-pessoas';
import { contatoDaPessoa } from '../lib/vinculo';

const ESPERA_DA_BUSCA_MS = 300;

/** Nome da pessoa, ou "Registro restrito" sem link. A ficha abre em nova aba: o rascunho fica. */
function PessoaVinculada({ vinculo }) {
  if (vinculo.restrito) {
    return (
      <p className="space-y-1 rounded-lg border border-border bg-card p-3 text-sm">
        Registro restrito
      </p>
    );
  }

  return (
    <div className="space-y-1 rounded-lg border border-border bg-card p-3 text-sm">
      <a
        className="font-medium underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        href={vinculo.rotaFicha}
        rel="noopener"
        target="_blank"
      >
        {vinculo.titulo}
        <span className="sr-only"> (abre em nova aba)</span>
      </a>
      {vinculo.subtitulo && <p className="text-xs text-muted-foreground">{vinculo.subtitulo}</p>}
    </div>
  );
}

function BuscaDePessoa({ disabled, onLink }) {
  const id = useId();
  const [texto, setTexto] = useState('');
  const [termo, setTermo] = useState('');
  const buscarComAtraso = useDebouncedCallback(setTermo, ESPERA_DA_BUSCA_MS);
  const busca = useBuscaPessoas(termo);
  const pessoas = busca.data?.itens ?? [];
  const procurou = busca.isSuccess && !busca.isPlaceholderData;

  return (
    <div className="grid gap-2">
      <label className="sr-only" htmlFor={id}>
        Buscar lead no CRM
      </label>
      <div className="relative">
        <Input
          startIcon={Search}

          id={id}
          disabled={disabled}
          onChange={(event) => {
            setTexto(event.target.value);
            buscarComAtraso(event.target.value);
          }}
          placeholder="Buscar lead no CRM…"
          type="search"
          value={texto}
        />
      </div>
      <Surge gap={2} visivel={busca.isFetching}>
        <LoadingState inline label="Buscando leads…" />
      </Surge>
      <Surge gap={2} visivel={Boolean(busca.error)}>
        <ApiErrorAlert error={busca.error} id={`${id}-erro`} />
      </Surge>
      <Surge gap={2} visivel={procurou && pessoas.length === 0}>
        <p className="text-xs text-muted-foreground" role="status">
          Nenhum lead encontrado.
        </p>
      </Surge>
      <Surge gap={2} visivel={pessoas.length > 0}>
        <ul className="max-h-48 overflow-y-auto rounded-lg border border-border bg-card">
          <ListaRecolhivel ids={pessoas.map(({ id: pessoaId }) => pessoaId)}>
            {pessoas.map((pessoa) => (
              <ItemRecolhivel as="li" key={pessoa.id}>
                <Button
                  className="h-auto w-full flex-col items-start gap-0.5 whitespace-normal px-3 py-2 text-left"
                  disabled={disabled}
                  onClick={() => onLink(pessoa.id)}
                  type="button"
                  variant="ghost"
                >
                  <span className="font-medium">{pessoa.nome}</span>
                  <span className="text-xs text-muted-foreground">{contatoDaPessoa(pessoa)}</span>
                </Button>
              </ItemRecolhivel>
            ))}
          </ListaRecolhivel>
        </ul>
      </Surge>
    </div>
  );
}

/**
 * Pessoa do CRM ligada ao card. Fica fora do form do card e vale na hora,
 * sem "Salvar": o vínculo não entra no rascunho.
 *
 * @param {{
 *   vinculo: { restrito?: boolean, titulo?: string, subtitulo?: string, rotaFicha?: string } | null | undefined,
 *   canLink: boolean,
 *   disabled: boolean,
 *   onLink: (entidadeId: string) => void,
 *   onUnlink: () => void,
 * }} props `vinculo` não vem com a flag desligada
 */
export function CardVinculo({ vinculo, canLink, disabled, onLink, onUnlink }) {
  const tituloId = useId();
  const [confirmandoRemocao, setConfirmandoRemocao] = useState(false);

  if (!vinculo && !canLink) {
    return null;
  }

  const descricaoRemocao =
    vinculo && !vinculo.restrito && vinculo.titulo
      ? `O vínculo com "${vinculo.titulo}" será removido deste card. O cadastro no CRM e o card continuam intactos e podem ser ligados novamente depois.`
      : 'O vínculo com este registro do CRM será removido deste card. O card continua intacto.';

  return (
    <section className="grid gap-3" aria-labelledby={tituloId}>
      <div className="grid gap-0.5">
        <h3 className="flex items-center gap-2 text-sm font-semibold" id={tituloId}>
          <UserRound className="size-4" aria-hidden="true" /> Lead
        </h3>
        {canLink && (
          <p className="text-xs text-muted-foreground">
            Salvo automaticamente ao vincular ou remover.
          </p>
        )}
      </div>
      <TrocaDeConteudo chave={vinculo ? 'vinculado' : 'busca'} className="grid gap-3">
        {vinculo && <PessoaVinculada vinculo={vinculo} />}
        {vinculo && canLink && (
          <Button
            className="w-fit"
            disabled={disabled}
            onClick={() => setConfirmandoRemocao(true)}
            type="button"
            variant="destructive"
            size="sm"
          >
            <X className="size-3.5" aria-hidden="true" /> Remover vínculo
          </Button>
        )}
        {!vinculo && canLink && <BuscaDePessoa disabled={disabled} onLink={onLink} />}
      </TrocaDeConteudo>

      <ModalPresence>
        {confirmandoRemocao && vinculo && (
          <ConfirmationDialog
            title="Remover vínculo com este lead?"
            description={descricaoRemocao}
            confirmLabel="Remover vínculo"
            pendingLabel="Removendo…"
            onConfirm={onUnlink}
            onClose={() => setConfirmandoRemocao(false)}
          />
        )}
      </ModalPresence>
    </section>
  );
}
