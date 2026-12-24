/**
 * @file Diálogo de vínculo manual (S1-E06): busca a pessoa do CRM, escolhe por teclado ou mouse e
 * confirma. O foco entra no campo de busca; a lista é navegada por setas com
 * `aria-activedescendant`, e Enter escolhe a opção ativa.
 */
import { useId, useState } from 'react';
import { Search } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { cn } from '@/lib/utils';

import { BUSCA_DE_PESSOA } from '../constants';
import { usePessoasParaVinculo, useVincularPessoa } from '../hooks/use-inbox';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';
import {
  detalhesDaPessoa,
  ehBuscaValida,
  proximoIndice,
  rotuloDaPessoa,
  SEM_OPCAO_ATIVA,
} from '../lib/vinculo';

const TECLAS_DA_LISTA = ['ArrowDown', 'ArrowUp'];

/**
 * @param {{
 *   conversaId: string,
 *   aberto: boolean,
 *   onAbertoChange: (aberto: boolean) => void,
 * }} props
 */
export function VincularPessoaDialog({ conversaId, aberto, onAbertoChange }) {
  const vinculo = useVincularPessoa(conversaId);

  function aoMudarAberto(proximo) {
    // Não fecha no meio do vínculo: a confirmação só volta ao usuário quando a API responde.
    if (!proximo && vinculo.isPending) {
      return;
    }

    if (!proximo) {
      vinculo.reset();
    }

    onAbertoChange(proximo);
  }

  return (
    <Dialog open={aberto} onOpenChange={aoMudarAberto}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{T.vincularTitulo}</DialogTitle>
          <DialogDescription>{T.vincularDescricao}</DialogDescription>
        </DialogHeader>
        <ConteudoDoVinculo
          conversaId={conversaId}
          onCancelar={() => aoMudarAberto(false)}
          onConcluido={() => {
            vinculo.reset();
            onAbertoChange(false);
          }}
          vinculo={vinculo}
        />
      </DialogContent>
    </Dialog>
  );
}

/**
 * Busca, lista e confirmação. Fica dentro do `DialogContent`, então é desmontado ao fechar: a
 * busca e a escolha começam do zero na próxima abertura.
 */
function ConteudoDoVinculo({ conversaId, vinculo, onCancelar, onConcluido }) {
  const idBase = useId();
  const idDaLista = `${idBase}-pessoas`;
  const [texto, setTexto] = useState('');
  const [busca, setBusca] = useState('');
  const [ativo, setAtivo] = useState(SEM_OPCAO_ATIVA);
  const [escolhida, setEscolhida] = useState(null);
  const consulta = usePessoasParaVinculo(conversaId, busca);
  const itens = consulta.data?.itens ?? [];
  const indiceAtivo = ativo < itens.length ? ativo : SEM_OPCAO_ATIVA;
  const buscarComAtraso = useDebouncedCallback((valor) => {
    setBusca(valor.trim());
    setAtivo(SEM_OPCAO_ATIVA);
  }, BUSCA_DE_PESSOA.ESPERA_MS);
  const pendente = vinculo.isPending;

  const idDaOpcao = (indice) => `${idBase}-opcao-${indice}`;

  function aoMudarTexto(evento) {
    setTexto(evento.target.value);
    setEscolhida(null);
    buscarComAtraso(evento.target.value);
  }

  function escolher(pessoa) {
    setEscolhida(pessoa);
  }

  function aoTeclar(evento) {
    if (evento.nativeEvent.isComposing) {
      return;
    }

    if (evento.key === 'Enter' && indiceAtivo !== SEM_OPCAO_ATIVA) {
      evento.preventDefault();
      escolher(itens[indiceAtivo]);

      return;
    }

    if (TECLAS_DA_LISTA.includes(evento.key)) {
      evento.preventDefault();
      setAtivo(proximoIndice({ atual: indiceAtivo, total: itens.length, tecla: evento.key }));
    }
  }

  function confirmar() {
    if (!escolhida || pendente) {
      return;
    }

    vinculo.mutate(escolhida.pessoaId, { onSuccess: onConcluido });
  }

  let situacao = null;

  if (!ehBuscaValida(texto)) {
    situacao = T.buscarPessoaAjuda;
  } else if (consulta.isFetching) {
    situacao = T.buscandoPessoas;
  } else if (consulta.data && itens.length === 0) {
    situacao = T.nenhumaPessoa;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-2">
        <Input
          aria-activedescendant={
            indiceAtivo === SEM_OPCAO_ATIVA ? undefined : idDaOpcao(indiceAtivo)
          }
          aria-autocomplete="list"
          aria-controls={idDaLista}
          aria-expanded="true"
          aria-label={T.buscarPessoa}
          autoComplete="off"
          onChange={aoMudarTexto}
          onKeyDown={aoTeclar}
          placeholder={T.buscarPessoa}
          role="combobox"
          size="sm"
          startIcon={Search}
          type="search"
          value={texto}
        />
        <p aria-live="polite" className="text-xs text-muted-foreground" role="status">
          {situacao}
        </p>
      </div>

      {consulta.error && <ApiErrorAlert error={consulta.error} title={T.erroBusca} />}

      <Recolhivel aberto={itens.length > 0} className="-mt-3">
        <div className="pt-3">
          <ul
            aria-label={T.pessoasEncontradas}
            className="grid max-h-64 gap-1 overflow-y-auto rounded-lg border border-border p-1"
            id={idDaLista}
            role="listbox"
          >
            {itens.map((pessoa, indice) => {
              const ativa = indice === indiceAtivo;
              const selecionada = escolhida?.pessoaId === pessoa.pessoaId;
              const detalhes = detalhesDaPessoa(pessoa);

              return (
                <li
                  aria-selected={selecionada}
                  className={cn(
                    'min-w-0 flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm transition-[background-color,box-shadow] duration-(--motion-duration-fast)',
                    ativa && 'bg-accent text-accent-foreground',
                    selecionada && 'ring-1 ring-primary',
                  )}
                  id={idDaOpcao(indice)}
                  key={pessoa.pessoaId}
                  onClick={() => escolher(pessoa)}
                  onMouseDown={(evento) => evento.preventDefault()}
                  role="option"
                >
                  <span className="grid min-w-0 gap-0.5">
                    <TextoCortado className="truncate font-medium">
                      {rotuloDaPessoa(pessoa)}
                    </TextoCortado>
                    {detalhes && (
                      <TextoCortado className="truncate text-xs text-muted-foreground">
                        {detalhes}
                      </TextoCortado>
                    )}
                  </span>
                  {pessoa.situacao === 'arquivada' && (
                    <Badge variant="warning">{T.pessoaArquivada}</Badge>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </Recolhivel>

      <Recolhivel aberto={Boolean(escolhida)} className="-mt-3">
        <div className="pt-3">
          {escolhida && (
            <p className="text-sm">
              <span className="text-muted-foreground">{T.pessoaEscolhida}: </span>
              <span className="font-medium">{rotuloDaPessoa(escolhida)}</span>
            </p>
          )}
        </div>
      </Recolhivel>

      {vinculo.error && <ApiErrorAlert error={vinculo.error} title={T.erroVinculo} />}

      <DialogFooter>
        <Button disabled={pendente} onClick={onCancelar} type="button" variant="outline">
          {T.cancelar}
        </Button>
        <Button
          disabled={!escolhida || pendente}
          loading={pendente}
          loadingText={T.vinculando}
          onClick={confirmar}
          type="button"
        >
          {T.confirmarVinculo}
        </Button>
      </DialogFooter>
    </div>
  );
}
