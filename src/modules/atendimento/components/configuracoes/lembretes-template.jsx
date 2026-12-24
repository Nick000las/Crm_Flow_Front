/**
 * @file Bloco de um template da Meta (confirmação, lembrete ou anamnese) na seção Lembretes: nome,
 * idioma, variáveis na ordem de {{1}}, {{2}}… e o texto sugerido para cadastrar na Meta.
 */
import { useId } from 'react';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { Link } from 'react-router-dom';

import { FieldError } from '@/components/field-error';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { ItemRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';

import { ROTAS_ATENDIMENTO } from '../../constants';
import {
  aplicarModeloSugerido,
  corpoSugeridoLegivel,
  moverVariavel,
  podeAdicionarVariavel,
  variaveisLivres,
} from '../../lib/lembretes';
import { TEXTOS_LEMBRETES } from '../../lib/lembretes-textos';

const T = TEXTOS_LEMBRETES.template;

/**
 * @param {{
 *   tipo: 'confirmacao' | 'lembrete' | 'anamnese',
 *   valor: { usar: boolean, nome: string, idioma: string, variaveis: string[], comBotoes: boolean },
 *   aceitas: readonly string[],
 *   sugerido: import('../../api/lembretes.api').TemplateSugerido | undefined,
 *   aprovados: { nome: string, idioma: string }[],  mensagens já aprovadas pela Meta
 *   erros: Record<string, string>,
 *   onChange: (proximo: object) => void,
 * }} props
 */
export function LembretesTemplate({ tipo, valor, aceitas, sugerido, aprovados, erros, onChange }) {
  const prefixo = useId();
  const id = (campo) => `${prefixo}-${campo}`;
  const livres = variaveisLivres(aceitas, valor.variaveis);
  const erroNome = erros[`template.${tipo}.nome`];
  const erroIdioma = erros[`template.${tipo}.idioma`];
  const erroVariaveis = erros[`template.${tipo}.variaveis`];
  const mudar = (parte) => onChange({ ...valor, ...parte });
  const chaveDe = (item) => `${item.nome}|${item.idioma}`;
  const escolhida = valor.nome ? chaveDe(valor) : '';
  const foraDaLista = escolhida && !aprovados.some((item) => chaveDe(item) === escolhida);

  return (
    <div className="@container min-w-0 border-t border-border pt-4" data-template={tipo}>
      <div className="flex items-start gap-3">
        <Switch
          aria-describedby={id('usar-ajuda')}
          aria-label={`${T.usar}: ${T.tipos[tipo].titulo}`}
          checked={valor.usar}
          onCheckedChange={(usar) => mudar({ usar })}
        />
        <div className="grid min-w-0 gap-0.5">
          <span aria-hidden="true" className="text-sm leading-tight font-medium">
            {T.usar}
          </span>
          <span className="text-xs text-muted-foreground" id={id('usar-ajuda')}>
            {T.tipos[tipo].descricao}
          </span>
        </div>
      </div>

      <Recolhivel aberto={valor.usar}>
        <div className="grid gap-4 pt-4 @2xl:grid-cols-2 @2xl:gap-6">
          {aprovados.length > 0 ? (
            <div className="grid min-w-0 content-start gap-1.5">
              <Label htmlFor={id('nome')}>{T.mensagem}</Label>
              <NativeSelect
                aria-describedby={erroNome ? id('nome-erro') : undefined}
                aria-invalid={erroNome ? true : undefined}
                id={id('nome')}
                onChange={(event) => {
                  const [nome = '', idioma = valor.idioma] = event.target.value
                    ? event.target.value.split('|')
                    : [];

                  mudar({ nome, idioma });
                }}
                value={escolhida}
              >
                <option value="">{T.escolhaMensagem}</option>
                {foraDaLista && <option value={escolhida}>{T.naoAprovada(valor.nome)}</option>}
                {aprovados.map((item) => (
                  <option key={chaveDe(item)} value={chaveDe(item)}>
                    {`${item.nome} (${item.idioma})`}
                  </option>
                ))}
              </NativeSelect>
              <FieldError id={id('nome-erro')} message={erroNome ?? erroIdioma} />
            </div>
          ) : (
            <div className="grid min-w-0 content-start gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
              <div className="grid min-w-0 content-start gap-1.5">
                <Label htmlFor={id('nome')}>{T.nome}</Label>
                <Input
                  aria-describedby={`${id('nome-ajuda')} ${erroNome ? id('nome-erro') : ''}`.trim()}
                  aria-invalid={erroNome ? true : undefined}
                  id={id('nome')}
                  onChange={(event) => mudar({ nome: event.target.value })}
                  placeholder={sugerido?.nome}
                  value={valor.nome}
                />
                <p className="text-xs text-muted-foreground" id={id('nome-ajuda')}>
                  {T.nomeAjuda}
                </p>
                <FieldError id={id('nome-erro')} message={erroNome} />
              </div>
              <div className="grid content-start gap-1.5">
                <Label htmlFor={id('idioma')}>{T.idioma}</Label>
                <Input
                  aria-describedby={`${id('idioma-ajuda')} ${erroIdioma ? id('idioma-erro') : ''}`.trim()}
                  aria-invalid={erroIdioma ? true : undefined}
                  id={id('idioma')}
                  onChange={(event) => mudar({ idioma: event.target.value })}
                  value={valor.idioma}
                />
                <p className="text-xs text-muted-foreground" id={id('idioma-ajuda')}>
                  {T.idiomaAjuda}
                </p>
                <FieldError id={id('idioma-erro')} message={erroIdioma} />
              </div>
            </div>
          )}

          <fieldset className="grid min-w-0 content-start gap-2">
            <legend className="mb-1.5 text-sm leading-none font-medium">{T.variaveis}</legend>
            <VazioOuLista
              aviso={<p className="text-xs text-muted-foreground">{T.variaveisVazio}</p>}
              vazio={valor.variaveis.length === 0}
            >
              <ListaQueAbre as="ol" className="-mb-1.5" ordem={valor.variaveis}>
                {valor.variaveis.map((nome, indice) => (
                  <ItemRecolhivel as="li" data-item-animado={nome} key={nome}>
                    <div className="pb-1.5">
                      <div className="flex min-w-0 items-center gap-2 rounded-md border border-border bg-card py-1 pr-1 pl-2.5">
                        <span className="text-xs font-medium tabular-nums text-muted-foreground">{`{{${indice + 1}}}`}</span>
                        <span className="min-w-0 flex-1 text-sm">
                          {T.variavelRotulo[nome] ?? nome}
                        </span>
                        <Button
                          aria-label={`${T.subir}: ${T.variavelRotulo[nome] ?? nome}`}
                          disabled={indice === 0}
                          onClick={() =>
                            mudar({ variaveis: moverVariavel(valor.variaveis, indice, -1) })
                          }
                          size="icon-sm"
                          type="button"
                          variant="ghost"
                        >
                          <ArrowUp aria-hidden="true" />
                        </Button>
                        <Button
                          aria-label={`${T.descer}: ${T.variavelRotulo[nome] ?? nome}`}
                          disabled={indice === valor.variaveis.length - 1}
                          onClick={() =>
                            mudar({ variaveis: moverVariavel(valor.variaveis, indice, 1) })
                          }
                          size="icon-sm"
                          type="button"
                          variant="ghost"
                        >
                          <ArrowDown aria-hidden="true" />
                        </Button>
                        <Button
                          aria-label={`${T.remover}: ${T.variavelRotulo[nome] ?? nome}`}
                          onClick={() =>
                            mudar({ variaveis: valor.variaveis.filter((item) => item !== nome) })
                          }
                          size="icon-sm"
                          type="button"
                          variant="ghost"
                        >
                          <X aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </ItemRecolhivel>
                ))}
              </ListaQueAbre>
            </VazioOuLista>
            {livres.length > 0 && podeAdicionarVariavel(valor.variaveis) && (
              <div className="flex flex-wrap items-center gap-2">
                <Label className="sr-only" htmlFor={id('adicionar')}>
                  {T.adicionar}
                </Label>
                <NativeSelect
                  id={id('adicionar')}
                  onChange={(event) => {
                    if (event.target.value) {
                      mudar({ variaveis: [...valor.variaveis, event.target.value] });
                    }
                  }}
                  value=""
                  wrapperClassName="max-w-60 flex-none"
                >
                  <option value="">{T.adicionar}</option>
                  {livres.map((nome) => (
                    <option key={nome} value={nome}>
                      {T.variavelRotulo[nome] ?? nome}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
            <FieldError id={id('variaveis-erro')} message={erroVariaveis} />
          </fieldset>

          {tipo === 'lembrete' && (
            <div className="flex items-start gap-3 @2xl:col-span-2">
              <Switch
                aria-describedby={id('botoes-ajuda')}
                aria-label={T.comBotoes}
                checked={valor.comBotoes}
                onCheckedChange={(comBotoes) => mudar({ comBotoes })}
              />
              <div className="grid gap-0.5">
                <span aria-hidden="true" className="text-sm leading-snug font-medium">
                  {T.comBotoes}
                </span>
                <span className="text-xs text-muted-foreground" id={id('botoes-ajuda')}>
                  {T.comBotoesAjuda}
                </span>
              </div>
            </div>
          )}
        </div>
      </Recolhivel>

      {sugerido && (
        <details className="mt-3">
          <summary className="w-fit cursor-pointer rounded-sm text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50">
            {T.sugerido}
          </summary>
          <div className="surface-subtle mt-2 grid gap-2.5 p-3.5">
            <p className="text-sm whitespace-pre-wrap" data-corpo-sugerido={tipo}>
              {corpoSugeridoLegivel(sugerido)}
            </p>
            <p className="text-xs text-muted-foreground">
              {`${sugerido.nome} · ${sugerido.idioma} · Utilidade`}
              {sugerido.botoes.length > 0 ? ` · Botões: ${sugerido.botoes.join(', ')}` : ''}
            </p>
            <p className="text-xs text-muted-foreground">{T.pendencia}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                nativeButton={false}
                render={<Link state={{ sugerido }} to={ROTAS_ATENDIMENTO.TEMPLATES} />}
                size="sm"
                variant="outline"
              >
                {T.criar}
              </Button>
              <Button
                onClick={() => onChange(aplicarModeloSugerido(valor, sugerido))}
                size="sm"
                type="button"
                variant="outline"
              >
                {T.preencher}
              </Button>
            </div>
          </div>
        </details>
      )}
    </div>
  );
}
