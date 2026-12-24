/**
 * @file Os pesos da pontuação (S2-E06) em linguagem comum: ponto de partida, o que a pessoa faz
 * na conversa, mensagens do cliente, intenção entendida pela IA e tempo sem resposta. O texto de
 * cada sinal vem do catálogo do back (`sinais`); aqui só se agrupa e se edita.
 */
import { Plus, Trash2 } from 'lucide-react';

import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { ItemRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { useChavesDaLista } from '@/components/motion/use-chaves-da-lista';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import {
  CHAVES_DAS_INTENCOES,
  CHAVES_DOS_SINAIS_SIMPLES,
  comPassoNovo,
  LIMITES_DA_PONTUACAO,
  semPasso,
} from '../../lib/pontuacao';
import { TEXTOS_PONTUACAO_CONFIG as T } from '../../lib/pontuacao-textos';
import { CampoDePontos } from './campo-de-pontos';

/** @param {{ titulo: string, ajuda: string, children: import('react').ReactNode }} props */
function Grupo({ titulo, ajuda, children }) {
  return (
    <Card className="grid gap-4 p-5" layout="plain">
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold">{titulo}</h3>
        <p className="text-sm text-muted-foreground">{ajuda}</p>
      </div>
      <div className="grid gap-4">{children}</div>
    </Card>
  );
}

/**
 * @param {{
 *   pesos: ReturnType<typeof import('../../lib/pontuacao').formularioDaRegra>['pesos'],
 *   sinais: import('../../api/pontuacao.api').ConfiguracaoDaPontuacao['sinais'],
 *   erros: Record<string, string>,
 *   desabilitado: boolean,
 *   onChange: (pesos: object) => void,
 * }} props
 */
export function PontuacaoSinais({ pesos, sinais, erros, desabilitado, onChange }) {
  const { chaves, remover } = useChavesDaLista(pesos.semResposta.length);
  const catalogo = new Map(sinais.map((sinal) => [sinal.chave, sinal]));
  const mudar = (mudanca) => onChange({ ...pesos, ...mudanca });
  const mudarIntencao = (chave, valor) =>
    mudar({ intencoes: { ...pesos.intencoes, [chave]: valor } });
  const mudarPasso = (indice, mudanca) =>
    mudar({
      semResposta: pesos.semResposta.map((passo, posicao) =>
        posicao === indice ? { ...passo, ...mudanca } : passo,
      ),
    });
  const campo = (caminho, rotulo, valor, aoMudar, ajuda) => (
    <CampoDePontos
      ajuda={ajuda}
      caminho={caminho}
      desabilitado={desabilitado}
      erro={erros[caminho]}
      key={caminho}
      onChange={aoMudar}
      rotulo={rotulo}
      valor={valor}
    />
  );

  return (
    <>
      <Grupo ajuda={T.grupos.partida.ajuda} titulo={T.grupos.partida.titulo}>
        {campo('pesos.base', T.grupos.partida.titulo, pesos.base, (valor) =>
          mudar({ base: valor }),
        )}
      </Grupo>

      <Grupo ajuda={T.grupos.sinais.ajuda} titulo={T.grupos.sinais.titulo}>
        {CHAVES_DOS_SINAIS_SIMPLES.map((chave) =>
          campo(
            `pesos.${chave}`,
            catalogo.get(chave)?.rotulo ?? chave,
            pesos[chave],
            (valor) => mudar({ [chave]: valor }),
            catalogo.get(chave)?.descricao,
          ),
        )}
      </Grupo>

      <Grupo ajuda={T.grupos.trocas.ajuda} titulo={T.grupos.trocas.titulo}>
        {campo(
          'pesos.trocasPorMensagem',
          T.grupos.trocas.porMensagem,
          pesos.trocasPorMensagem,
          (valor) => mudar({ trocasPorMensagem: valor }),
          catalogo.get('trocasPorMensagem')?.descricao,
        )}
        {campo(
          'pesos.trocasMaximo',
          T.grupos.trocas.maximo,
          pesos.trocasMaximo,
          (valor) => mudar({ trocasMaximo: valor }),
          catalogo.get('trocasMaximo')?.descricao,
        )}
      </Grupo>

      <Grupo ajuda={T.grupos.intencao.ajuda} titulo={T.grupos.intencao.titulo}>
        {CHAVES_DAS_INTENCOES.map((chave) =>
          campo(`pesos.intencoes.${chave}`, T.intencoes[chave], pesos.intencoes[chave], (valor) =>
            mudarIntencao(chave, valor),
          ),
        )}
      </Grupo>

      <Grupo ajuda={T.grupos.semResposta.ajuda} titulo={T.grupos.semResposta.titulo}>
        <div>
          <ListaQueAbre className="divide-y divide-border" ordem={chaves}>
            {pesos.semResposta.map((passo, indice) => (
              <ItemRecolhivel as="li" data-item-animado={chaves[indice]} key={chaves[indice]}>
                <div className="grid min-w-0 gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2rem] sm:items-start">
                  <CampoDePontos
                    empilhado
                    caminho={`pesos.semResposta.${indice}.aPartirDeDias`}
                    desabilitado={desabilitado || indice === 0}
                    erro={erros[`pesos.semResposta.${indice}.aPartirDeDias`]}
                    onChange={(valor) => mudarPasso(indice, { aPartirDeDias: valor })}
                    rotulo={T.grupos.semResposta.aPartirDe}
                    valor={passo.aPartirDeDias}
                  />
                  <CampoDePontos
                    empilhado
                    caminho={`pesos.semResposta.${indice}.pontos`}
                    desabilitado={desabilitado}
                    erro={erros[`pesos.semResposta.${indice}.pontos`]}
                    onChange={(valor) => mudarPasso(indice, { pontos: valor })}
                    rotulo={T.grupos.semResposta.pontos}
                    valor={passo.pontos}
                  />
                  {indice > 0 && !desabilitado && (
                    <Button
                      aria-label={T.grupos.semResposta.remover(passo.aPartirDeDias)}
                      className="w-fit sm:mt-6"
                      onClick={() => {
                        remover(indice);
                        onChange({ ...pesos, semResposta: semPasso(pesos.semResposta, indice) });
                      }}
                      size="icon-sm"
                      type="button"
                      variant="ghost"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </ItemRecolhivel>
            ))}
          </ListaQueAbre>
          <Recolhivel
            aberto={!desabilitado && pesos.semResposta.length < LIMITES_DA_PONTUACAO.passosMaximo}
          >
            <Button
              className="w-fit"
              onClick={() => mudar({ semResposta: comPassoNovo(pesos.semResposta) })}
              size="sm"
              type="button"
              variant="outline"
            >
              <Plus aria-hidden="true" />
              {T.grupos.semResposta.adicionar}
            </Button>
          </Recolhivel>
        </div>
      </Grupo>
    </>
  );
}
