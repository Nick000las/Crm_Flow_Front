/**
 * @file Edição do passo selecionado do fluxo: textos, respostas, ramos e ações.
 */
import { useId } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { ItemRecolhivel, ListaRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';

import {
  idLivre,
  LIMITES_DO_FLUXO,
  nomeDoNo,
  parametrosDaAcao,
  trocarTipoDaResposta,
} from '../../lib/fluxo-da-rotina';
import { TEXTOS_FLUXO as T } from '../../lib/fluxo-da-rotina-textos';
import { autonomiaNaTela, autonomiasParaEscolher, rotuloDaAutonomia } from '../../lib/rotinas';

function Campo({ rotulo, children }) {
  const id = useId();

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      {children(id)}
    </div>
  );
}

function Texto({ rotulo, valor, onChange }) {
  return (
    <Campo rotulo={rotulo}>
      {(id) => <Textarea id={id} onChange={(e) => onChange(e.target.value)} value={valor ?? ''} />}
    </Campo>
  );
}

function Escolha({ rotulo, valor, opcoes, vazio, onChange }) {
  return (
    <Campo rotulo={rotulo}>
      {(id) => (
        <NativeSelect id={id} onChange={(e) => onChange(e.target.value)} value={valor ?? ''}>
          {vazio && <option value="">{vazio}</option>}
          {opcoes.map((opcao) => (
            <option key={opcao.valor} value={opcao.valor}>
              {opcao.rotulo}
            </option>
          ))}
        </NativeSelect>
      )}
    </Campo>
  );
}

const porId = (itens, chave = 'nome') =>
  (itens ?? []).map((item) => ({ valor: item.id, rotulo: item[chave] }));

function Pergunta({ dados, catalogo, alterar }) {
  const resposta = dados.resposta ?? { tipo: 'livre', opcoes: [] };
  const opcoes = resposta.opcoes ?? [];
  const mudarResposta = (parte) => alterar({ resposta: { ...resposta, ...parte } });
  const mudarOpcao = (indice, parte) =>
    mudarResposta({ opcoes: opcoes.map((o, i) => (i === indice ? { ...o, ...parte } : o)) });
  const novaOpcao = () => ({
    id: idLivre(
      'op',
      opcoes.map((o) => o.id),
    ),
    titulo: '',
    descricao: null,
  });

  return (
    <>
      <Texto rotulo={T.pergunta} onChange={(texto) => alterar({ texto })} valor={dados.texto} />
      <Escolha
        onChange={(campo) => alterar({ campo: campo || null })}
        opcoes={(catalogo.campos ?? []).map((c) => ({ valor: c.chave, rotulo: c.rotulo }))}
        rotulo={T.campo}
        valor={dados.campo}
        vazio={T.semCampo}
      />
      <Escolha
        onChange={(tipo) => alterar({ resposta: trocarTipoDaResposta(resposta, tipo) })}
        opcoes={Object.entries(T.respostas).map(([valor, rotulo]) => ({ valor, rotulo }))}
        rotulo={T.tipoResposta}
        valor={resposta.tipo}
      />
      <Recolhivel aberto={resposta.tipo === 'lista'} className="-mt-4">
        <div className="pt-4">
          <Campo rotulo={T.rotuloDaLista}>
            {(id) => (
              <Input
                id={id}
                onChange={(e) => mudarResposta({ rotuloDoBotao: e.target.value || null })}
                placeholder={T.rotuloDaListaPadrao}
                value={resposta.rotuloDoBotao ?? ''}
              />
            )}
          </Campo>
        </div>
      </Recolhivel>
      <Recolhivel aberto={resposta.tipo !== 'livre'} className="-mt-4">
        <div className="pt-4">
          <div>
            <ListaRecolhivel ids={opcoes.map((opcao) => opcao.id)}>
              {opcoes.map((opcao, i) => (
                <ItemRecolhivel key={opcao.id}>
                  <div className="pb-3">
                    <Campo rotulo={T.opcao(i + 1)}>
                      {(id) => (
                        <div className="flex gap-2">
                          <Input
                            id={id}
                            onChange={(e) => mudarOpcao(i, { titulo: e.target.value })}
                            value={opcao.titulo}
                          />
                          <Button
                            aria-label={T.removerOpcao(i + 1)}
                            onClick={() =>
                              mudarResposta({ opcoes: opcoes.filter((_, j) => j !== i) })
                            }
                            size="icon"
                            type="button"
                            variant="destructive"
                          >
                            <Trash2 aria-hidden="true" />
                          </Button>
                        </div>
                      )}
                    </Campo>
                    <Recolhivel aberto={resposta.tipo === 'lista'}>
                      <div className="pt-2">
                        <Campo rotulo={T.descricaoOpcao(i + 1)}>
                          {(id) => (
                            <Input
                              id={id}
                              onChange={(e) => mudarOpcao(i, { descricao: e.target.value || null })}
                              value={opcao.descricao ?? ''}
                            />
                          )}
                        </Campo>
                      </div>
                    </Recolhivel>
                  </div>
                </ItemRecolhivel>
              ))}
            </ListaRecolhivel>
            <Button
              className="w-fit"
              disabled={opcoes.length >= (resposta.tipo === 'botoes' ? 3 : LIMITES_DO_FLUXO.opcoes)}
              onClick={() => mudarResposta({ opcoes: [...opcoes, novaOpcao()] })}
              size="sm"
              type="button"
              variant="outline"
            >
              <Plus aria-hidden="true" data-icon="inline-start" />
              {T.adicionarOpcao}
            </Button>
          </div>
        </div>
      </Recolhivel>
    </>
  );
}

