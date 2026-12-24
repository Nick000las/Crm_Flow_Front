/**
 * @file As faixas da pontuação (S2-E06): nome, a partir de quantos pontos e cor, de 2 a 5. A cor
 * mostrada ao lado é só um marcador (o nome da faixa sempre aparece junto). A primeira faixa
 * começa em 0 e não sai.
 */
import { Plus, Trash2 } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { SelectSimples } from '@/modules/crm/components/select-simples';
import { classeDoMarcador, CORES_DA_FAIXA } from '@/modules/crm/lib/pontuacao';

import {
  comFaixaNova,
  idDoCampoDePontuacao,
  LIMITES_DA_PONTUACAO,
  semFaixa,
} from '../../lib/pontuacao';
import { TEXTOS_PONTUACAO_CONFIG as T } from '../../lib/pontuacao-textos';

const OPCOES_DE_COR = CORES_DA_FAIXA.map((cor) => ({ valor: cor.valor, rotulo: cor.rotulo }));

/**
 * @param {{
 *   faixas: ReturnType<typeof import('../../lib/pontuacao').formularioDaRegra>['faixas'],
 *   erros: Record<string, string>,
 *   desabilitado: boolean,
 *   onChange: (faixas: object[]) => void,
 * }} props
 */
export function PontuacaoFaixas({ faixas, erros, desabilitado, onChange }) {
  const mudar = (indice, mudanca) =>
    onChange(
      faixas.map((faixa, posicao) => (posicao === indice ? { ...faixa, ...mudanca } : faixa)),
    );
  const cheio = faixas.length >= LIMITES_DA_PONTUACAO.faixasMaximo;

  return (
    <Card className="grid gap-4 p-5" layout="plain">
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold">{T.faixas.titulo}</h3>
        <p className="text-sm text-muted-foreground">{T.faixas.ajuda}</p>
      </div>
      <FieldError id="pontuacao-faixas-erro" message={erros.faixas} />

      <div>
        <ListaQueAbre className="divide-y divide-border" ordem={faixas.map((faixa) => faixa.chave)}>
          {faixas.map((faixa, indice) => {
            const idRotulo = idDoCampoDePontuacao(`faixas.${indice}.rotulo`);
            const idMinimo = idDoCampoDePontuacao(`faixas.${indice}.minimo`);
            const erroRotulo = erros[`faixas.${indice}.rotulo`];
            const erroMinimo = erros[`faixas.${indice}.minimo`];

            return (
              <ItemRecolhivel
                as="li"
                data-faixa={faixa.chave}
                data-item-animado={faixa.chave}
                key={faixa.chave}
              >
                <div className="grid min-w-0 gap-3 py-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_2rem] sm:items-start">
                  <div className="grid gap-1.5">
                    <Label htmlFor={idRotulo}>
                      <span
                        aria-hidden="true"
                        className={cn('size-2 shrink-0', classeDoMarcador(faixa.cor))}
                      />
                      {T.faixas.rotulo}
                    </Label>
                    <Input
                      aria-describedby={erroRotulo ? `${idRotulo}-erro` : undefined}
                      aria-invalid={erroRotulo ? true : undefined}
                      disabled={desabilitado}
                      id={idRotulo}
                      maxLength={LIMITES_DA_PONTUACAO.rotuloMaximo + 10}
                      onChange={(event) => mudar(indice, { rotulo: event.target.value })}
                      type="text"
                      value={faixa.rotulo}
                    />
                    <FieldError id={`${idRotulo}-erro`} message={erroRotulo} />
                  </div>

                  <div className="grid gap-1.5">
                    <Label htmlFor={idMinimo}>{T.faixas.minimo}</Label>
                    <Input
                      aria-describedby={[
                        indice === 0 && `${idMinimo}-ajuda`,
                        erroMinimo && `${idMinimo}-erro`,
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      aria-invalid={erroMinimo ? true : undefined}
                      className="w-24 tabular-nums"
                      disabled={desabilitado || indice === 0}
                      id={idMinimo}
                      inputMode="numeric"
                      onChange={(event) => mudar(indice, { minimo: event.target.value })}
                      type="text"
                      value={faixa.minimo}
                    />
                    {indice === 0 && (
                      <p className="text-xs text-muted-foreground" id={`${idMinimo}-ajuda`}>
                        {T.faixas.primeira}
                      </p>
                    )}
                    <FieldError id={`${idMinimo}-erro`} message={erroMinimo} />
                  </div>

                  <div className="grid gap-1.5">
                    <Label htmlFor={`pontuacao-faixas-${indice}-cor`}>{T.faixas.cor}</Label>
                    <SelectSimples
                      disabled={desabilitado}
                      id={`pontuacao-faixas-${indice}-cor`}
                      onChange={(valor) => mudar(indice, { cor: valor || faixa.cor })}
                      opcoes={OPCOES_DE_COR}
                      value={faixa.cor}
                    />
                  </div>

                  <Presenca
                    className="sm:mt-6"
                    deslocar={false}
                    visivel={
                      indice > 0 &&
                      !desabilitado &&
                      faixas.length > LIMITES_DA_PONTUACAO.faixasMinimo
                    }
                  >
                    <Button
                      aria-label={T.faixas.remover(faixa.rotulo)}
                      className="w-fit"
                      onClick={() => onChange(semFaixa(faixas, indice))}
                      size="icon-sm"
                      type="button"
                      variant="ghost"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </Presenca>
                </div>
              </ItemRecolhivel>
            );
          })}
        </ListaQueAbre>

        <Recolhivel aberto={!desabilitado && !cheio}>
          <Button
            className="w-fit"
            onClick={() => onChange(comFaixaNova(faixas))}
            size="sm"
            type="button"
            variant="outline"
          >
            <Plus aria-hidden="true" />
            {T.faixas.adicionar}
          </Button>
        </Recolhivel>
      </div>
    </Card>
  );
}
