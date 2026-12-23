/**
 * @file Conteúdo das abas do editor de funil: Cartão, Automações (pós-venda e gatilhos por etapa,
 * S2-F01) e Acesso (a aba Etapas fica em `aba-etapas.jsx`).
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { StatusToast } from '@/components/status-toast';
import { useAuth } from '@/hooks/useAuth';
import { ROLES } from '@/lib/roles';

import { CRM_FEATURES, TIPOS_PIPELINE } from '../../constants';
import { useAutomacoesDisponiveis } from '../../hooks/use-automacoes';
import { useUsuarios } from '../../hooks/use-usuarios';
import { automacoesDoFunil } from '../../lib/funil-editor';
import { resumoDaAutomacao } from '../../lib/pipelines';
import { ROTAS_CRM } from '../../rotas';
import { AutomacaoForm } from '../config-pipelines/automacao-form';
import { AutomacaoNaOrigem } from './automacao-na-origem';
import { GatilhosDoFunil } from './gatilhos-do-funil';
import { CLASSE_LINK, LinkDeConfiguracao } from './link-de-configuracao';
import { VisibilidadeDoPipeline } from './visibilidade-do-pipeline';

/** O layout do cartão é um só por empresa. */
export function AbaCartao() {
  return (
    <div className="grid gap-2 text-sm">
      <p>O layout do cartão é um só por empresa: vale para todos os funis.</p>
      <p className="text-muted-foreground">
        Para mudar o que aparece nos cartões, ajuste em{' '}
        <LinkDeConfiguracao feature={CRM_FEATURES.LAYOUT} secao="layout">
          Configurações → Layout do lead
        </LinkDeConfiguracao>
        .
      </p>
    </div>
  );
}

/**
 * Automação de pós-venda do funil: o que ele recebe e para onde envia. Num funil de Vendas, a
 * gestão configura "Ao ganhar, criar negócio em [Pós-venda]"; num de Pós-venda, de onde ele recebe.
 *
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   pipelines: import('../../api/pipelines.api').Pipeline[],
 *   podeEditar?: boolean,
 * }} props
 */
export function AbaAutomacoes({ pipeline, pipelines, podeEditar = false }) {
  const { user } = useAuth();
  const gatilhos = useAutomacoesDisponiveis();

  return (
    <div className="grid gap-6">
      <PosVendaDoFunil pipeline={pipeline} pipelines={pipelines} podeEditar={podeEditar} />
      {gatilhos && <GatilhosDoFunil pipeline={pipeline} podeEditar={user?.role === ROLES.DONO} />}
    </div>
  );
}

/**
 * Pós-venda do funil (S2-011): o que ele recebe e para onde envia.
 *
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   pipelines: import('../../api/pipelines.api').Pipeline[],
 *   podeEditar?: boolean,
 * }} props
 */
function PosVendaDoFunil({ pipeline, pipelines, podeEditar = false }) {
  const { nomePorId } = useUsuarios();
  const [aviso, setAviso] = useState(null);
  const { recebe, destinos } = automacoesDoFunil(pipeline, pipelines);
  const origem = recebe ? pipelines.find((item) => item.id === pipeline.automacao.origemId) : null;

  const configura = podeEditar && pipeline.tipo === TIPOS_PIPELINE.VENDAS;

  const configuraDestino = podeEditar && pipeline.tipo === TIPOS_PIPELINE.ATENDIMENTO;

  if (!recebe && destinos.length === 0 && !configura && !configuraDestino) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhuma automação de pós-venda liga este funil a outro.
      </p>
    );
  }

  return (
    <div className="grid gap-4 text-sm">
      {recebe && (
        <section className="grid gap-1">
          <h3 className="meta-label text-muted-foreground">Recebe negócios</h3>
          <p>{resumoDaAutomacao(pipeline, pipelines, nomePorId)}</p>
          {origem && (
            <Link className={CLASSE_LINK} to={ROTAS_CRM.quadro(origem.id)}>
              {origem.nome}
            </Link>
          )}
        </section>
      )}
      {destinos.length > 0 && (
        <section className="grid gap-2">
          <h3 className="meta-label text-muted-foreground">Envia negócios ganhos para</h3>
          <ul className="grid gap-2">
            {destinos.map((destino) => (
              <li className="grid gap-0.5" key={destino.id}>
                <Link className={CLASSE_LINK} to={ROTAS_CRM.quadro(destino.id)}>
                  {destino.nome}
                </Link>
                <span className="text-muted-foreground">
                  {resumoDaAutomacao(destino, pipelines, nomePorId)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {configuraDestino && (
        <section className="grid gap-3">
          <h3 className="meta-label text-muted-foreground">Criar negócios automaticamente</h3>
          <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
          <AutomacaoForm
            key={JSON.stringify(pipeline.automacao)}
            onAviso={setAviso}
            pipeline={pipeline}
            pipelines={pipelines}
            podeEditar
          />
        </section>
      )}
      {configura && <AutomacaoNaOrigem pipeline={pipeline} pipelines={pipelines} />}
    </div>
  );
}

/**
 * Quem enxerga o funil. Só gestão altera; os demais leem.
 *
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   podeEditar: boolean,
 * }} props
 */
export function AbaAcesso({ pipeline, podeEditar }) {
  return (
    <div className="grid gap-3 text-sm">
      <p className="text-muted-foreground">
        A visibilidade vale só para operadores. Donos e gestores sempre enxergam o funil.
      </p>
      {podeEditar ? (
        <VisibilidadeDoPipeline pipeline={pipeline} />
      ) : (
        <p>
          {pipeline.visivelOperador
            ? 'Este funil é visível para operadores.'
            : 'Este funil está oculto para operadores.'}
        </p>
      )}
    </div>
  );
}
