/**
 * @file Formulário do caso de teste do bot (S2-A16): título, conversa de entrada (cliente e bot),
 * o que se espera da resposta (conter, não conter, ferramentas, transbordo) e se o caso roda.
 * Valida antes de enviar (o back valida de novo) e mostra o erro do servidor no campo.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { movimentoReduzido } from '@/components/motion/animacao-tokens';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { useChavesDaLista } from '@/components/motion/use-chaves-da-lista';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

import {
  corpoDoCaso,
  definirRegraDaAcao,
  DIRECOES,
  errosDoCaso,
  LIMITES_DOS_TESTES,
  mensagemVazia,
  podeAdicionarMensagem,
  rascunhoDoCaso,
  rascunhoVazio,
  regraDaAcao,
  REGRAS_DA_ACAO,
  temErros,
  TRANSBORDO,
} from '../../lib/testes-do-bot';
import { TEXTOS_TESTES as T } from '../../lib/testes-do-bot-textos';

/** Uma lista fechada com a regra de cada ação do bot; abre sozinha se o teste já tem alguma. */
function RegrasDasAcoes({ id, ferramentas, rascunho, onChange }) {
  const [aberto] = useState(
    () => rascunho.ferramentasDeve.length + rascunho.ferramentasNaoDeve.length > 0,
  );

  return (
    <details className="surface-subtle min-w-0 px-4 py-3" open={aberto}>
      <summary className="w-fit cursor-pointer text-sm font-medium">{T.maisOpcoes}</summary>
      <p className="mt-2 text-xs text-muted-foreground">{T.acoesAjuda}</p>
      {ferramentas.length === 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">{T.semFerramentas}</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {ferramentas.map((item) => {
            const campo = `${id}-${item.nome}`;

            return (
              <li
                className="grid gap-1.5 py-2 sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-center"
                key={item.nome}
              >
                <Label className="min-w-0 leading-snug font-normal break-words" htmlFor={campo}>
                  {item.titulo || item.nome}
                </Label>
                <NativeSelect
                  id={campo}
                  onChange={(evento) =>
                    onChange(definirRegraDaAcao(rascunho, item.nome, evento.target.value))
                  }
                  size="sm"
                  value={regraDaAcao(rascunho, item.nome)}
                >
                  <option value={REGRAS_DA_ACAO.INDIFERENTE}>{T.acaoIndiferente}</option>
                  <option value={REGRAS_DA_ACAO.DEVE}>{T.acaoDeve}</option>
                  <option value={REGRAS_DA_ACAO.NAO}>{T.acaoNaoPode}</option>
                </NativeSelect>
              </li>
            );
          })}
        </ul>
      )}
    </details>
  );
}

/**
 * @param {{
 *   caso: import('../../api/testes-do-bot.api.js').CasoDeTeste | null,
 *   ferramentas: { nome: string, titulo?: string }[],
 *   salvando: boolean,
 *   erroDoServidor: { titulo?: string, geral?: string },
 *   onSalvar: (corpo: object) => void,
 *   onCancelar: () => void,
 * }} props
 */
