/**
 * @file Grade semanal do horário de atendimento (EQP-01): vários intervalos por dia, turno que
 * cruza a meia-noite e "24:00" até o fim do dia.
 */
import { useId } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { ItemRecolhivel, ListaRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useSalvarSemana } from '../../hooks/use-horario';
import { useRascunhoEmLista } from '../../hooks/use-rascunho-em-lista';
import {
  cruzaMeiaNoite,
  diasEditaveis,
  FIM_DO_DIA,
  NOMES_DOS_DIAS,
  novaLinha,
  ORDEM_DOS_DIAS,
  proximoDia,
  semanaParaGravar,
  validarSemana,
} from '../../lib/horario';
import { TEXTOS_HORARIO as T } from '../../lib/horario-textos';
import { ErroDeGravacao } from './erro-de-gravacao';

/** Primeiro intervalo de um dia nasce preenchido; os seguintes, em branco. */
const HORARIO_COMERCIAL = Object.freeze({ inicio: '09:00', fim: '18:00' });
const DIAS_UTEIS = Object.freeze([1, 2, 3, 4, 5]);
const PRIMEIRO_INTERVALO = Object.freeze({ inicio: '08:00', fim: '18:00' });

function Intervalo({
  linha,
  numero,
  dia,
  erro,
  disabled,
  ultimo,
  idPrefixo,
  onAlterar,
  onRemover,
}) {
  const nomeDoDia = NOMES_DOS_DIAS[dia];
  const detalhe = <span className="sr-only">{T.doIntervalo(numero, nomeDoDia)}</span>;
  const id = (campo) => `${idPrefixo}-${campo}-${linha.id}`;
  const ateOFim = linha.fim === FIM_DO_DIA;
  const descricao = erro ? id('erro') : undefined;

  return (
    <ItemRecolhivel as="li">
      <div className="grid gap-2 pb-3">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2 sm:grid-cols-[9rem_9rem_auto]">
          <div className="grid gap-1">
            <Label className="gap-0 text-xs text-muted-foreground" htmlFor={id('inicio')}>
              {T.inicio}
              {detalhe}
            </Label>
            <Input
              aria-describedby={descricao}
              aria-invalid={erro ? true : undefined}
              className="px-2 tabular-nums sm:px-3"
              disabled={disabled}
              id={id('inicio')}
              onChange={(evento) => onAlterar({ inicio: evento.target.value })}
              type="time"
              value={linha.inicio}
            />
          </div>
          <div className="grid gap-1">
            <Label className="gap-0 text-xs text-muted-foreground" htmlFor={id('fim')}>
              {T.fim}
              {detalhe}
            </Label>
            {/* O campo de hora do navegador não aceita 24:00: vira texto só de leitura. */}
            <Input
              aria-describedby={descricao}
              aria-invalid={erro ? true : undefined}
              className="px-2 tabular-nums sm:px-3"
              disabled={disabled}
              id={id('fim')}
              key={ateOFim ? 'texto' : 'hora'}
              onChange={(evento) => onAlterar({ fim: evento.target.value })}
              readOnly={ateOFim}
              type={ateOFim ? 'text' : 'time'}
              value={linha.fim}
            />
          </div>
          <Button
            aria-label={T.removerIntervalo(numero, nomeDoDia)}
            disabled={disabled}
            onClick={onRemover}
            size="icon"
            type="button"
            variant="ghost"
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 empty:hidden">
          {(ultimo || ateOFim) && (
            <div className="flex items-center gap-2">
              <Checkbox
                checked={ateOFim}
                disabled={disabled}
                id={id('ate24')}
                onCheckedChange={(marcado) => onAlterar({ fim: marcado ? FIM_DO_DIA : '' })}
              />
              <Label className="gap-0 py-1 text-xs font-normal" htmlFor={id('ate24')}>
                {T.ate24}
                {detalhe}
              </Label>
            </div>
          )}
          {cruzaMeiaNoite(linha) && (
            <p className="text-xs text-muted-foreground">
              {T.terminaNoDiaSeguinte(NOMES_DOS_DIAS[proximoDia(dia)])}
            </p>
          )}
        </div>

        <FieldError id={id('erro')} message={erro} />
      </div>
    </ItemRecolhivel>
  );
}

/**
 * @param {{
 *   inicial: import('../../api/horario.api').DiaDoHorario[],
 *   limitePorDia: number,
 *   onSalvo: (aviso: string) => void,
 * }} props
 */