function Condicao({ dados, alterar }) {
  const ramos = dados.ramos ?? [];

  return (
    <>
      <Texto
        rotulo={T.condicaoTexto}
        onChange={(texto) => alterar({ texto })}
        valor={dados.texto}
      />
      <div className="-mb-4">
        <ListaRecolhivel ids={ramos.map((ramo) => ramo.id)}>
          {ramos.map((ramo, i) => (
            <ItemRecolhivel key={ramo.id}>
              <div className="pb-4">
                <Campo rotulo={T.ramo(i + 1)}>
                  {(id) => (
                    <div className="flex gap-2">
                      <Input
                        id={id}
                        onChange={(e) =>
                          alterar({
                            ramos: ramos.map((r, j) =>
                              j === i ? { ...r, quando: e.target.value } : r,
                            ),
                          })
                        }
                        value={ramo.quando}
                      />
                      <Button
                        aria-label={T.removerRamo(i + 1)}
                        disabled={ramos.length === 1}
                        onClick={() => alterar({ ramos: ramos.filter((_, j) => j !== i) })}
                        size="icon"
                        type="button"
                        variant="destructive"
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  )}
                </Campo>
              </div>
            </ItemRecolhivel>
          ))}
        </ListaRecolhivel>
      </div>
      <Button
        className="w-fit"
        disabled={ramos.length >= LIMITES_DO_FLUXO.ramos}
        onClick={() =>
          alterar({
            ramos: [
              ...ramos,
              {
                id: idLivre(
                  'ramo',
                  ramos.map((r) => r.id),
                ),
                quando: '',
              },
            ],
          })
        }
        size="sm"
        type="button"
        variant="outline"
      >
        <Plus aria-hidden="true" data-icon="inline-start" />
        {T.adicionarRamo}
      </Button>
    </>
  );
}

/** Autonomias que o passo pode escolher: a ferramenta limita o máximo. */
const autonomiasDe = (ferramenta) =>
  (ferramenta?.autonomiaMaxima === 'autonomo'
    ? autonomiasParaEscolher(ferramenta.nome)
    : ['sombra']
  ).map((valor) => ({ valor, rotulo: rotuloDaAutonomia(valor, ferramenta?.nome) }));

function Acao({ tipo, dados, catalogo, alterar }) {
  const ferramentas = (catalogo.ferramentas ?? []).filter((f) => f.tipoDeNo === tipo);
  const parametros = dados.parametros ?? {};
  const nome = dados.ferramenta ?? '';
  const usa = parametrosDaAcao(ferramentas, nome);
  const funil = (catalogo.funis ?? []).find((f) => f.id === parametros.pipelineId);
  const mudar = (parte) => {
    const proximos = { ...parametros, ...parte };

    alterar({
      parametros: Object.fromEntries(Object.entries(proximos).filter(([, valor]) => valor)),
    });
  };

  return (
    <>
      <Escolha
        onChange={(ferramenta) => alterar({ ferramenta, autonomia: 'sombra', parametros: {} })}
        opcoes={ferramentas.map((f) => ({ valor: f.nome, rotulo: f.titulo }))}
        rotulo={T.ferramenta}
        valor={nome}
        vazio={T.escolha}
      />
      <Escolha
        onChange={(autonomia) => alterar({ autonomia })}
        opcoes={autonomiasDe(ferramentas.find((f) => f.nome === nome))}
        rotulo={T.autonomia}
        valor={autonomiaNaTela(nome, dados.autonomia)}
      />
      <Recolhivel aberto={usa.includes('pipelineId')} className="-mt-4">
        <div className="pt-4">
          <Escolha
            onChange={(pipelineId) => mudar({ pipelineId, etapa: '' })}
            opcoes={porId(catalogo.funis)}
            rotulo={T.funil}
            valor={parametros.pipelineId}
            vazio={T.escolha}
          />
        </div>
      </Recolhivel>
      <Recolhivel aberto={usa.includes('etapa')} className="-mt-4">
        <div className="pt-4">
          <Escolha
            onChange={(etapa) => mudar({ etapa })}
            opcoes={(funil?.etapas ?? []).map((e) => ({ valor: e.chave, rotulo: e.nome }))}
            rotulo={T.etapa}
            valor={parametros.etapa}
            vazio={T.escolha}
          />
        </div>
      </Recolhivel>
      <Recolhivel aberto={usa.includes('etiquetaId')} className="-mt-4">
        <div className="pt-4">
          <Escolha
            onChange={(etiquetaId) => mudar({ etiquetaId })}
            opcoes={porId(catalogo.etiquetas)}
            rotulo={T.etiqueta}
            valor={parametros.etiquetaId}
            vazio={T.escolha}
          />
        </div>
      </Recolhivel>
      <Recolhivel aberto={usa.includes('servicoId')} className="-mt-4">
        <div className="pt-4">
          <Escolha
            onChange={(servicoId) => mudar({ servicoId })}
            opcoes={porId(catalogo.servicos)}
            rotulo={T.servico}
            valor={parametros.servicoId}
            vazio={T.escolha}
          />
        </div>
      </Recolhivel>
      <Texto
        rotulo={T.instrucao}
        onChange={(instrucao) => alterar({ instrucao })}
        valor={dados.instrucao}
      />
    </>
  );
}