export function FormularioDoCaso({
  caso,
  rascunhoInicial = null,
  ferramentas,
  salvando,
  erroDoServidor,
  onSalvar,
  onCancelar,
}) {
  const prefixo = useId();
  const [rascunho, setRascunho] = useState(() => {
    if (rascunhoInicial) {
      return rascunhoInicial;
    }

    return caso ? rascunhoDoCaso(caso) : rascunhoVazio();
  });
  const [tentou, setTentou] = useState(false);
  const cabecalho = useRef(null);
  const { chaves, remover } = useChavesDaLista(rascunho.mensagens.length);
  const erros = errosDoCaso(rascunho);
  const mostrar = tentou ? erros : {};
  const erroDoTitulo = mostrar.titulo ?? erroDoServidor.titulo;

  // Quem abriu pode estar no resultado ou no fim da lista: o formulário vem para a vista, com o foco.
  useEffect(() => {
    const titulo = cabecalho.current;

    titulo.focus({ preventScroll: true });

    titulo.scrollIntoView?.({
      block: 'nearest',
      behavior: movimentoReduzido() ? 'instant' : 'smooth',
    });
  }, []);

  function alterar(mudanca) {
    setRascunho((atual) => ({ ...atual, ...mudanca }));
  }

  function alterarMensagem(indice, mudanca) {
    alterar({
      mensagens: rascunho.mensagens.map((mensagem, i) =>
        i === indice ? { ...mensagem, ...mudanca } : mensagem,
      ),
    });
  }

  function adicionarMensagem() {
    const ultima = rascunho.mensagens.at(-1);
    const proxima = {
      ...mensagemVazia(),
      direcao: ultima?.direcao === DIRECOES.ENTRADA ? DIRECOES.SAIDA : DIRECOES.ENTRADA,
    };

    alterar({ mensagens: [...rascunho.mensagens, proxima] });
  }

  function enviar(evento) {
    evento.preventDefault();
    setTentou(true);

    if (temErros(erros)) {
      return;
    }

    const corpo = corpoDoCaso(rascunho);

    onSalvar(caso ? { ...corpo, versao: caso.versao } : corpo);
  }

  return (
    <Card className="min-w-0 p-5" layout="plain">
      <Form
        aria-labelledby={`${prefixo}-titulo-form`}
        className="grid gap-5"
        noValidate
        onSubmit={enviar}
      >
        <h3
          className="scroll-mt-20 scroll-mb-[50dvh] text-sm font-semibold outline-none"
          id={`${prefixo}-titulo-form`}
          ref={cabecalho}
          tabIndex={-1}
        >
          {caso ? T.formTituloEditar : T.formTituloNovo}
        </h3>

        <FieldError id={`${prefixo}-geral`} message={erroDoServidor.geral} />

        <div className="grid gap-1.5">
          <Label htmlFor={`${prefixo}-titulo`}>{T.campoTitulo}</Label>
          <Input
            aria-describedby={`${prefixo}-titulo-ajuda${erroDoTitulo ? ` ${prefixo}-titulo-erro` : ''}`}
            aria-invalid={erroDoTitulo ? true : undefined}
            id={`${prefixo}-titulo`}
            maxLength={LIMITES_DOS_TESTES.titulo + 20}
            onChange={(evento) => alterar({ titulo: evento.target.value })}
            value={rascunho.titulo}
          />
          <p className="text-xs text-muted-foreground" id={`${prefixo}-titulo-ajuda`}>
            {T.campoTituloAjuda}
          </p>
          <FieldError id={`${prefixo}-titulo-erro`} message={erroDoTitulo} />
        </div>

        <fieldset className="grid min-w-0 gap-3">
          <legend className="text-sm font-medium text-foreground">{T.conversaTitulo}</legend>
          <p className="text-xs text-muted-foreground">
            {T.conversaAjuda(LIMITES_DOS_TESTES.turnos)}
          </p>
          <ListaQueAbre as="ol" className="-mb-2" ordem={chaves}>
            {rascunho.mensagens.map((mensagem, indice) => {
              const campo = `${prefixo}-msg-${indice}`;
              const erro = mostrar.mensagens?.[indice];

              return (
                <ItemRecolhivel as="li" data-item-animado={chaves[indice]} key={chaves[indice]}>
                  <div className="pb-2">
                    <div className="surface-subtle grid min-w-0 gap-2 p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Label className="sr-only" htmlFor={`${campo}-quem`}>
                          {`${T.quem} (${T.mensagem(indice + 1)})`}
                        </Label>
                        <NativeSelect
                          id={`${campo}-quem`}
                          onChange={(evento) =>
                            alterarMensagem(indice, { direcao: evento.target.value })
                          }
                          value={mensagem.direcao}
                          wrapperClassName="max-w-40 flex-none"
                        >
                          <option value={DIRECOES.ENTRADA}>{T.quemCliente}</option>
                          <option value={DIRECOES.SAIDA}>{T.quemBot}</option>
                        </NativeSelect>
                        <Presenca
                          className="ml-auto"
                          deslocar={false}
                          visivel={rascunho.mensagens.length > 1}
                        >
                          <Button
                            aria-label={T.removerMensagem(indice + 1)}
                            onClick={() => {
                              remover(indice);

                              alterar({
                                mensagens: rascunho.mensagens.filter((_, i) => i !== indice),
                              });
                            }}
                            size="icon-sm"
                            type="button"
                            variant="ghost"
                          >
                            <Trash2 aria-hidden="true" />
                          </Button>
                        </Presenca>
                      </div>
                      <Label className="sr-only" htmlFor={campo}>
                        {T.mensagem(indice + 1)}
                      </Label>
                      <Textarea
                        aria-describedby={erro ? `${campo}-erro` : undefined}
                        aria-invalid={erro ? true : undefined}
                        className="field-sizing-fixed h-20 resize-none"
                        id={campo}
                        onChange={(evento) =>
                          alterarMensagem(indice, { texto: evento.target.value })
                        }
                        value={mensagem.texto}
                      />
                      <FieldError id={`${campo}-erro`} message={erro} />
                    </div>
                  </div>
                </ItemRecolhivel>
              );
            })}
          </ListaQueAbre>
          <FieldError id={`${prefixo}-conversa-erro`} message={mostrar.conversa} />
          <Button
            className="w-fit"
            disabled={!podeAdicionarMensagem(rascunho.mensagens)}
            onClick={adicionarMensagem}
            size="sm"
            type="button"
            variant="outline"
          >
            <Plus aria-hidden="true" />
            {T.adicionarMensagem}
          </Button>
        </fieldset>

        <fieldset className="grid min-w-0 gap-4">
          <legend className="text-sm font-medium text-foreground">{T.esperadoTitulo}</legend>
          <p className="text-xs text-muted-foreground">{T.esperadoAjuda}</p>

          <div className="grid gap-1.5">
            <Label htmlFor={`${prefixo}-contem`}>{T.campoContem}</Label>
            <Textarea
              aria-describedby={`${prefixo}-contem-ajuda${mostrar.contem ? ` ${prefixo}-contem-erro` : ''}`}
              aria-invalid={mostrar.contem ? true : undefined}
              className="field-sizing-fixed h-20 resize-none"
              id={`${prefixo}-contem`}
              onChange={(evento) => alterar({ contem: evento.target.value })}
              value={rascunho.contem}
            />
            <p className="text-xs text-muted-foreground" id={`${prefixo}-contem-ajuda`}>
              {T.campoContemAjuda}
            </p>
            <FieldError id={`${prefixo}-contem-erro`} message={mostrar.contem} />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor={`${prefixo}-nao-contem`}>{T.campoNaoContem}</Label>
            <Textarea
              aria-describedby={`${prefixo}-nao-contem-ajuda${mostrar.naoContem ? ` ${prefixo}-nao-contem-erro` : ''}`}
              aria-invalid={mostrar.naoContem ? true : undefined}
              className="field-sizing-fixed h-20 resize-none"
              id={`${prefixo}-nao-contem`}
              onChange={(evento) => alterar({ naoContem: evento.target.value })}
              value={rascunho.naoContem}
            />
            <p className="text-xs text-muted-foreground" id={`${prefixo}-nao-contem-ajuda`}>
              {T.campoNaoContemAjuda}
            </p>
            <FieldError id={`${prefixo}-nao-contem-erro`} message={mostrar.naoContem} />
          </div>

          <div className="grid gap-1.5 sm:max-w-sm">
            <Label htmlFor={`${prefixo}-transbordo`}>{T.campoTransbordo}</Label>
            <NativeSelect
              id={`${prefixo}-transbordo`}
              onChange={(evento) => alterar({ transbordar: evento.target.value })}
              value={rascunho.transbordar}
            >
              <option value={TRANSBORDO.INDIFERENTE}>{T.transbordoIndiferente}</option>
              <option value={TRANSBORDO.SIM}>{T.transbordoSim}</option>
              <option value={TRANSBORDO.NAO}>{T.transbordoNao}</option>
            </NativeSelect>
          </div>

          <RegrasDasAcoes
            ferramentas={ferramentas}
            id={`${prefixo}-acao`}
            onChange={alterar}
            rascunho={rascunho}
          />

          <FieldError id={`${prefixo}-esperado-erro`} message={mostrar.esperado} />
        </fieldset>

        <div className="flex items-center justify-between gap-4">
          <Label htmlFor={`${prefixo}-ativo`}>{T.campoAtivo}</Label>
          <Switch
            checked={rascunho.ativo}
            id={`${prefixo}-ativo`}
            onCheckedChange={(ativo) => alterar({ ativo })}
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            disabled={salvando}
            onClick={onCancelar}
            size="sm"
            type="button"
            variant="outline"
          >
            {T.cancelar}
          </Button>
          <Button loading={salvando} loadingText={T.salvando} size="sm" type="submit">
            {T.salvar}
          </Button>
        </div>
      </Form>
    </Card>
  );
}
