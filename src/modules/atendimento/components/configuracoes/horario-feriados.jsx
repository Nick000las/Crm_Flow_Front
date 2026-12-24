/**
 * @file Lista de feriados do horário de atendimento (EQP-01): data, nome e repetir todo ano.
 */
import { useId } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { ErroQueAbre } from '@/components/horario-do-dia';
import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel, ListaRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useSalvarFeriados } from '../../hooks/use-horario';
import { useRascunhoEmLista } from '../../hooks/use-rascunho-em-lista';
import {
  feriadosEditaveis,
  feriadosParaGravar,
  novaLinha,
  validarFeriados,
} from '../../lib/horario';
import { TEXTOS_HORARIO as T } from '../../lib/horario-textos';
import { ErroDeGravacao } from './erro-de-gravacao';

function Feriado({ linha, numero, erro, limiteDoNome, disabled, idPrefixo, onAlterar, onRemover }) {
  const detalhe = <span className="sr-only">{T.doFeriado(numero)}</span>;
  const id = (campo) => `${idPrefixo}-${campo}-${linha.id}`;

  return (
    <ItemRecolhivel aria-label={T.feriado(numero)} as="li">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 border-b border-border px-5 py-2.5 @2xl:grid-cols-[10rem_minmax(0,1fr)_auto_auto]">
        <div className="min-w-0">
          <Label className="sr-only" htmlFor={id('data')}>
            {T.data}
            {detalhe}
          </Label>
          <Input
            aria-describedby={erro?.data ? id('erro-data') : undefined}
            aria-invalid={erro?.data ? true : undefined}
            className="px-2.5 tabular-nums"
            disabled={disabled}
            id={id('data')}
            onChange={(evento) => onAlterar({ data: evento.target.value })}
            type="date"
            value={linha.data}
          />
          <ErroQueAbre id={id('erro-data')} message={erro?.data} />
        </div>
        <div className="min-w-0 @max-2xl:col-span-2 @max-2xl:row-start-2">
          <Label className="sr-only" htmlFor={id('nome')}>
            {T.nome}
            {detalhe}
          </Label>
          <Input
            aria-describedby={erro?.nome ? id('erro-nome') : undefined}
            aria-invalid={erro?.nome ? true : undefined}
            disabled={disabled}
            id={id('nome')}
            maxLength={limiteDoNome}
            onChange={(evento) => onAlterar({ nome: evento.target.value })}
            placeholder={T.nomeExemplo}
            value={linha.nome}
          />
          <ErroQueAbre id={id('erro-nome')} message={erro?.nome} />
        </div>
        <div className="flex min-h-9 items-center gap-2 pointer-coarse:min-h-11 @max-2xl:col-span-2 @max-2xl:row-start-3">
          <Checkbox
            checked={linha.repetir}
            disabled={disabled}
            id={id('repetir')}
            onCheckedChange={(marcado) => onAlterar({ repetir: Boolean(marcado) })}
          />
          <Label className="gap-0 py-1 text-xs font-normal" htmlFor={id('repetir')}>
            {T.repetir}
            {detalhe}
          </Label>
        </div>
        <Button
          aria-label={T.removerFeriado(numero)}
          className="@max-2xl:col-start-2 @max-2xl:row-start-1"
          disabled={disabled}
          onClick={onRemover}
          size="icon"
          type="button"
          variant="ghost"
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
    </ItemRecolhivel>
  );
}

/**
 * @param {{
 *   inicial: import('../../api/horario.api').Feriado[],
 *   limite: number,
 *   limiteDoNome: number,
 *   onSalvo: (aviso: string) => void,
 * }} props
 */
export function HorarioFeriados({ inicial, limite, limiteDoNome, onSalvo }) {
  const idPrefixo = useId();
  const idAdicionar = `${idPrefixo}-adicionar`;
  const mutacao = useSalvarFeriados();
  const rascunho = useRascunhoEmLista({
    inicial,
    paraEditar: feriadosEditaveis,
    paraGravar: feriadosParaGravar,
    mutacao,
    parte: 'feriados',
    conferir,
    onSalvo: () => onSalvo(T.feriadosSalvos),
  });
  const linhas = rascunho.valor;
  const erros = rascunho.mostrarErros ? validarFeriados(linhas, limiteDoNome) : {};
  const salvando = mutacao.isPending;
  const noLimite = linhas.length >= limite;

  function alterar(proximas, idParaFocar) {
    onSalvo('');
    rascunho.alterar(proximas, idParaFocar);
  }

  function adicionar() {
    const linha = novaLinha({ data: '', nome: '', repetir: false });

    alterar([...linhas, linha], `${idPrefixo}-data-${linha.id}`);
  }

  function conferir(valor) {
    const encontrados = validarFeriados(valor, limiteDoNome);
    const primeiro = valor.find(({ id }) => encontrados[id]);

    if (primeiro) {
      const campo = encontrados[primeiro.id].data ? 'data' : 'nome';

      document.getElementById(`${idPrefixo}-${campo}-${primeiro.id}`)?.focus();
    }

    return !primeiro;
  }

  function handleSubmit(event) {
    event.preventDefault();
    rascunho.gravar();
  }

  return (
    <section aria-labelledby={`${idPrefixo}-titulo`} className="grid gap-3">
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold" id={`${idPrefixo}-titulo`}>
          {T.feriadosTitulo}
        </h3>
        <p className="text-sm text-muted-foreground">{T.feriadosDescricao}</p>
      </div>

      <Card className="@container overflow-hidden p-0" layout="plain">
        <Form className="grid" noValidate onSubmit={handleSubmit}>
          <ul>
            <ListaRecolhivel ids={linhas.map((linha) => linha.id)}>
              {linhas.map((linha, indice) => (
                <Feriado
                  disabled={salvando}
                  erro={erros[linha.id]}
                  idPrefixo={idPrefixo}
                  key={linha.id}
                  limiteDoNome={limiteDoNome}
                  linha={linha}
                  numero={indice + 1}
                  onAlterar={(mudanca) =>
                    alterar(
                      linhas.map((item) => (item.id === linha.id ? { ...item, ...mudanca } : item)),
                    )
                  }
                  onRemover={() =>
                    alterar(
                      linhas.filter((item) => item.id !== linha.id),
                      idAdicionar,
                    )
                  }
                />
              ))}
            </ListaRecolhivel>
          </ul>

          <div className="flex min-h-14 items-center justify-between gap-x-3 px-5 py-2.5">
            <Presenca
              as="p"
              className="text-sm text-muted-foreground"
              visivel={linhas.length === 0}
            >
              {T.semFeriados}
            </Presenca>
            <Presenca as="p" className="text-xs text-muted-foreground" visivel={noLimite}>
              {T.limiteDeFeriados(limite)}
            </Presenca>
            <Button
              className="ml-auto"
              disabled={salvando || noLimite}
              id={idAdicionar}
              onClick={adicionar}
              size="sm"
              type="button"
              variant="outline"
            >
              <Plus aria-hidden="true" data-icon="inline-start" />
              {T.adicionarFeriado}
            </Button>
          </div>

          <Recolhivel aberto={Boolean(mutacao.error)}>
            <ErroDeGravacao erro={mutacao.error} />
          </Recolhivel>
        </Form>
      </Card>
    </section>
  );
}