export function HorarioSemana({ inicial, limitePorDia, onSalvo }) {
  const idPrefixo = useId();
  const mutacao = useSalvarSemana();
  const rascunho = useRascunhoEmLista({
    inicial,
    paraEditar: diasEditaveis,
    paraGravar: semanaParaGravar,
    mutacao,
    parte: 'semana',
    conferir,
    onSalvo: () => onSalvo(T.semanaSalva),
  });
  const dias = rascunho.valor;
  const erros = rascunho.mostrarErros ? validarSemana(dias) : {};
  const salvando = mutacao.isPending;
  const vazia = dias.every((linhas) => linhas.length === 0);
  const idAdicionar = (dia) => `${idPrefixo}-adicionar-${dia}`;

  function trocarDia(dia, linhas, idParaFocar) {
    onSalvo('');

    rascunho.alterar(
      dias.map((atual, indice) => (indice === dia ? linhas : atual)),
      idParaFocar,
    );
  }

  function adicionar(dia) {
    const linha = novaLinha(dias[dia].length === 0 ? PRIMEIRO_INTERVALO : { inicio: '', fim: '' });

    trocarDia(dia, [...dias[dia], linha], `${idPrefixo}-inicio-${linha.id}`);
  }

  /** Repete os intervalos deste dia nos outros seis; o dono confere e salva. */
  function copiarParaOsOutros(origem) {
    onSalvo('');

    rascunho.alterar(
      dias.map((linhas, dia) =>
        dia === origem ? linhas : dias[origem].map(({ inicio, fim }) => novaLinha({ inicio, fim })),
      ),
    );
  }

  /** Segunda a sexta, das 9h às 18h: preenche o rascunho, o dono confere e salva. */
  function usarComercial() {
    onSalvo('');

    rascunho.alterar(
      dias.map((linhas, dia) =>
        DIAS_UTEIS.includes(dia) ? [novaLinha(HORARIO_COMERCIAL)] : linhas,
      ),
    );
  }

  function conferir(valor) {
    const encontrados = validarSemana(valor);
    const primeiro = ORDEM_DOS_DIAS.flatMap((dia) => valor[dia]).find(({ id }) => encontrados[id]);

    if (primeiro) {
      document.getElementById(`${idPrefixo}-inicio-${primeiro.id}`)?.focus();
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
          {T.semanaTitulo}
        </h3>
        <p className="text-sm text-muted-foreground">{T.semanaDescricao}</p>
      </div>

      {/* Sem `gap` entre o aviso e o cartão: o espaço vai dentro do painel, para sumir junto. */}
      <div className="grid">
        <Recolhivel aberto={vazia}>
          <div className="pb-3">
            <div
              className="surface-subtle flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              data-sem-horario=""
            >
              <p className="max-w-prose text-sm text-muted-foreground">{T.semHorario}</p>
              <Button
                disabled={salvando}
                onClick={usarComercial}
                size="sm"
                type="button"
                variant="outline"
              >
                {T.usarComercial}
              </Button>
            </div>
          </div>
        </Recolhivel>

        <Card className="overflow-hidden p-0" layout="plain">
          <Form className="grid" noValidate onSubmit={handleSubmit}>
            <div className="divide-y divide-border">
              {ORDEM_DOS_DIAS.map((dia) => {
                const linhas = dias[dia];
                const noLimite = linhas.length >= limitePorDia;
                const idTitulo = `${idPrefixo}-dia-${dia}`;

                return (
                  <div
                    aria-labelledby={idTitulo}
                    className="grid gap-3 px-5 py-3.5 md:grid-cols-[10rem_minmax(0,1fr)] md:items-start"
                    key={dia}
                    role="group"
                  >
                    <h4 className="text-sm font-medium md:pt-1.5" id={idTitulo}>
                      {NOMES_DOS_DIAS[dia]}
                    </h4>
                    <div className="min-w-0">
                      <ul>
                        <ListaRecolhivel ids={linhas.map((linha) => linha.id)}>
                          {linhas.map((linha, indice) => (
                            <Intervalo
                              dia={dia}
                              disabled={salvando}
                              erro={erros[linha.id]}
                              idPrefixo={idPrefixo}
                              key={linha.id}
                              linha={linha}
                              numero={indice + 1}
                              ultimo={indice === linhas.length - 1}
                              onAlterar={(mudanca) =>
                                trocarDia(
                                  dia,
                                  linhas.map((item) =>
                                    item.id === linha.id ? { ...item, ...mudanca } : item,
                                  ),
                                )
                              }
                              onRemover={() =>
                                trocarDia(
                                  dia,
                                  linhas.filter((item) => item.id !== linha.id),
                                  idAdicionar(dia),
                                )
                              }
                            />
                          ))}
                        </ListaRecolhivel>
                      </ul>
                      <TrocaDeConteudo chave={linhas.length === 0 ? 'vazio' : 'com-horario'}>
                        {linhas.length === 0 ? (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm text-muted-foreground">
                              {vazia ? T.semHorarioNoDia : T.fechado}
                            </p>
                            <Button
                              disabled={salvando || noLimite}
                              id={idAdicionar(dia)}
                              onClick={() => adicionar(dia)}
                              size="sm"
                              type="button"
                              variant="outline"
                            >
                              <Plus aria-hidden="true" data-icon="inline-start" />
                              {T.adicionarIntervalo}
                              <span className="sr-only">{T.em(NOMES_DOS_DIAS[dia])}</span>
                            </Button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2.5">
                            <Button
                              disabled={salvando || noLimite}
                              id={idAdicionar(dia)}
                              onClick={() => adicionar(dia)}
                              size="sm"
                              type="button"
                              variant="outline"
                            >
                              <Plus aria-hidden="true" data-icon="inline-start" />
                              {T.adicionarIntervalo}
                              <span className="sr-only">{T.em(NOMES_DOS_DIAS[dia])}</span>
                            </Button>
                            <Button
                              disabled={salvando}
                              onClick={() => copiarParaOsOutros(dia)}
                              size="sm"
                              type="button"
                              variant="ghost"
                            >
                              <Copy aria-hidden="true" data-icon="inline-start" />
                              {T.copiar}
                              <span className="sr-only">{T.de(NOMES_DOS_DIAS[dia])}</span>
                            </Button>
                            {noLimite && (
                              <p className="text-xs text-muted-foreground">
                                {T.limiteDeIntervalos(limitePorDia)}
                              </p>
                            )}
                          </div>
                        )}
                      </TrocaDeConteudo>
                    </div>
                  </div>
                );
              })}
            </div>

            <ErroDeGravacao erro={mutacao.error} />
          </Form>
        </Card>
      </div>
    </section>
  );
}
