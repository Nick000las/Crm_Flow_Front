/**
 * @file Pós-venda configurado a partir do funil de origem (S2-011), na aba Automações de um funil
 * de Vendas: a chave primeiro; ligada, mostra funil, etapa inicial e responsável. A regra continua gravada no destino
 * (`PUT …/pipelines/:destinoId`, `automacao.origemId`); aqui só se escolhe o destino e reaproveita o
 * formulário de automação. Um destino tem uma origem só, e dois destinos ligados para a mesma
 * origem criariam dois negócios no ganho: a tela avisa antes e o back recusa.
 */
import { useState } from 'react';

import { CampoForm } from '@/components/campo-form';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { SelectSimples } from '@/components/select-simples';
import { StatusToast } from '@/components/status-toast';

import {
  avisosDaOrigem,
  candidatosDeDestino,
  destinoInicial,
  ROTULO_DA_ORIGEM,
  valoresNaOrigem,
} from '../../lib/automacao-na-origem';
import { AutomacaoForm } from '../config-pipelines/automacao-form';

/**
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   pipelines: import('../../api/pipelines.api').Pipeline[],
 * }} props  `pipeline` é a origem (funil de Vendas)
 */
export function AutomacaoNaOrigem({ pipeline, pipelines }) {
  const candidatos = candidatosDeDestino(pipelines);
  const ligado = destinoInicial(pipelines, pipeline.id);
  // `null` = a pessoa ainda não trocou o funil: vale o ligado, senão o primeiro (desligado).
  const [escolhido, setEscolhido] = useState(null);
  const destinoId = escolhido ?? (ligado || candidatos[0]?.id);
  const [aviso, setAviso] = useState(null);
  const destino = candidatos.find((item) => item.id === destinoId);
  const avisos = destino ? avisosDaOrigem(pipelines, pipeline, destino) : null;
  const vinculado = Boolean(ligado) && destinoId === ligado;
  const idBase = `automacao-origem-${pipeline.id}`;

  return (
    <section className="grid max-w-md gap-4" data-tour="funil-editor-pos-venda">
      <h3 className="meta-label text-muted-foreground">Pós-venda deste funil</h3>

      {candidatos.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Nenhum funil de Pós-venda ativo. Crie um por modelo em Configurações → Funis para ligar a
          automação.
        </p>
      )}

      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />

      <AlturaNaTroca chave={destino?.id ?? ''}>
        {destino && (
          <AutomacaoForm
            bloqueio={avisos?.bloqueio}
            desligadaNaoMuda={!vinculado}
            key={`${destino.id}-${pipeline.id}`}
            onAviso={setAviso}
            origemFixa={pipeline.id}
            pipeline={destino}
            pipelines={pipelines}
            podeEditar
            rotuloAtiva="Ao ganhar, criar negócio no pós-venda"
            seletorDoDestino={
              <CampoForm id={`${idBase}-destino`} label={ROTULO_DA_ORIGEM}>
                {(controle) => (
                  <SelectSimples
                    {...controle}
                    onChange={(valor) => {
                      setAviso(null);
                      setEscolhido(valor);
                    }}
                    opcoes={candidatos.map((item) => ({ valor: item.id, rotulo: item.nome }))}
                    value={destinoId}
                  />
                )}
              </CampoForm>
            }
            substitui={avisos?.substitui}
            valoresIniciais={
              escolhido === null && !vinculado
                ? { ...valoresNaOrigem(destino, pipeline.id), ativa: false }
                : valoresNaOrigem(destino, pipeline.id)
            }
          />
        )}
      </AlturaNaTroca>
    </section>
  );
}
