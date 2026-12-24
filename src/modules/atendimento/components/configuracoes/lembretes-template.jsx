/**
 * @file Bloco da mensagem aprovada pela Meta (confirmação, lembrete ou anamnese) na seção Lembretes: a
 * pessoa escolhe a mensagem e, se preciso, o que entra em cada lacuna do texto. Sem mensagem aprovada,
 * o caminho é criar com o texto sugerido. Nome, idioma e ordem à mão ficam em "Avançado".
 */
import { useId, useState } from 'react';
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
  aplicarMensagemAprovada,
  aplicarModeloSugerido,
  corpoSugeridoLegivel,
  mensagemEscolhida,
  moverVariavel,
  podeAdicionarVariavel,
  variaveisLivres,
} from '../../lib/lembretes';
import { TEXTOS_LEMBRETES } from '../../lib/lembretes-textos';
import { ESTADOS_DO_TEMPLATE } from '../../templates/constants';
import { LembretesLacunas } from './lembretes-lacunas';

const T = TEXTOS_LEMBRETES.template;

const chaveDe = (item) => `${item.nome}|${item.idioma}`;

/**
 * O texto sugerido e o que fazer com ele: criar (o caminho principal), ou esperar se já foi criado.
 *
 * @param {{
 *   tipo: string,
 *   sugerido: import('../../api/lembretes.api').TemplateSugerido,
 *   existente?: { estado: string },
 *   principal: boolean,
 * }} props `existente`: a mensagem com esse nome que ainda não foi aprovada
 */
function TextoSugerido({ tipo, sugerido, existente, principal }) {
  return (
    <div className="surface-subtle grid gap-2.5 p-3.5">
      <p className="text-sm whitespace-pre-wrap" data-corpo-sugerido={tipo}>
        {corpoSugeridoLegivel(sugerido)}
      </p>
      {sugerido.botoes.length > 0 && (
        <p className="text-xs text-muted-foreground">{`Botões: ${sugerido.botoes.join(', ')}`}</p>
      )}
      <p className="text-xs text-muted-foreground">
        {existente
          ? existente.estado === ESTADOS_DO_TEMPLATE.EM_APROVACAO
            ? T.sugeridoPendente
            : T.sugeridoParado
          : T.pendencia}
      </p>
      <Button
        className="w-fit"
        nativeButton={false}
        render={
          <Link state={existente ? undefined : { sugerido }} to={ROTAS_ATENDIMENTO.TEMPLATES} />
        }
        size="sm"
        variant={principal && !existente ? 'default' : 'outline'}
      >
        {existente ? T.verSituacao : T.criar}
      </Button>
    </div>
  );
}

/**
 * @param {{
 *   tipo: 'confirmacao' | 'lembrete' | 'anamnese',
 *   valor: { usar: boolean, nome: string, idioma: string, variaveis: string[], comBotoes: boolean },
 *   aceitas: readonly string[],
 *   sugerido: import('../../api/lembretes.api').TemplateSugerido | undefined,
 *   aprovados: import('../../templates/api/templates.api').Template[],
 *   mensagens: import('../../templates/api/templates.api').Template[],
 *   erros: Record<string, string>,
 *   onChange: (proximo: object) => void,
 * }} props `aprovados`: as que a Meta já aprovou; `mensagens`: todas, para a situação da sugerida
 */
