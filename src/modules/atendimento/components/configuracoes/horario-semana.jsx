/**
 * @file Grade semanal do horário de atendimento (EQP-01): vários intervalos por dia, turno que
 * cruza a meia-noite e "24:00" até o fim do dia.
 */
import { useId } from 'react';

import { CartaoDosDias, HorarioDoDia } from '@/components/horario-do-dia';
import { Presenca } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form } from '@/components/ui/form';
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

/** Só o último intervalo pode ir até o fim do dia; o já marcado continua podendo voltar. */
function AteOFimDoDia({ linha, numero, dia, disabled, idPrefixo, onAlterar }) {
  const id = `${idPrefixo}-ate24-${linha.id}`;

  return (
    <div className="flex items-center gap-2">
      <Checkbox
        checked={linha.fim === FIM_DO_DIA}
        disabled={disabled}
        id={id}
        onCheckedChange={(marcado) => onAlterar({ fim: marcado ? FIM_DO_DIA : '' })}
      />
      <Label className="gap-0 py-1 text-xs font-normal" htmlFor={id}>
        {T.ate24}
        <span className="sr-only">{T.doIntervalo(numero, NOMES_DOS_DIAS[dia])}</span>
      </Label>
    </div>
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

  function trocarDia(dia, linhas, idParaFocar) {
    onSalvo('');

    rascunho.alterar(
      dias.map((atual, indice) => (indice === dia ? linhas : atual)),
      idParaFocar,
    );
  }

  const alterarLinha = (dia, id, mudanca) =>
    trocarDia(
      dia,
      dias[dia].map((linha) => (linha.id === id ? { ...linha, ...mudanca } : linha)),
    );

  function adicionar(dia) {
    const linha = novaLinha(dias[dia].length === 0 ? PRIMEIRO_INTERVALO : { inicio: '', fim: '' });

    trocarDia(dia, [...dias[dia], linha], `${idPrefixo}-inicio-${linha.id}`);
  }

  /** Repete os intervalos deste dia nos escolhidos; o dono confere e salva. */
  function copiar(origem, destinos) {
    onSalvo('');

    rascunho.alterar(
      dias.map((linhas, dia) =>
        dia === origem || !destinos.includes(dia)
          ? linhas
          : dias[origem].map(({ inicio, fim }) => novaLinha({ inicio, fim })),
      ),
    );
  }

  /** O "até 24:00" e a virada de dia acompanham o intervalo. */
  function extraDoIntervalo(dia, linha, indice) {
    const podeIrAteOFim = indice === dias[dia].length - 1 || linha.fim === FIM_DO_DIA;
    const cruza = cruzaMeiaNoite(linha);

    return (
      (podeIrAteOFim || cruza) && (
        <>
          {podeIrAteOFim && (
            <AteOFimDoDia
              dia={dia}
              disabled={salvando}
              idPrefixo={idPrefixo}
              linha={linha}
              numero={indice + 1}
              onAlterar={(mudanca) => alterarLinha(dia, linha.id, mudanca)}
            />
          )}
          <Presenca as="span" deslocar={false} visivel={cruza}>
            {T.terminaNoDiaSeguinte(NOMES_DOS_DIAS[proximoDia(dia)])}
          </Presenca>
        </>
      )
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
              className="surface-subtle flex flex-wrap items-center justify-between gap-3 px-5 py-3"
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

        <Form noValidate onSubmit={handleSubmit}>
          <CartaoDosDias>
            {ORDEM_DOS_DIAS.map((dia) => {
              const linhas = dias[dia];
              const nome = NOMES_DOS_DIAS[dia];

              return (
                <HorarioDoDia
                  cauda={
                    linhas.length > 0 && extraDoIntervalo(dia, linhas.at(-1), linhas.length - 1)
                  }
                  dia={dia}
                  disabled={salvando}
                  key={dia}
                  limite={linhas.length >= limitePorDia ? T.limiteDeIntervalos(limitePorDia) : null}
                  nome={nome}
                  onAbrir={(aberto) =>
                    trocarDia(dia, aberto ? [novaLinha(PRIMEIRO_INTERVALO)] : [])
                  }
                  onAdicionar={() => adicionar(dia)}
                  onCopiar={(destinos) => copiar(dia, destinos)}
                  onMudar={(id, mudanca) => alterarLinha(dia, id, mudanca)}
                  onRemover={(id) =>
                    trocarDia(
                      dia,
                      linhas.filter((linha) => linha.id !== id),
                      `${idPrefixo}-adicionar-${dia}`,
                    )
                  }
                  prefixo={idPrefixo}
                  textos={{
                    fechado: vazia ? T.semHorarioNoDia : T.fechado,
                    adicionar: T.adicionarIntervalo,
                    inicio: (numero) => T.inicio + T.doIntervalo(numero, nome),
                    fim: (numero) => T.fim + T.doIntervalo(numero, nome),
                    remover: (numero) => T.removerIntervalo(numero, nome),
                  }}
                  turnos={linhas.map((linha, indice) => ({
                    ...linha,
                    erro: erros[linha.id],
                    extra: indice < linhas.length - 1 && extraDoIntervalo(dia, linha, indice),
                  }))}
                />
              );
            })}
            <Recolhivel aberto={Boolean(mutacao.error)}>
              <div className="pt-3">
                <ErroDeGravacao erro={mutacao.error} />
              </div>
            </Recolhivel>
          </CartaoDosDias>
        </Form>
      </div>
    </section>
  );
}
