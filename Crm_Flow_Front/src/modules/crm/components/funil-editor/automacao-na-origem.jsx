/**
 * @file Pós-venda configurado a partir do funil de origem (S2-011), na aba Automações de um funil
 * de Vendas: "Ao ganhar, criar negócio em [funil de Pós-venda]". A regra continua gravada no destino
 * (`PUT …/pipelines/:destinoId`, `automacao.origemId`); aqui só se escolhe o destino e reaproveita o
 * formulário de automação. Um destino tem uma origem só, e dois destinos ligados para a mesma
 * origem criariam dois negócios no ganho: a tela avisa antes e o back recusa.
 */
import { useState } from 'react';

import { StatusToast } from '@/components/status-toast';

import {
  avisosDaOrigem,
  candidatosDeDestino,
  destinoInicial,
  ROTULO_DA_ORIGEM,
  valoresNaOrigem,
} from '../../lib/automacao-na-origem';
import { CampoForm } from '../campo-form';
import { AutomacaoForm } from '../config-pipelines/automacao-form';
import { SelectSimples } from '../select-simples';

/**
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   pipelines: import('../../api/pipelines.api').Pipeline[],
 * }} props  `pipeline` é a origem (funil de Vendas)
 */
export function AutomacaoNaOrigem({ pipeline, pipelines }) {
  const [destinoId, setDestinoId] = useState(() => destinoInicial(pipelines, pipeline.id));
  const [aviso, setAviso] = useState(null);
  const candidatos = candidatosDeDestino(pipelines);
  const destino = candidatos.find((item) => item.id === destinoId);
  const avisos = destino ? avisosDaOrigem(pipelines, pipeline, destino) : null;
  const idBase = `automacao-origem-${pipeline.id}`;

  return (
    <section className="grid max-w-md gap-4" data-tour="funil-editor-pos-venda">
      <h3 className="meta-label text-muted-foreground">Pós-venda deste funil</h3>

      {candidatos.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum funil de Pós-venda ativo. Crie um por modelo em Configurações → Funis para ligar a
          automação.
        </p>
      ) : (
        <CampoForm id={`${idBase}-destino`} label={ROTULO_DA_ORIGEM}>
          {(controle) => (
            <SelectSimples
              {...controle}
              onChange={(valor) => {
                setAviso(null);
                setDestinoId(valor);
              }}
              opcoes={candidatos.map((item) => ({ valor: item.id, rotulo: item.nome }))}
              placeholder="Escolha um funil de Pós-venda"
              value={destinoId}
              vazio="Nenhum"
            />
          )}
        </CampoForm>
      )}

      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />

      {destino && (
        <AutomacaoForm
          bloqueio={avisos?.bloqueio}
          key={`${destino.id}-${pipeline.id}`}
          onAviso={setAviso}
          origemFixa={pipeline.id}
          pipeline={destino}
          pipelines={pipelines}
          podeEditar
          rotuloAtiva={`${ROTULO_DA_ORIGEM} ${destino.nome}`}
          substitui={avisos?.substitui}
          valoresIniciais={valoresNaOrigem(destino, pipeline.id)}
        />
      )}
    </section>
  );
}