export function LembretesTemplate({
  tipo,
  valor,
  aceitas,
  sugerido,
  aprovados,
  mensagens,
  erros,
  onChange,
}) {
  const prefixo = useId();
  const id = (campo) => `${prefixo}-${campo}`;
  const [avancado, setAvancado] = useState(false);
  const livres = variaveisLivres(aceitas, valor.variaveis);
  const erroNome = erros[`template.${tipo}.nome`];
  const erroIdioma = erros[`template.${tipo}.idioma`];
  const erroVariaveis = erros[`template.${tipo}.variaveis`];
  const mudar = (parte) => onChange({ ...valor, ...parte });
  // Fora da lista não há lacunas: some o lugar que ainda esperava uma escolha.
  const mudarManual = (parte) => mudar({ ...parte, variaveis: valor.variaveis.filter(Boolean) });
  const temAprovadas = aprovados.length > 0;
  const escolhida = valor.nome ? chaveDe(valor) : '';
  const mensagem = mensagemEscolhida(valor, aprovados);
  const sugeridoAprovado = sugerido && mensagemEscolhida(sugerido, aprovados);
  // O que está preenchido à mão, ou com erro, nunca fica escondido.
  const avancadoAberto =
    avancado ||
    Boolean(valor.nome && !mensagem) ||
    Boolean(erroIdioma || (!mensagem && valor.nome && (erroNome || erroVariaveis)));

  const escolher = (aprovada) =>
    onChange(aplicarMensagemAprovada(valor, aprovada, { sugerido, aceitas }));

  /** Ao ligar sem nada escolhido, a mensagem sugerida já aprovada entra sozinha. */
  function alternarUso(usar) {
    if (usar && !valor.nome && sugeridoAprovado) {
      onChange({
        ...aplicarMensagemAprovada(valor, sugeridoAprovado, { sugerido, aceitas }),
        usar,
      });
    } else {
      mudar({ usar });
    }
  }

  return (
    <div className="@container min-w-0 border-t border-border pt-4" data-template={tipo}>
      <div className="flex items-start gap-3">
        <Switch
          aria-describedby={id('usar-ajuda')}
          aria-label={`${T.usar}: ${T.tipos[tipo].titulo}`}
          checked={valor.usar}
          onCheckedChange={alternarUso}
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
        <div className="flex flex-col gap-4 pt-4">
          {temAprovadas && (
            <div className="grid gap-4 @2xl:grid-cols-2 @2xl:gap-6">
              <div className="grid min-w-0 content-start gap-1.5">
                <Label htmlFor={id('nome')}>{T.mensagem}</Label>
                <NativeSelect
                  aria-describedby={erroNome ? id('nome-erro') : undefined}
                  aria-invalid={erroNome ? true : undefined}
                  id={id('nome')}
                  onChange={(event) => {
                    const aprovada = aprovados.find((item) => chaveDe(item) === event.target.value);

                    if (aprovada) {
                      escolher(aprovada);
                    } else {
                      mudar({ nome: '', variaveis: [] });
                    }
                  }}
                  value={escolhida}
                >
                  <option value="">{T.escolhaMensagem}</option>
                  {escolhida && !mensagem && (
                    <option value={escolhida}>{T.naoAprovada(valor.nome)}</option>
                  )}
                  {aprovados.map((item) => (
                    <option key={chaveDe(item)} value={chaveDe(item)}>
                      {`${item.nome} (${item.idioma})`}
                    </option>
                  ))}
                </NativeSelect>
                <FieldError id={id('nome-erro')} message={erroNome} />
              </div>
              <Recolhivel aberto={Boolean(mensagem?.corpo)} className="-mt-4 min-w-0 @2xl:mt-0">
                <div className="pt-4 @2xl:pt-0">
                  <LembretesLacunas
                    aceitas={aceitas}
                    corpo={mensagem?.corpo ?? ''}
                    erro={erroVariaveis}
                    onChange={(variaveis) => mudar({ variaveis })}
                    variaveis={valor.variaveis}
                  />
                </div>
              </Recolhivel>
            </div>
          )}

          <Recolhivel aberto={!temAprovadas && !valor.nome} className="-mt-4">
            <div className="grid gap-1.5 pt-4">
              <p className="text-sm text-muted-foreground">{T.nenhumaAprovada}</p>
              <FieldError message={erroNome} />
            </div>
          </Recolhivel>

          {sugerido && (
            <Recolhivel aberto={!sugeridoAprovado && !mensagem} className="-mt-4">
              <div className="pt-4">
                <TextoSugerido
                  existente={mensagemEscolhida(sugerido, mensagens)}
                  principal={!valor.nome}
                  sugerido={sugerido}
                  tipo={tipo}
                />
              </div>
            </Recolhivel>
          )}

          <details
            onToggle={(event) => setAvancado(event.currentTarget.open)}
            open={avancadoAberto}
          >
            <summary className="w-fit cursor-pointer rounded-sm text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 pointer-coarse:min-h-11">
              {T.avancado}
            </summary>
            <div className="grid gap-4 pt-3">
              <p className="text-xs text-muted-foreground">{T.avancadoAjuda}</p>
              {sugerido && !sugeridoAprovado && (
                <Button
                  className="w-fit"
                  onClick={() => onChange(aplicarModeloSugerido(valor, sugerido))}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  {T.preencher}
                </Button>
              )}
              <div className="grid min-w-0 content-start gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
                <div className="grid min-w-0 content-start gap-1.5">
                  <Label htmlFor={id('nome-manual')}>{T.nome}</Label>
                  <Input
                    aria-describedby={`${id('nome-ajuda')} ${erroNome ? id('nome-manual-erro') : ''}`.trim()}
                    aria-invalid={erroNome ? true : undefined}
                    id={id('nome-manual')}
                    onChange={(event) => mudarManual({ nome: event.target.value })}
                    placeholder={sugerido?.nome}
                    value={valor.nome}
                  />
                  <p className="text-xs text-muted-foreground" id={id('nome-ajuda')}>
                    {T.nomeAjuda}
                  </p>
                  <FieldError id={id('nome-manual-erro')} message={erroNome} />
                </div>
                <div className="grid content-start gap-1.5">
                  <Label htmlFor={id('idioma')}>{T.idioma}</Label>
                  <Input
                    aria-describedby={`${id('idioma-ajuda')} ${erroIdioma ? id('idioma-erro') : ''}`.trim()}
                    aria-invalid={erroIdioma ? true : undefined}
                    id={id('idioma')}
                    onChange={(event) => mudarManual({ idioma: event.target.value })}
                    value={valor.idioma}
                  />
                  <p className="text-xs text-muted-foreground" id={id('idioma-ajuda')}>
                    {T.idiomaAjuda}
                  </p>
                  <FieldError id={id('idioma-erro')} message={erroIdioma} />
                </div>
              </div>
              {!mensagem?.corpo && (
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
                                  mudar({
                                    variaveis: valor.variaveis.filter((item) => item !== nome),
                                  })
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
              )}
              {tipo === 'lembrete' && (
                <div className="flex items-start gap-3">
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
          </details>
        </div>
      </Recolhivel>
    </div>
  );
}
