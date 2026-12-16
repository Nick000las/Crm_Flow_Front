/**
 * @file Diálogo da nota interna (S2-G03, INB-06 e INB-07): o texto que só a equipe vê e, ao digitar
 * "@", a lista de colegas que veem a conversa. Quem for mencionado recebe um aviso no sino. A
 * nota nunca é enviada ao cliente e pode ser escrita com a janela de 24 h fechada.
 */
import { useId, useRef, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

import { useColegasParaMencao, useCriarNota } from '../hooks/use-notas';
import {
  filtrarColegas,
  inserirMencao,
  mencaoEmDigitacao,
  mencoesDoTexto,
  problemaNaNota,
} from '../lib/notas';
import { TEXTOS_NOTAS as T } from '../lib/notas-textos';
import { LIMITES_DAS_NOTAS } from '../respostas-rapidas-constants';

/** Montado só com o diálogo aberto: sempre abre limpo. */
function FormDaNota({ conversaId, onSalva, onSalvandoChange }) {
  const prefixo = useId();
  const campoRef = useRef(null);
  const [texto, setTexto] = useState('');
  const [cursor, setCursor] = useState(0);
  const [destaque, setDestaque] = useState(0);
  const [erroLocal, setErroLocal] = useState(null);
  const [fechadaEm, setFechadaEm] = useState(null);
  const colegas = useColegasParaMencao(conversaId, true);
  const criar = useCriarNota(conversaId);
  const lista = colegas.data ?? [];
  const mencao = mencaoEmDigitacao(texto, cursor);
  const sugeridos = mencao && fechadaEm !== texto ? filtrarColegas(lista, mencao.consulta) : [];
  const indice = Math.min(destaque, Math.max(sugeridos.length - 1, 0));
  const mencionados = lista.filter((colega) => mencoesDoTexto(texto, lista).includes(colega.id));
  const listaId = `${prefixo}-colegas`;
  const campoId = `${prefixo}-nota`;
  const erroId = `${prefixo}-erro`;
  const abertaALista = Boolean(mencao) && fechadaEm !== texto;

  function atualizar(evento) {
    setTexto(evento.target.value);
    setCursor(evento.target.selectionStart ?? evento.target.value.length);
    setErroLocal(null);
    setDestaque(0);

    if (criar.error) {
      criar.reset();
    }
  }

  function escolher(colega) {
    const novo = inserirMencao(texto, mencao, cursor, colega);

    setTexto(novo.texto);
    setCursor(novo.cursor);
    setDestaque(0);

    // O cursor só pode ser posto depois que o React escreve o novo texto no campo.
    requestAnimationFrame(() => {
      campoRef.current?.focus();
      campoRef.current?.setSelectionRange(novo.cursor, novo.cursor);
    });
  }

  function aoTeclar(evento) {
    if (!abertaALista || sugeridos.length === 0 || evento.nativeEvent?.isComposing) {
      return;
    }

    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();

      setDestaque(
        (indice + (evento.key === 'ArrowDown' ? 1 : -1) + sugeridos.length) % sugeridos.length,
      );
    } else if (evento.key === 'Enter' || evento.key === 'Tab') {
      evento.preventDefault();
      escolher(sugeridos[indice]);
    } else if (evento.key === 'Escape') {
      // Fecha só a lista; o diálogo continua aberto.
      evento.preventDefault();
      evento.stopPropagation();
      setFechadaEm(texto);
    }
  }

  function enviar(evento) {
    evento.preventDefault();

    const problema = problemaNaNota(texto);

    if (problema) {
      setErroLocal(problema);

      return;
    }

    onSalvandoChange(true);

    criar.mutate(
      { texto: texto.trim(), mencoes: mencoesDoTexto(texto, lista) },
      {
        onSuccess: () => {
          onSalvandoChange(false);
          onSalva();
        },
        onError: () => onSalvandoChange(false),
      },
    );
  }

  return (
    <Form className="grid gap-3" noValidate onSubmit={enviar}>
      {criar.error && <ApiErrorAlert error={criar.error} title={T.erroSalvar} />}

      <div className="grid gap-1.5">
        <Label htmlFor={campoId}>{T.campo}</Label>
        <Textarea
          ref={campoRef}
          aria-autocomplete="list"
          aria-controls={abertaALista && sugeridos.length > 0 ? listaId : undefined}
          aria-describedby={erroLocal ? erroId : `${prefixo}-ajuda`}
          aria-expanded={abertaALista && sugeridos.length > 0}
          aria-invalid={erroLocal ? true : undefined}
          autoFocus
          className="h-32"
          id={campoId}
          maxLength={LIMITES_DAS_NOTAS.TEXTO_MAXIMO}
          onChange={atualizar}
          onClick={(evento) => setCursor(evento.target.selectionStart ?? 0)}
          onKeyDown={aoTeclar}
          onKeyUp={(evento) => {
            if (!['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(evento.key)) {
              setCursor(evento.target.selectionStart ?? 0);
            }
          }}
          placeholder={T.placeholder}
          role="combobox"
          value={texto}
        />
        <FieldError id={erroId} message={erroLocal} />

        {abertaALista && (
          <div className="overflow-hidden rounded-lg border border-border bg-popover shadow-sm">
            {colegas.isPending && (
              <p className="px-3 py-2 text-xs text-muted-foreground" role="status">
                {T.carregandoColegas}
              </p>
            )}
            {colegas.error && (
              <p className="px-3 py-2 text-xs text-destructive" role="alert">
                {T.erroColegas}
              </p>
            )}
            {colegas.data && lista.length === 0 && (
              <p className="px-3 py-2 text-xs text-muted-foreground" role="status">
                {T.semColegas}
              </p>
            )}
            {lista.length > 0 && sugeridos.length === 0 && (
              <p className="px-3 py-2 text-xs text-muted-foreground" role="status">
                {T.nenhumColega}
              </p>
            )}
            {sugeridos.length > 0 && (
              <ul
                aria-label={T.listaDeColegas}
                className="grid max-h-40 overflow-y-auto py-1"
                id={listaId}
                role="listbox"
              >
                {sugeridos.map((colega, posicao) => (
                  <li
                    key={colega.id}
                    aria-selected={posicao === indice}
                    className={cn(
                      'cursor-pointer px-3 py-1.5 text-sm',
                      posicao === indice
                        ? 'bg-accent text-accent-foreground'
                        : 'hover:bg-accent/60',
                    )}
                    data-colega={colega.id}
                    onMouseDown={(evento) => {
                      evento.preventDefault();
                      escolher(colega);
                    }}
                    role="option"
                  >
                    @{colega.nome}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <p className="text-xs text-muted-foreground" id={`${prefixo}-ajuda`}>
          {mencionados.length > 0
            ? T.mencionando(mencionados.map((colega) => colega.nome))
            : T.ajudaMencao}{' '}
          <span className="tabular-nums">
            {T.contador(texto.length, LIMITES_DAS_NOTAS.TEXTO_MAXIMO)}
          </span>
        </p>
      </div>

      <DialogFooter>
        <DialogClose render={<Button disabled={criar.isPending} type="button" variant="outline" />}>
          {T.cancelar}
        </DialogClose>
        <Button loading={criar.isPending} loadingText={T.salvando} type="submit">
          {T.salvar}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   conversaId: string,
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   onSalva?: () => void,
 * }} props
 */
export function NotaInternaDialog({ conversaId, open, onOpenChange, onSalva = () => {} }) {
  const [salvando, setSalvando] = useState(false);

  return (
    <Dialog
      onOpenChange={(proximo) => {
        if (!salvando) {
          onOpenChange(proximo);
        }
      }}
      open={open}
    >
      <DialogContent className="sm:max-w-lg" showCloseButton={!salvando}>
        <DialogHeader>
          <DialogTitle>{T.titulo}</DialogTitle>
          <DialogDescription>{T.descricao}</DialogDescription>
        </DialogHeader>
        {open && (
          <FormDaNota
            conversaId={conversaId}
            onSalva={() => {
              onOpenChange(false);
              onSalva();
            }}
            onSalvandoChange={setSalvando}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
