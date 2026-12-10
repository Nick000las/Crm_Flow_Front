/**
 * @file Conteúdo das abas do editor de funil: Cartão, Automações e Acesso (a aba Etapas fica em
 * `aba-etapas.jsx`).
 */
import { Link } from 'react-router-dom';

import { CRM_FEATURES } from '../../constants';
import { useUsuarios } from '../../hooks/use-usuarios';
import { automacoesDoFunil } from '../../lib/funil-editor';
import { resumoDaAutomacao } from '../../lib/pipelines';
import { ROTAS_CRM } from '../../rotas';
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
 * Automação de pós-venda do funil, só leitura: o que ele recebe e para onde envia.
 *
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   pipelines: import('../../api/pipelines.api').Pipeline[],
 * }} props
 */
export function AbaAutomacoes({ pipeline, pipelines }) {
  const { nomePorId } = useUsuarios();
  const { recebe, destinos } = automacoesDoFunil(pipeline, pipelines);
  const origem = recebe ? pipelines.find((item) => item.id === pipeline.automacao.origemId) : null;

  if (!recebe && destinos.length === 0) {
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
