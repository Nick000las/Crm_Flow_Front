/**
 * @file Lista de feriados do horário de atendimento (EQP-01): data, nome e repetir todo ano.
 */
import { useId } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { FieldError } from '@/components/field-error';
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
import { RodapeDoHorario } from './horario-rodape';

function Feriado({ linha, numero, erro, limiteDoNome, disabled, idPrefixo, onAlterar, onRemover }) {
  const detalhe = <span className="sr-only">{T.doFeriado(numero)}</span>;
  const id = (campo) => `${idPrefixo}-${campo}-${linha.id}`;

  return (
    <li aria-label={T.feriado(numero)} className="grid gap-2 px-4 py-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 sm:grid-cols-[11rem_minmax(0,1fr)_auto]">
        <div className="col-span-2 grid gap-1 sm:col-span-1">
          <Label className="gap-0 text-xs text-muted-foreground" htmlFor={id('data')}>
            {T.data}
            {detalhe}
          </Label>
          <Input
            aria-describedby={erro?.data ? id('erro-data') : undefined}
            aria-invalid={erro?.data ? true : undefined}
            className="tabular-nums"
            disabled={disabled}
            id={id('data')}
            onChange={(evento) => onAlterar({ data: evento.target.value })}
            type="date"
            value={linha.data}
          />
          <FieldError id={id('erro-data')} message={erro?.data} />
        </div>
        <div className="grid gap-1">
          <Label className="gap-0 text-xs text-muted-foreground" htmlFor={id('nome')}>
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
            value={linha.nome}
          />
          <FieldError id={id('erro-nome')} message={erro?.nome} />
        </div>
        <Button
          aria-label={T.removerFeriado(numero)}
          className="mt-5"
          disabled={disabled}
          onClick={onRemover}
          size="icon"
          type="button"
          variant="ghost"
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>

      <div className="flex min-h-6 items-center gap-2">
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
    </li>
  );
}

/**
 * @param {{
 *   inicial: import('../../api/horario.api').Feriado[],
 *   limite: number,
 *   limiteDoNome: number,
 *   onSujoChange: (sujo: boolean) => void,
 *   onSalvo: (aviso: string) => void,
 * }} props
 */
export function HorarioFeriados({ inicial, limite, limiteDoNome, onSujoChange, onSalvo }) {
  const idPrefixo = useId();
  const idAdicionar = `${idPrefixo}-adicionar`;
  const mutacao = useSalvarFeriados();
  const rascunho = useRascunhoEmLista({
    inicial,
    paraEditar: feriadosEditaveis,
    paraGravar: feriadosParaGravar,
    mutacao,
    parte: 'feriados',
    onSujoChange,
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

  function handleSubmit(event) {
    event.preventDefault();

    const encontrados = validarFeriados(linhas, limiteDoNome);
    const primeiro = linhas.find(({ id }) => encontrados[id]);

    if (primeiro) {
      const campo = encontrados[primeiro.id].data ? 'data' : 'nome';

      rascunho.setMostrarErros(true);
      document.getElementById(`${idPrefixo}-${campo}-${primeiro.id}`)?.focus();

      return;
    }

    rascunho.gravar();
  }

  return (
    <section aria-labelledby={`${idPrefixo}-titulo`} className="grid gap-3">
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold tracking-tight" id={`${idPrefixo}-titulo`}>
          {T.feriadosTitulo}
        </h3>
        <p className="text-sm text-muted-foreground">{T.feriadosDescricao}</p>
      </div>

      <Card className="overflow-hidden p-0" layout="plain">
        <Form className="grid" noValidate onSubmit={handleSubmit}>
          {linhas.length > 0 && (
            <ul className="divide-y divide-border border-b border-border">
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
            </ul>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            {linhas.length === 0 ? (
              <p className="text-sm text-muted-foreground">{T.semFeriados}</p>
            ) : noLimite ? (
              <p className="text-xs text-muted-foreground">{T.limiteDeFeriados(limite)}</p>
            ) : (
              <span />
            )}
            <Button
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

          <RodapeDoHorario
            erro={mutacao.error}
            onDescartar={rascunho.descartar}
            rotuloDescartar={T.descartarFeriados}
            rotuloSalvar={T.salvarFeriados}
            salvando={salvando}
            sujo={rascunho.sujo}
          />
        </Form>
      </Card>
    </section>
  );
}
