/**
 * @file Editor da composição do item (S2-AJ02): componentes incluso, opcional (com preço adicional
 * em R$) e não incluso, com quantidade opcional e contador até o limite (30).
 */
import { Plus, Trash2 } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';

import { aplicarMascaraDeReais, componenteVazio, INCLUSOES } from '../../../lib/catalogo';
import { TEXTOS_CATALOGO as T } from '../../../lib/catalogo-textos';

/**
 * @param {{
 *   componentes: Array<{ chave: string, nome: string, inclusao: string, preco: string, quantidade: string }>,
 *   erros: Record<string, string>,
 *   limite: number,
 *   onChange: (componentes: object[]) => void,
 *   prefixo: string,
 * }} props
 */
export function CatalogoComposicao({ componentes, erros, limite, onChange, prefixo }) {
  const cheia = componentes.length >= limite;

  function alterar(chave, parte) {
    onChange(componentes.map((c) => (c.chave === chave ? { ...c, ...parte } : c)));
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{T.composicao.ajuda}</p>
        <span
          aria-live="polite"
          className={`text-xs tabular-nums ${cheia ? 'font-medium text-destructive' : 'text-muted-foreground'}`}
        >
          {T.composicao.contador(componentes.length, limite)}
        </span>
      </div>

      <VazioOuLista
        vazio={componentes.length === 0}
        aviso={
          <p className="surface-subtle p-3 text-xs text-muted-foreground">{T.composicao.vazio}</p>
        }
      >
        <ListaQueAbre className="-mb-2.5" ordem={componentes.map((c) => c.chave)}>
          {componentes.map((c, i) => {
            const n = i + 1;
            const id = `${prefixo}-comp-${c.chave}`;
            const opcional = c.inclusao === 'opcional';
            const erroNome = erros[`composicao.${i}.nome`];
            const erroPreco = erros[`composicao.${i}.preco`];
            const erroQuantidade = erros[`composicao.${i}.quantidade`];

            return (
              <ItemRecolhivel as="li" data-item-animado={c.chave} key={c.chave}>
                <div className="pb-2.5">
                  <div className="surface-subtle grid min-w-0 gap-2 p-3">
                    <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_9rem]">
                      <div className="grid min-w-0 gap-1">
                        <Input
                          aria-describedby={erroNome ? `${id}-nome-erro` : undefined}
                          aria-invalid={erroNome ? true : undefined}
                          aria-label={T.composicao.nome(n)}
                          autoComplete="off"
                          maxLength={80}
                          onChange={(e) => alterar(c.chave, { nome: e.target.value })}
                          placeholder="Nome do componente"
                          value={c.nome}
                        />
                        <FieldError id={`${id}-nome-erro`} message={erroNome} />
                      </div>
                      <NativeSelect
                        aria-label={T.composicao.inclusao(n)}
                        onChange={(e) => alterar(c.chave, { inclusao: e.target.value })}
                        value={c.inclusao}
                      >
                        {INCLUSOES.map((valor) => (
                          <option key={valor} value={valor}>
                            {T.composicao[valor]}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>

                    <div className="flex min-w-0 flex-wrap items-start gap-2">
                      <Presenca className="grid w-36 gap-1" deslocar={false} visivel={opcional}>
                        <Input
                          aria-describedby={erroPreco ? `${id}-preco-erro` : undefined}
                          aria-invalid={erroPreco ? true : undefined}
                          aria-label={T.composicao.preco(n)}
                          inputMode="numeric"
                          onChange={(e) =>
                            alterar(c.chave, {
                              preco: aplicarMascaraDeReais(e.target.value, c.preco),
                            })
                          }
                          placeholder="+ R$ 0,00"
                          value={c.preco}
                        />
                      </Presenca>
                      <div className="grid w-28 gap-1">
                        <Input
                          aria-describedby={erroQuantidade ? `${id}-qtd-erro` : undefined}
                          aria-invalid={erroQuantidade ? true : undefined}
                          aria-label={T.composicao.quantidade(n)}
                          inputMode="numeric"
                          onChange={(e) =>
                            alterar(c.chave, { quantidade: e.target.value.replace(/\D/g, '') })
                          }
                          placeholder="Qtd. (opcional)"
                          value={c.quantidade}
                        />
                      </div>
                      <Button
                        aria-label={T.composicao.remover(n)}
                        className="ml-auto"
                        onClick={() => onChange(componentes.filter((x) => x.chave !== c.chave))}
                        size="icon-sm"
                        type="button"
                        variant="ghost"
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                    <FieldError id={`${id}-preco-erro`} message={erroPreco} />
                    <FieldError id={`${id}-qtd-erro`} message={erroQuantidade} />
                  </div>
                </div>
              </ItemRecolhivel>
            );
          })}
        </ListaQueAbre>
      </VazioOuLista>

      <FieldError message={erros.composicao} />
      <div>
        <Button
          disabled={cheia}
          onClick={() => onChange([...componentes, componenteVazio()])}
          size="sm"
          type="button"
          variant="outline"
        >
          <Plus aria-hidden="true" />
          {T.composicao.adicionar}
        </Button>
        <Recolhivel aberto={cheia}>
          <p className="pt-1.5 text-xs text-muted-foreground">{T.composicao.limite(limite)}</p>
        </Recolhivel>
      </div>
    </div>
  );
}
