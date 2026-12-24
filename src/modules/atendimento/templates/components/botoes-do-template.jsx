/**
 * @file Editor dos botões do template: resposta rápida, link (fixo ou com final variável) e telefone.
 */
import { Plus, Trash2 } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { ItemRecolhivel, ListaRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { useChavesDaLista } from '@/components/motion/use-chaves-da-lista';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';

import { LIMITES_DO_TEMPLATE, OPCOES_DE_BOTAO, TIPOS_DE_BOTAO } from '../constants';
import { linkDinamico } from '../lib/templates';
import { TEXTOS_TEMPLATES as T } from '../lib/templates-textos';
import { CampoDoTemplate } from './campo-do-template';

const BOTAO_NOVO = Object.freeze({
  tipo: TIPOS_DE_BOTAO.RESPOSTA_RAPIDA,
  texto: '',
  url: '',
  telefone: '',
  exemplo: '',
});

export function BotoesDoTemplate({ botoes, onChange, erros }) {
  const alterar = (indice, mudanca) =>
    onChange(botoes.map((botao, i) => (i === indice ? { ...botao, ...mudanca } : botao)));

  const linhas = useChavesDaLista(botoes.length);

  return (
    <section className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="eyebrow">{T.botoesTitulo}</h3>
        <span className="text-xs text-muted-foreground tabular-nums">
          {botoes.length}/{LIMITES_DO_TEMPLATE.BOTOES}
        </span>
      </div>
      <FieldError message={erros.botoes} />
      <div className="-mb-3 empty:hidden">
        <ListaRecolhivel ids={linhas.chaves}>
          {botoes.map((botao, indice) => {
            const numero = indice + 1;

            return (
              <ItemRecolhivel key={linhas.chaves[indice]}>
                <div className="pb-3">
                  <div className="surface-subtle flex flex-col gap-2 p-3">
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto] sm:items-start">
                      <CampoDoTemplate label={T.tipoDoBotao(numero)}>
                        {(props) => (
                          <NativeSelect
                            {...props}
                            onChange={(e) => alterar(indice, { tipo: e.target.value })}
                            value={botao.tipo}
                          >
                            {OPCOES_DE_BOTAO.map((opcao) => (
                              <option key={opcao.valor} value={opcao.valor}>
                                {opcao.rotulo}
                              </option>
                            ))}
                          </NativeSelect>
                        )}
                      </CampoDoTemplate>
                      <CampoDoTemplate
                        erro={erros[`botoes.${indice}`]}
                        label={T.textoDoBotao(numero)}
                      >
                        {(props) => (
                          <Input
                            {...props}
                            maxLength={LIMITES_DO_TEMPLATE.BOTAO_TEXTO}
                            onChange={(e) => alterar(indice, { texto: e.target.value })}
                            value={botao.texto}
                          />
                        )}
                      </CampoDoTemplate>
                      <Button
                        aria-label={T.removerBotao(numero)}
                        className="justify-self-end sm:mt-6"
                        onClick={() => {
                          linhas.remover(indice);
                          onChange(botoes.filter((_, i) => i !== indice));
                        }}
                        size="icon-sm"
                        type="button"
                        variant="ghost"
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                    <Recolhivel aberto={botao.tipo === TIPOS_DE_BOTAO.URL} className="-mt-2">
                      <div className="pt-2">
                        <CampoDoTemplate ajuda={T.ajudaLink} label={T.linkDoBotao(numero)}>
                          {(props) => (
                            <Input
                              {...props}
                              inputMode="url"
                              onChange={(e) => alterar(indice, { url: e.target.value })}
                              placeholder="https://"
                              value={botao.url}
                            />
                          )}
                        </CampoDoTemplate>
                      </div>
                    </Recolhivel>
                    <Recolhivel
                      aberto={botao.tipo === TIPOS_DE_BOTAO.URL && linkDinamico(botao.url.trim())}
                      className="-mt-2"
                    >
                      <div className="pt-2">
                        <CampoDoTemplate label={T.exemploDoLink(numero)}>
                          {(props) => (
                            <Input
                              {...props}
                              inputMode="url"
                              onChange={(e) => alterar(indice, { exemplo: e.target.value })}
                              value={botao.exemplo}
                            />
                          )}
                        </CampoDoTemplate>
                      </div>
                    </Recolhivel>
                    <Recolhivel aberto={botao.tipo === TIPOS_DE_BOTAO.TELEFONE} className="-mt-2">
                      <div className="pt-2">
                        <CampoDoTemplate label={T.telefoneDoBotao(numero)}>
                          {(props) => (
                            <Input
                              {...props}
                              inputMode="tel"
                              onChange={(e) => alterar(indice, { telefone: e.target.value })}
                              placeholder="+5511999990000"
                              value={botao.telefone}
                            />
                          )}
                        </CampoDoTemplate>
                      </div>
                    </Recolhivel>
                  </div>
                </div>
              </ItemRecolhivel>
            );
          })}
        </ListaRecolhivel>
      </div>
      <Button
        className="justify-self-start"
        disabled={botoes.length >= LIMITES_DO_TEMPLATE.BOTOES}
        onClick={() => onChange([...botoes, { ...BOTAO_NOVO }])}
        size="sm"
        type="button"
        variant="outline"
      >
        <Plus aria-hidden="true" data-icon="inline-start" />
        {T.adicionarBotao}
      </Button>
    </section>
  );
}
