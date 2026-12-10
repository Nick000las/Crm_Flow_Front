/**
 * @file Conteúdo das abas do editor de funil: Etapas (leitura), Cartão, Automações e Acesso.
 */
import { Link } from 'react-router-dom';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import { CRM_FEATURES, ROTULOS_CATEGORIA } from '../../constants';
import { useUsuarios } from '../../hooks/use-usuarios';
import { automacoesDoFunil, textoDeEsfriar } from '../../lib/funil-editor';
import { resumoDaAutomacao } from '../../lib/pipelines';
import { comPorcento } from '../../lib/probabilidade';
import { ROTAS_CRM } from '../../rotas';
import { OpcaoBadge } from '../opcao-badge';
import { VisibilidadeDoPipeline } from './visibilidade-do-pipeline';

const CLASSE_LINK = 'font-medium text-primary underline-offset-4 hover:underline';

/**
 * Link para uma subseção de Configurações; sem a flag ligada, só o nome (a seção não abriria).
 *
 * @param {{ secao: string, feature?: string, children: import('react').ReactNode }} props
 */
function LinkDeConfiguracao({ secao, feature, children }) {
  const { user } = useAuth();

  if (feature && !podeVer({ feature }, user)) {
    return <strong className="font-medium text-foreground">{children}</strong>;
  }

  return (
    <Link className={CLASSE_LINK} to={ROTAS_CRM.secaoDeConfiguracao(secao)}>
      {children}
    </Link>
  );
}

/**
 * Etapas na ordem do funil, só leitura.
 *
 * @param {{ pipeline: import('../../api/pipelines.api').Pipeline }} props
 */
export function AbaEtapas({ pipeline }) {
  return (
    <div className="grid gap-4">
      <ul aria-label={`Etapas de ${pipeline.nome}`} className="border border-border">
        {pipeline.status.map((etapa) => {
          const esfria = textoDeEsfriar(etapa.staleDays);

          return (
            <li
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border px-3 py-2 last:border-b-0"
              key={etapa.id}
            >
              <OpcaoBadge opcao={etapa} />
              <span className="text-sm text-muted-foreground">
                {ROTULOS_CATEGORIA[etapa.category] ?? '—'}
                {typeof etapa.probabilidadePadrao === 'number' && (
                  <>
                    {' · '}
                    <span className="tabular-nums">{comPorcento(etapa.probabilidadePadrao)}</span>
                  </>
                )}
                {esfria && (
                  <>
                    {' · '}
                    <span className="tabular-nums">{esfria}</span>
                  </>
                )}
                {etapa.ativo === false && ' · Inativa'}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-muted-foreground">
        Os campos obrigatórios para mover um negócio seguem as regras por categoria de etapa. Veja e
        ajuste em{' '}
        <LinkDeConfiguracao feature={CRM_FEATURES.REGRAS} secao="regras">
          Configurações → Regras de campo
        </LinkDeConfiguracao>
        .
      </p>
    </div>
  );
}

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
