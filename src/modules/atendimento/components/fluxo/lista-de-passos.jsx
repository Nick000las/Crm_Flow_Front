/**
 * @file Lista dos passos do fluxo, com "Vai para" em cada saída: a alternativa por teclado (e no
 * celular) ao desenho.
 */
import { useState } from 'react';
import { Plus } from 'lucide-react';

import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/native-select';
import { cn } from '@/lib/utils';

import {
  destinoDaSaida,
  LIMITES_DO_FLUXO,
  nomeDoNo,
  resumoDoNo,
  saidasDoNo,
  TIPOS_DE_PASSO,
} from '../../lib/fluxo-da-rotina';
import { TEXTOS_FLUXO as T } from '../../lib/fluxo-da-rotina-textos';

/**
 * @param {{ grafo: object, erros: object, selecionado: string | null, ferramentas: object[],
 *   onSelecionar: (id: string) => void, onAdicionar: (tipo: string) => void,
 *   onConectar: (de: string, saida: string, para: string) => void }} props
 */
export function ListaDePassos({
  grafo,
  erros,
  selecionado,
  ferramentas,
  onSelecionar,
  onAdicionar,
  onConectar,
}) {
  const [tipo, setTipo] = useState(TIPOS_DE_PASSO[0]);
  const cheio = grafo.nos.length >= LIMITES_DO_FLUXO.nos;

  return (
    <Card as="section" aria-label={T.passos} className="overflow-hidden p-0" layout="plain">
      <div className="grid gap-1 border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">{T.passos}</h2>
        <p className="text-xs text-muted-foreground">{T.passosAjuda}</p>
      </div>
      <ListaQueAbre as="ol" className="divide-y divide-border" ordem={grafo.nos.map((no) => no.id)}>
        {grafo.nos.map((no) => {
          const nome = nomeDoNo(grafo, no.id);

          return (
            <ItemRecolhivel as="li" data-item-animado={no.id} data-passo={no.id} key={no.id}>
              <div
                className={cn(
                  'grid gap-2 px-4 py-3 transition-colors duration-(--motion-duration-fast)',
                  selecionado === no.id && 'bg-accent/50',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{nome}</p>
                    <p className="text-xs break-words text-muted-foreground">
                      {resumoDoNo(no, ferramentas)}
                    </p>
                  </div>
                  <Button
                    aria-pressed={selecionado === no.id}
                    onClick={() => onSelecionar(no.id)}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    {T.editarPasso(nome)}
                  </Button>
                </div>
                {erros[no.id]?.map((item) => (
                  <p className="text-xs text-destructive" key={`${item.codigo}-${item.mensagem}`}>
                    {item.mensagem}
                  </p>
                ))}
                {saidasDoNo(no).map((saida) => (
                  <div className="flex flex-wrap items-center gap-2" key={saida.id}>
                    <span aria-hidden="true" className="text-xs text-muted-foreground">
                      {T.saidaRotulo(saida.rotulo)}
                    </span>
                    <NativeSelect
                      aria-label={T.vaiPara(saida.rotulo, nome)}
                      onChange={(e) => onConectar(no.id, saida.id, e.target.value)}
                      size="sm"
                      value={destinoDaSaida(grafo, no.id, saida.id)}
                      wrapperClassName="min-w-44"
                    >
                      <option value="">{T.nenhumDestino}</option>
                      {grafo.nos
                        .filter((outro) => outro.id !== no.id && outro.tipo !== 'trigger')
                        .map((outro) => (
                          <option key={outro.id} value={outro.id}>
                            {nomeDoNo(grafo, outro.id)}
                          </option>
                        ))}
                    </NativeSelect>
                  </div>
                ))}
              </div>
            </ItemRecolhivel>
          );
        })}
      </ListaQueAbre>
      <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
        <NativeSelect
          aria-label={T.tipoNovo}
          onChange={(e) => setTipo(e.target.value)}
          size="sm"
          value={tipo}
          wrapperClassName="max-w-64"
        >
          {TIPOS_DE_PASSO.map((item) => (
            <option key={item} value={item}>
              {T.tipos[item]}
            </option>
          ))}
        </NativeSelect>
        <Button disabled={cheio} onClick={() => onAdicionar(tipo)} size="sm" type="button">
          <Plus aria-hidden="true" data-icon="inline-start" />
          {T.adicionarPasso}
        </Button>
        <Presenca visivel={cheio} deslocar={false}>
          <p className="text-xs text-muted-foreground">{T.limiteDePassos(LIMITES_DO_FLUXO.nos)}</p>
        </Presenca>
      </div>
    </Card>
  );
}
