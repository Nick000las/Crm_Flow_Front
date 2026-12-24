/**
 * @file Faixas do score editadas na própria tabela (no rascunho): rótulo, limites inclusivos
 * (vazio = sem limite) e cor. A chave da faixa salva não aparece nem muda — é ela que views e
 * filtros guardam.
 */
import { Plus, Trash2 } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { CorpoDaTabela } from '@/components/motion/corpo-da-tabela';
import { Surge } from '@/components/motion/surge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

import { SCORE } from '../../constants';
import { modeloDasFaixas } from '../../lib/modelos-de-tabela';
import { EM_CARTOES_PELO_CONTEINER as EM_CARTOES } from '../../lib/tabela-em-cartoes';
import { BotaoIcone } from '../botao-icone';

const INPUT_CLASS = 'w-full';
const CELULA_CURTA = cn('align-top', EM_CARTOES.celula, EM_CARTOES.comRotulo);
const NUMERO_CLASS = 'w-28 tabular-nums';
// Valor do seletor de cor quando o hex digitado ainda não é válido (ele não aceita outro formato).
const COR_DO_SELETOR = '#6b7280';
const HEX = /^#[0-9A-Fa-f]{6}$/;

/** As mensagens de uma faixa, numa linha só (o 400 aponta campo ou a faixa inteira). */
function ErrosDaFaixa({ id, erros }) {
  const mensagens = [...new Set(Object.values(erros ?? {}))];

  return (
    <Surge gap={0} visivel={mensagens.length > 0}>
      <FieldError className="pt-1" id={id} message={mensagens.join(' · ')} />
    </Surge>
  );
}

/**
 * Faixas do score editadas na própria tabela (no rascunho): rótulo, limites
 * inclusivos (vazio = sem limite) e cor. A chave da faixa salva não aparece
 * nem muda — é ela que views e filtros guardam.
 *
 * @param {{
 *   faixas: import('../../lib/score').FaixaNoForm[],
 *   erros: Record<string, Record<string, string>>,
 *   ocupado: boolean,
 *   podeEditar: boolean,
 *   onAlterar: (chaveLocal: string, parcial: Partial<import('../../lib/score').FaixaNoForm>) => void,
 *   onRemover: (chaveLocal: string) => void,
 *   onAdicionar: () => void,
 * }} props
 */
export function TabelaFaixas({
  faixas,
  erros,
  ocupado,
  podeEditar,
  onAlterar,
  onRemover,
  onAdicionar,
}) {
  const modelo = modeloDasFaixas(podeEditar);
  const travado = ocupado || !podeEditar;

  return (
    <div className="grid gap-2">
      <AlturaNaTroca chave={faixas.length}>
        <Card layout="plain" className="@container overflow-x-auto">
          <Table className={EM_CARTOES.tabela} modelo={modelo}>
            <TableColumnsHeader modelo={modelo} />
            <CorpoDaTabela id="faixas" ordem={faixas.map((faixa) => faixa.chaveLocal)}>
              {faixas.map((faixa, indice) => {
                const id = `score-faixa-${faixa.chaveLocal}`;
                const erroId = `${id}-erro`;
                const daFaixa = erros[faixa.chaveLocal];
                const nome = faixa.rotulo || `Faixa ${indice + 1}`;
                const comum = (campo) => ({
                  'aria-describedby': daFaixa ? erroId : undefined,
                  'aria-invalid': daFaixa?.[campo] || daFaixa?.item ? true : undefined,
                  disabled: travado,
                });

                return (
                  <TableRow
                    className={EM_CARTOES.linha}
                    data-item-animado={faixa.chaveLocal}
                    key={faixa.chaveLocal}
                  >
                    <TableCell className={cn('align-top', EM_CARTOES.celula, '@max-3xl:w-full')}>
                      <Input
                        {...comum('rotulo')}
                        aria-label={`Nome da faixa ${indice + 1}`}
                        className={INPUT_CLASS}
                        onChange={(event) =>
                          onAlterar(faixa.chaveLocal, { rotulo: event.target.value })
                        }
                        value={faixa.rotulo}
                      />
                      <ErrosDaFaixa erros={daFaixa} id={erroId} />
                    </TableCell>
                    <TableCell className={CELULA_CURTA}>
                      <span aria-hidden="true" className={EM_CARTOES.rotulo}>
                        De
                      </span>
                      <Input
                        {...comum('minimo')}
                        aria-label={`${nome}: de (vazio = sem limite)`}
                        className={NUMERO_CLASS}
                        inputMode="numeric"
                        onChange={(event) =>
                          onAlterar(faixa.chaveLocal, { minimo: event.target.value })
                        }
                        placeholder="sem limite"
                        value={faixa.minimo}
                      />
                    </TableCell>
                    <TableCell className={CELULA_CURTA}>
                      <span aria-hidden="true" className={EM_CARTOES.rotulo}>
                        Até
                      </span>
                      <Input
                        {...comum('maximo')}
                        aria-label={`${nome}: até (vazio = sem limite)`}
                        className={NUMERO_CLASS}
                        inputMode="numeric"
                        onChange={(event) =>
                          onAlterar(faixa.chaveLocal, { maximo: event.target.value })
                        }
                        placeholder="sem limite"
                        value={faixa.maximo}
                      />
                    </TableCell>
                    <TableCell className={cn('align-top', EM_CARTOES.celula)}>
                      <div className="flex items-center gap-2">
                        <Input
                          aria-label={`${nome}: escolher cor`}
                          className="size-9 shrink-0 cursor-pointer p-0.5"
                          disabled={travado}
                          onChange={(event) =>
                            onAlterar(faixa.chaveLocal, { cor: event.target.value.toUpperCase() })
                          }
                          type="color"
                          value={HEX.test(faixa.cor) ? faixa.cor.toLowerCase() : COR_DO_SELETOR}
                        />
                        <Input
                          {...comum('cor')}
                          aria-label={`${nome}: cor (#RRGGBB)`}
                          className="w-24 uppercase"
                          maxLength={7}
                          onChange={(event) =>
                            onAlterar(faixa.chaveLocal, { cor: event.target.value.trim() })
                          }
                          value={faixa.cor}
                        />
                      </div>
                    </TableCell>
                    {podeEditar && (
                      <TableCell
                        className={cn(
                          'text-right align-top',
                          EM_CARTOES.celula,
                          '@max-3xl:ml-auto',
                        )}
                      >
                        {/* A altura dos campos, para a lixeira ficar no meio deles mesmo com erro embaixo. */}
                        <div className="flex h-9 items-center justify-end pointer-coarse:h-11">
                          <BotaoIcone
                            disabled={travado || faixas.length === 1}
                            icone={Trash2}
                            onClick={() => onRemover(faixa.chaveLocal)}
                            rotulo={`Remover faixa ${nome}`}
                          />
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </CorpoDaTabela>
          </Table>
        </Card>
      </AlturaNaTroca>

      {podeEditar && (
        <div>
          <Button
            disabled={travado || faixas.length >= SCORE.MAX_FAIXAS}
            onClick={onAdicionar}
            size="sm"
            type="button"
            variant="outline"
          >
            <Plus aria-hidden="true" />
            Nova faixa
          </Button>
        </div>
      )}
    </div>
  );
}