function BlocoDaIa({ dados, catalogo, alterar }) {
  const id = useId();
  const escolhidas = dados.ferramentas ?? [];

  return (
    <>
      <Texto
        rotulo={T.objetivo}
        onChange={(objetivo) => alterar({ objetivo })}
        valor={dados.objetivo}
      />
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">{T.ferramentasDaIa}</legend>
        {(catalogo.ferramentas ?? []).map((f) => (
          <div className="flex items-center gap-2" key={f.nome}>
            <Checkbox
              checked={escolhidas.some((e) => e.nome === f.nome)}
              id={`${id}-${f.nome}`}
              onCheckedChange={(ligada) =>
                alterar({
                  ferramentas: ligada
                    ? [...escolhidas, { nome: f.nome, autonomia: 'sombra' }]
                    : escolhidas.filter((e) => e.nome !== f.nome),
                })
              }
            />
            <Label htmlFor={`${id}-${f.nome}`}>{f.titulo}</Label>
          </div>
        ))}
      </fieldset>
    </>
  );
}

/**
 * @param {{ grafo: object, id: string | null, catalogo: object, itens: object[],
 *   onAlterar: (dados: object) => void, onRemover: () => void }} props
 */
export function PainelDoPasso({ grafo, id, catalogo, itens, onAlterar, onRemover }) {
  const no = grafo.nos.find((item) => item.id === id);

  if (!no) {
    return (
      <Card as="section" aria-label={T.painel} className="p-4" layout="plain">
        <p className="text-sm text-muted-foreground">{T.nadaSelecionado}</p>
      </Card>
    );
  }

  const dados = no.dados ?? {};
  const props = { dados, catalogo, alterar: onAlterar };

  return (
    <Card as="section" aria-label={T.painel} className="flex flex-col gap-4 p-4" layout="plain">
      <h2 className="text-sm font-semibold">{nomeDoNo(grafo, no.id)}</h2>
      {itens.length > 0 && (
        <ul className="flow-aparece grid gap-1 text-xs text-destructive" role="alert">
          {itens.map((item) => (
            <li key={`${item.codigo}-${item.campo}-${item.mensagem}`}>{item.mensagem}</li>
          ))}
        </ul>
      )}
      {no.tipo === 'trigger' && (
        <Texto
          rotulo={T.quandoUsar}
          onChange={(quandoUsar) => onAlterar({ quandoUsar })}
          valor={dados.quandoUsar}
        />
      )}
      {no.tipo === 'question' && <Pergunta {...props} />}
      {no.tipo === 'condition' && <Condicao {...props} />}
      {(no.tipo === 'crm_action' || no.tipo === 'schedule_action') && (
        <Acao {...props} tipo={no.tipo} />
      )}
      {no.tipo === 'ai_handoff_block' && <BlocoDaIa {...props} />}
      {no.tipo === 'human_handoff' && (
        <>
          <Texto
            rotulo={T.instrucaoDaPessoa}
            onChange={(instrucao) => onAlterar({ instrucao })}
            valor={dados.instrucao}
          />
          <Escolha
            onChange={(filaId) => onAlterar({ filaId: filaId || null })}
            opcoes={porId(catalogo.filas)}
            rotulo={T.fila}
            valor={dados.filaId}
            vazio={T.semFila}
          />
        </>
      )}
      {no.tipo !== 'trigger' && (
        <Button className="w-fit" onClick={onRemover} size="sm" type="button" variant="destructive">
          <Trash2 aria-hidden="true" data-icon="inline-start" />
          {T.removerPasso}
        </Button>
      )}
    </Card>
  );
}
