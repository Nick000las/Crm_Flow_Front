/**
 * @file Visão única do bot nas Configurações do Atendimento (S2-A14, CFG-07): as rotinas (aplicar um
 * exemplo, editar, nova), o nível de cada ação do bot e os atalhos para a base de conhecimento e as
 * etiquetas. Não duplica telas: cada botão leva à tela que já existe, abrindo direto no que o dono
 * quer, e o nível da ação muda aqui mesmo (com volta se o back recusar). Só o DONO.
 */
import { useId, useState } from 'react';
import { BookOpen, EyeOff, Plus, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { AsyncContent } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT } from '../../constants';
import { useAutonomia, useDefinirAutonomia } from '../../hooks/use-autonomia';
import { useRotinas } from '../../hooks/use-rotinas';
import { opcoesDaAcao, rotuloDoNivel } from '../../lib/autonomia';
import { ATALHOS_DA_VISAO, resumoDasAcoes, resumoDasRotinas } from '../../lib/visao-do-bot';
import { TEXTOS_VISAO as T } from '../../lib/visao-do-bot-textos';

const botaoDeLink = (variant = 'outline') => buttonVariants({ size: 'sm', variant });

function VisaoSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
    </div>
  );
}

/** Rotinas: o resumo, as primeiras com "Editar" e os atalhos para um exemplo ou uma rotina nova. */
function BlocoDeRotinas({ dados }) {
  const idTitulo = useId();
  const resumo = resumoDasRotinas(dados.itens);

  return (
    <Card aria-labelledby={idTitulo} as="section" className="grid gap-3 p-5" layout="plain">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 gap-0.5">
          <h3 className="text-sm font-semibold tracking-tight" id={idTitulo}>
            {T.rotinasTitulo}
          </h3>
          <p className="text-xs text-muted-foreground tabular-nums">
            {T.rotinasResumo(resumo.ativas, resumo.total)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className={botaoDeLink('default')} to={ATALHOS_DA_VISAO.exemplos}>
            {T.aplicarExemplo}
          </Link>
          <Link className={botaoDeLink()} to={ATALHOS_DA_VISAO.novaRotina}>
            <Plus aria-hidden="true" data-icon="inline-start" />
            {T.novaRotina}
          </Link>
        </div>
      </div>

      {resumo.total === 0 ? (
        <p className="text-sm text-muted-foreground">{T.rotinasVazio}</p>
      ) : (
        <ul className="grid divide-y divide-border">
          {resumo.visiveis.map((rotina) => (
            <li
              className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2"
              data-rotina={rotina.id}
              key={rotina.id}
            >
              <p className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
                <span className="min-w-0 break-words">{rotina.titulo}</span>
                <Badge variant={rotina.ativa ? 'success' : 'outline'}>
                  {rotina.ativa ? T.ativa : T.desativada}
                </Badge>
              </p>
              <Link
                aria-label={T.editarRotina(rotina.titulo)}
                className={botaoDeLink('ghost')}
                to={ATALHOS_DA_VISAO.editarRotina(rotina.id)}
              >
                {T.editar}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {resumo.escondidas > 0 && (
        <p className="text-xs text-muted-foreground">{T.maisRotinas(resumo.escondidas)}</p>
      )}
      {resumo.total > 0 && (
        <Link className={cn(botaoDeLink('link'), 'w-fit')} to={ATALHOS_DA_VISAO.rotinas}>
          {T.verTodasRotinas}
        </Link>
      )}
    </Card>
  );
}

/** Ações: o nível de cada uma muda aqui, num seletor (1 clique para abrir, 1 para escolher). */
function BlocoDeAutonomia({ dados, onEscolher }) {
  const idTitulo = useId();
  const resumo = resumoDasAcoes(dados.itens);
  const { autonomo, sombra, bloqueado, desligado } = resumo.porNivel;

  return (
    <Card aria-labelledby={idTitulo} as="section" className="grid gap-3 p-5" layout="plain">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 gap-0.5">
          <h3 className="text-sm font-semibold tracking-tight" id={idTitulo}>
            {T.autonomiaTitulo}
          </h3>
          <p className="text-xs text-muted-foreground">
            {resumo.total === 0
              ? T.autonomiaVazio
              : T.autonomiaResumo(autonomo, sombra, bloqueado, desligado)}
          </p>
        </div>
        <Link className={botaoDeLink()} to={ATALHOS_DA_VISAO.autonomia}>
          {T.verAutonomia}
        </Link>
      </div>

      {dados.observacao?.ligado && (
        <Alert icon={EyeOff} variant="warning">
          <p className="text-sm">{T.observacaoLigada}</p>
        </Alert>
      )}

      {resumo.total > 0 && (
        <ul className="grid divide-y divide-border">
          {dados.itens.map((item) => (
            <li
              className="grid min-w-0 gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_16rem] sm:items-center"
              data-acao={item.nome}
              key={item.nome}
            >
              <p className="min-w-0 text-sm break-words">{item.titulo ?? item.nome}</p>
              <NativeSelect
                aria-label={T.nivelDe(item.titulo ?? item.nome)}
                onChange={(evento) => onEscolher(item, evento.target.value)}
                value={item.autonomia}
              >
                {opcoesDaAcao(item).map((opcao) => (
                  <option disabled={!opcao.habilitada} key={opcao.valor} value={opcao.valor}>
                    {opcao.rotulo}
                  </option>
                ))}
              </NativeSelect>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Atalhos para as telas que o bot usa para responder. */
function BlocoDeAtalhos() {
  const idTitulo = useId();
  const itens = [
    {
      chave: 'conhecimento',
      icone: BookOpen,
      titulo: T.conhecimento,
      ajuda: T.conhecimentoAjuda,
      para: ATALHOS_DA_VISAO.conhecimento,
    },
    {
      chave: 'etiquetas',
      icone: Tag,
      titulo: T.etiquetas,
      ajuda: T.etiquetasAjuda,
      para: ATALHOS_DA_VISAO.etiquetas,
    },
  ];

  return (
    <section aria-labelledby={idTitulo} className="grid gap-2">
      <h3 className="text-sm font-semibold tracking-tight" id={idTitulo}>
        {T.atalhosTitulo}
      </h3>
      <ul className="grid gap-3 sm:grid-cols-2">
        {itens.map(({ chave, icone: Icone, titulo, ajuda, para }) => (
          <li className="surface-subtle grid min-w-0 gap-2 p-4" data-atalho={chave} key={chave}>
            <p className="flex items-center gap-2 text-sm font-medium">
              <Icone aria-hidden="true" className="size-4 text-muted-foreground" />
              {titulo}
            </p>
            <p className="text-xs text-muted-foreground">{ajuda}</p>
            <Link
              aria-label={`${T.abrir}: ${titulo}`}
              className={cn(botaoDeLink(), 'w-fit')}
              to={para}
            >
              {T.abrir}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SecaoVisaoDoBot() {
  const { user } = useAuth();
  const rotinas = useRotinas();
  const autonomia = useAutonomia();
  const nivel = useDefinirAutonomia();
  const [aviso, setAviso] = useState('');
  const erro = rotinas.error ?? autonomia.error;

  if (!PAPEIS_GESTAO_BOT.includes(user?.role)) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
      </p>
    );
  }

  function escolherNivel(item, novo) {
    if (novo === item.autonomia) {
      return;
    }

    setAviso('');

    nivel.mutate(
      { nome: item.nome, autonomia: novo, anterior: item.autonomia },
      {
        onError: (falha) => setAviso(falha?.message || T.erroNivel),
        onSuccess: () => setAviso(T.nivelSalvo(item.titulo ?? item.nome, rotuloDoNivel(novo))),
      },
    );
  }

  let conteudo = null;

  if (erro) {
    conteudo = isAccessError(erro) ? (
      <AcessoIndisponivel error={erro} />
    ) : (
      <ApiErrorAlert error={erro} title={T.erroCarregar} />
    );
  } else if (rotinas.data && autonomia.data) {
    conteudo = (
      <div className="grid min-w-0 gap-5">
        <p className="text-sm text-muted-foreground">{T.introducao}</p>
        <BlocoDeRotinas dados={rotinas.data} />
        <BlocoDeAutonomia dados={autonomia.data} onEscolher={escolherNivel} />
        <BlocoDeAtalhos />
      </div>
    );
  }

  return (
    <>
      <AsyncContent
        loading={(rotinas.isPending || autonomia.isPending) && !erro}
        skeleton={<VisaoSkeleton />}
      >
        {conteudo}
      </AsyncContent>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}
