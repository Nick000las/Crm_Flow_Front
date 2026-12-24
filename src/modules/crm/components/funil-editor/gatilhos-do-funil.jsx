/**
 * @file Gatilhos do funil (S2-F01, S2-F02 e S2-F03; C15 v1 e v2), na aba Automações do editor de
 * funil: "quando o negócio entrar na etapa", "X depois de ganhar" (pós-venda, com o atalho da
 * régua D+0, D+3, D+7), "quando o lead parar de responder" (follow-up), numa data do cliente ou
 * depois de dias sem conversa (reativação), e o que fazer (criar tarefa, enviar template), com a autonomia de cada
 * ação ("Faz sozinho", "Pede minha aprovação", "Nunca faz") e o limite de mensagens automáticas
 * por pessoa por dia. Só o DONO edita; os demais leem o resumo (o back confere de verdade). As
 * travas de segurança (anti-laço, opt-out, janela de 24 h) aparecem como texto, não como opção.
 */
import { useState } from 'react';
import { Plus, Trash2, Zap } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CampoForm } from '@/components/campo-form';
import { EmptyState } from '@/components/empty-state';
import { FieldError } from '@/components/field-error';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { ItemRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { useChavesDaLista } from '@/components/motion/use-chaves-da-lista';
import { SelectSimples } from '@/components/select-simples';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { getFieldError } from '@/services/api-error';

import { useGatilhosDoFunil, useSalvarGatilhosDoFunil } from '../../hooks/use-automacoes';
import { useUsuarios } from '../../hooks/use-usuarios';
import {
  acaoNova,
  corpoDosGatilhos,
  etapaInicialDo,
  etapasDoTipo,
  etapaSugerida,
  gatilhoDeExemplo,
  gatilhoNovo,
  LIMITES_DO_GATILHO,
  OPCOES_DE_ACAO,
  OPCOES_DE_AUTONOMIA,
  OPCOES_DE_DIRECAO,
  OPCOES_DE_QUANDO,
  QUANDO,
  reguaDePosVenda,
  resumoDoGatilho,
  ROTULO_DO_NOVO_GATILHO,
  temEtapaOpcional,
  TIPOS_DE_ACAO,
  trocarQuandoDoGatilho,
  UNIDADES_DE_ESPERA,
  validarGatilhos,
} from '../../lib/automacoes-do-funil';
import { HistoricoDasAutomacoes } from './historico-das-automacoes';

/**
 * Uma ação do gatilho: o tipo fixo, a autonomia e os campos dele.
 *
 * @param {{
 *   acao: import('../../api/automacoes.api').AcaoDoGatilho,
 *   idBase: string,
 *   erroDe: (campo: string) => string | null,
 *   templates: { id: string, nome: string, categoria: string }[],
 *   usuarios: { id: string, nome: string }[],
 *   onMudar: (parcial: object) => void,
 *   onRemover: () => void,
 * }} props
 */
function EditorDaAcao({ acao, idBase, erroDe, templates, usuarios, onMudar, onRemover }) {
  const ehTarefa = acao.tipo === TIPOS_DE_ACAO.CRIAR_TAREFA;

  return (
    <div className="grid gap-3 rounded-md border border-border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">
          {ehTarefa ? 'Criar tarefa' : 'Enviar template do WhatsApp'}
        </span>
        <Button
          aria-label="Remover ação"
          onClick={onRemover}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>

      <CampoForm id={`${idBase}-autonomia`} label="Autonomia">
        {(controle) => (
          <SelectSimples
            {...controle}
            onChange={(valor) => onMudar({ autonomia: valor })}
            opcoes={[...OPCOES_DE_AUTONOMIA]}
            value={acao.autonomia}
          />
        )}
      </CampoForm>

      {ehTarefa ? (
        <>
          <CampoForm erro={erroDe('titulo')} id={`${idBase}-titulo`} label="Título" obrigatorio>
            {(controle) => (
              <Input
                {...controle}
                maxLength={LIMITES_DO_GATILHO.TITULO}
                onChange={(event) => onMudar({ titulo: event.target.value })}
                placeholder="Ligar para o cliente"
                value={acao.titulo}
              />
            )}
          </CampoForm>
          <div className="grid gap-3 sm:grid-cols-2">
            <CampoForm
              ajuda="0 = no mesmo dia"
              erro={erroDe('prazoEmDias')}
              id={`${idBase}-prazo`}
              label="Prazo (dias)"
            >
              {(controle) => (
                <Input
                  {...controle}
                  inputMode="numeric"
                  max={LIMITES_DO_GATILHO.PRAZO_MAXIMO_DIAS}
                  min={0}
                  onChange={(event) => onMudar({ prazoEmDias: event.target.value })}
                  type="number"
                  value={String(acao.prazoEmDias)}
                />
              )}
            </CampoForm>
            <CampoForm
              erro={erroDe('responsavelId')}
              id={`${idBase}-responsavel`}
              label="Responsável"
            >
              {(controle) => (
                <SelectSimples
                  {...controle}
                  onChange={(valor) => onMudar({ responsavelId: valor || null })}
                  opcoes={usuarios.map((usuario) => ({ valor: usuario.id, rotulo: usuario.nome }))}
                  value={acao.responsavelId ?? ''}
                  vazio="Sem responsável"
                />
              )}
            </CampoForm>
          </div>
        </>
      ) : (
        <CampoForm
          ajuda="Só template aprovado pela Meta: é o único que sai fora da janela de 24 h."
          erro={erroDe('templateId')}
          id={`${idBase}-template`}
          label="Template"
          obrigatorio
        >
          {(controle) => (
            <SelectSimples
              {...controle}
              onChange={(valor) => onMudar({ templateId: valor })}
              opcoes={templates.map((template) => ({
                valor: template.id,
                rotulo: `${template.nome} (${template.categoria === 'marketing' ? 'marketing' : 'utilidade'})`,
              }))}
              placeholder={
                templates.length === 0 ? 'Nenhum template aprovado' : 'Escolha o template'
              }
              value={acao.templateId}
            />
          )}
        </CampoForm>
      )}
    </div>
  );
}

/**
 * As ações de um gatilho. Elas não têm id, então cada linha ganha uma chave própria: assim sai a
 * ação removida, não a última.
 *
 * @param {{ gatilho: import('../../api/automacoes.api').GatilhoDeEtapa, idBase: string,
 *   erroDe: (campo: string) => string | null, templates: object[], usuarios: object[],
 *   onMudar: (indice: number, parcial: object) => void, onRemover: (indice: number) => void }} props
 */
function AcoesDoGatilho({ gatilho, idBase, erroDe, templates, usuarios, onMudar, onRemover }) {
  const { chaves, remover } = useChavesDaLista(gatilho.acoes.length);

  return (
    <ListaQueAbre className="-mb-3" ordem={chaves}>
      {gatilho.acoes.map((acao, j) => (
        <ItemRecolhivel as="li" className="pb-3" data-item-animado={chaves[j]} key={chaves[j]}>
          <EditorDaAcao
            acao={acao}
            erroDe={(campo) => erroDe(`${j}.${campo}`)}
            idBase={`${idBase}-acao-${j}`}
            onMudar={(parcial) => onMudar(j, parcial)}
            onRemover={() => {
              remover(j);
              onRemover(j);
            }}
            templates={templates}
            usuarios={usuarios}
          />
        </ItemRecolhivel>
      ))}
    </ListaQueAbre>
  );
}

/** O nome do campo da etapa muda com o tipo: o ganho e o silêncio têm um papel diferente. */
const ROTULO_DA_ETAPA = Object.freeze({
  [QUANDO.ENTROU_NA_ETAPA]: 'Etapa',
  [QUANDO.GANHO]: 'Etapa de ganho',
  [QUANDO.SEM_RESPOSTA]: 'Enquanto o negócio estiver na etapa',
  [QUANDO.DATA_DO_CAMPO]: 'Só para quem está na etapa',
  [QUANDO.SEM_INTERACAO]: 'Só para quem está na etapa',
});

const AJUDA_DO_TIPO = Object.freeze({
  [QUANDO.GANHO]:
    'A mensagem sai depois da espera, se o negócio continuar ganho. Reabrir o negócio ou o cliente responder cancela.',
  [QUANDO.SEM_RESPOSTA]:
    'Conta do último recado da equipe sem resposta. Para quando o cliente responde, e fora da janela de 24 h só sai template aprovado.',
  [QUANDO.DATA_DO_CAMPO]:
    'Conferido uma vez por dia, a partir das 9 h, uma vez por pessoa e data. Vale para quem tem negócio neste funil.',
  [QUANDO.SEM_INTERACAO]:
    'Para quem tem negócio neste funil e já escreveu pelo WhatsApp. Há um teto de envios por dia, para não disparar a base de uma vez.',
});

/**
 * Um campo numérico do gatilho.
 *
 * @param {{ id: string, label: string, erro: string | null, valor: unknown, min: number,
 *   max: number, ajuda?: string, onMudar: (valor: string) => void }} props
 */
function CampoNumero({ id, label, erro, valor, min, max, ajuda, onMudar }) {
  return (
    <CampoForm ajuda={ajuda} erro={erro} id={id} label={label} obrigatorio>
      {(controle) => (
        <Input
          {...controle}
          inputMode="numeric"
          max={max}
          min={min}
          onChange={(event) => onMudar(event.target.value)}
          type="number"
          value={String(valor ?? '')}
        />
      )}
    </CampoForm>
  );
}

/**
 * Data do cliente: o campo, quantos dias e se é antes ou depois. Reativação: os dias sem
 * conversa e o intervalo mínimo por pessoa. Os dois contam sempre em dias.
 *
 * @param {{
 *   gatilho: import('../../api/automacoes.api').GatilhoDeEtapa,
 *   idBase: string,
 *   erroDe: (campo: string) => string | null,
 *   campos: { chave: string, nome: string }[],
 *   onMudar: (parcial: object) => void,
 * }} props
 */
function CamposEmDias({ gatilho, idBase, erroDe, campos, onMudar }) {
  const ehData = gatilho.quando === QUANDO.DATA_DO_CAMPO;

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {ehData && (
        <CampoForm erro={erroDe('campo')} id={`${idBase}-campo`} label="Campo de data" obrigatorio>
          {(controle) => (
            <SelectSimples
              {...controle}
              onChange={(campo) => onMudar({ campo })}
              opcoes={campos.map((campo) => ({ valor: campo.chave, rotulo: campo.nome }))}
              placeholder="Escolha o campo"
              value={gatilho.campo ?? ''}
            />
          )}
        </CampoForm>
      )}
      <CampoNumero
        erro={erroDe('espera')}
        id={`${idBase}-espera`}
        label={ehData ? 'Quantos dias (0 = no dia)' : 'Sem conversa há (dias)'}
        max={
          ehData
            ? LIMITES_DO_GATILHO.DIAS_DA_DATA_MAXIMO
            : LIMITES_DO_GATILHO.SEM_INTERACAO_MAXIMO_DIAS
        }
        min={ehData ? 0 : LIMITES_DO_GATILHO.SEM_INTERACAO_MINIMO_DIAS}
        onMudar={(quantidade) => onMudar({ espera: { quantidade, unidade: 'dias' } })}
        valor={gatilho.espera?.quantidade}
      />
      {ehData ? (
        <CampoForm id={`${idBase}-direcao`} label="Antes ou depois">
          {(controle) => (
            <SelectSimples
              {...controle}
              onChange={(direcao) => onMudar({ direcao })}
              opcoes={[...OPCOES_DE_DIRECAO]}
              value={gatilho.direcao ?? 'antes'}
            />
          )}
        </CampoForm>
      ) : (
        <CampoNumero
          ajuda="Por pessoa."
          erro={erroDe('intervaloMinimoDias')}
          id={`${idBase}-intervalo`}
          label="Intervalo mínimo (dias)"
          max={LIMITES_DO_GATILHO.INTERVALO_MAXIMO_DIAS}
          min={LIMITES_DO_GATILHO.INTERVALO_MINIMO_DIAS}
          onMudar={(intervaloMinimoDias) => onMudar({ intervaloMinimoDias })}
          valor={gatilho.intervaloMinimoDias}
        />
      )}
    </div>
  );
}

/**
 * A espera dos gatilhos por tempo (quantidade + unidade) e, no follow-up, o máximo de follow-ups.
 *
 * @param {{
 *   gatilho: import('../../api/automacoes.api').GatilhoDeEtapa,
 *   idBase: string,
 *   erroDe: (campo: string) => string | null,
 *   teto: number,
 *   onMudar: (parcial: object) => void,
 * }} props
 */
function CamposDeTempo({ gatilho, idBase, erroDe, teto, onMudar }) {
  const ehGanho = gatilho.quando === QUANDO.GANHO;

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <CampoForm
        erro={erroDe('espera')}
        id={`${idBase}-espera`}
        label={ehGanho ? 'Enviar depois de' : 'Sem resposta há'}
        obrigatorio
      >
        {(controle) => (
          <Input
            {...controle}
            inputMode="numeric"
            min={0}
            onChange={(event) =>
              onMudar({ espera: { ...gatilho.espera, quantidade: event.target.value } })
            }
            type="number"
            value={String(gatilho.espera?.quantidade ?? '')}
          />
        )}
      </CampoForm>
      <CampoForm id={`${idBase}-unidade`} label="Unidade">
        {(controle) => (
          <SelectSimples
            {...controle}
            onChange={(unidade) => onMudar({ espera: { ...gatilho.espera, unidade } })}
            opcoes={[...UNIDADES_DE_ESPERA]}
            value={gatilho.espera?.unidade ?? 'dias'}
          />
        )}
      </CampoForm>
      {!ehGanho && (
        <CampoForm
          ajuda="Por pessoa, até ela responder."
          erro={erroDe('maximoDeFollowUps')}
          id={`${idBase}-maximo`}
          label="Máximo de follow-ups"
        >
          {(controle) => (
            <Input
              {...controle}
              inputMode="numeric"
              max={teto}
              min={1}
              onChange={(event) => onMudar({ maximoDeFollowUps: event.target.value })}
              type="number"
              value={String(gatilho.maximoDeFollowUps ?? '')}
            />
          )}
        </CampoForm>
      )}
    </div>
  );
}

/**
 * @param {{
 *   pipelineId: string,
 *   dados: import('../../api/automacoes.api').GatilhosDoFunil,
 * }} props  montado com `key` da versão: cada versão salva parte do servidor
 */
function EditorDosGatilhos({ pipelineId, dados }) {
  const salvar = useSalvarGatilhosDoFunil(pipelineId);
  const { usuarios } = useUsuarios();
  const [gatilhos, setGatilhos] = useState(dados.gatilhos);
  const [limite, setLimite] = useState(String(dados.mensagensPorPessoaPorDia));
  const [errosCliente, setErrosCliente] = useState({});
  const [aviso, setAviso] = useState(null);
  const funil = dados.opcoes.funis.find((item) => item.id === pipelineId);
  const etapas = funil?.etapas ?? [];
  const { templates, travas } = dados.opcoes;
  const sugerida = etapaSugerida(etapas);

  /** @param {string} chave */
  const erroDe = (chave) => errosCliente[chave] ?? getFieldError(salvar.error, chave);

  /** @param {number} i @param {(gatilho: any) => any} mudar */
  const mudarGatilho = (i, mudar) =>
    setGatilhos((atuais) => atuais.map((gatilho, j) => (j === i ? mudar(gatilho) : gatilho)));

  /** @param {number} i @param {number} j @param {object} parcial */
  const mudarAcao = (i, j, parcial) =>
    mudarGatilho(i, (gatilho) => ({
      ...gatilho,
      acoes: gatilho.acoes.map((acao, k) => (k === j ? { ...acao, ...parcial } : acao)),
    }));

  function handleSalvar() {
    const erros = validarGatilhos(gatilhos);

    setErrosCliente(erros);

    if (Object.keys(erros).length > 0) {
      return;
    }

    salvar
      .mutateAsync({
        gatilhos: corpoDosGatilhos(gatilhos),
        mensagensPorPessoaPorDia: Number(limite),
        versaoAtual: dados.versao,
      })
      .then(() => setAviso('Gatilhos salvos. Valem daqui para frente.'))
      .catch(() => {});
  }

  return (
    <div className="flex flex-col gap-4">
      <Surge primeiro visivel={gatilhos.length === 0}>
        <EmptyState
          action={
            sugerida && (
              <Button
                onClick={() => setGatilhos([gatilhoDeExemplo(pipelineId, sugerida, templates)])}
                size="sm"
                type="button"
              >
                Usar este exemplo
              </Button>
            )
          }
          description={
            sugerida
              ? `Exemplo: quando o negócio entrar em "${sugerida.nome}", criar uma tarefa de acompanhamento e enviar um template ao cliente.`
              : 'Este funil não tem etapas abertas.'
          }
          icon={Zap}
          title="Nenhum gatilho neste funil"
        />
      </Surge>

      <ListaQueAbre className="-mb-4" ordem={gatilhos.map((gatilho) => gatilho.id)}>
        {gatilhos.map((gatilho, i) => {
          const idBase = `gatilho-${gatilho.id}`;

          return (
            <ItemRecolhivel
              as="li"
              className="pb-4"
              data-item-animado={gatilho.id}
              key={gatilho.id}
            >
              <Card as="section" className="flex flex-col gap-3 p-4" layout="plain">
                <div className="grid gap-3 sm:grid-cols-2">
                  <CampoForm id={`${idBase}-quando`} label="Quando">
                    {(controle) => (
                      <SelectSimples
                        {...controle}
                        onChange={(quando) =>
                          mudarGatilho(i, (atual) => trocarQuandoDoGatilho(atual, quando, etapas))
                        }
                        opcoes={[...OPCOES_DE_QUANDO]}
                        value={gatilho.quando ?? QUANDO.ENTROU_NA_ETAPA}
                      />
                    )}
                  </CampoForm>
                  <CampoForm
                    erro={erroDe(`gatilhos.${i}.etapa`)}
                    id={`${idBase}-etapa`}
                    label={ROTULO_DA_ETAPA[gatilho.quando ?? QUANDO.ENTROU_NA_ETAPA]}
                    obrigatorio={!temEtapaOpcional(gatilho.quando)}
                  >
                    {(controle) => (
                      <SelectSimples
                        {...controle}
                        onChange={(valor) =>
                          mudarGatilho(i, (atual) => ({ ...atual, etapa: valor }))
                        }
                        opcoes={etapasDoTipo(etapas, gatilho.quando).map((etapa) => ({
                          valor: etapa.chave,
                          rotulo: etapa.nome,
                        }))}
                        placeholder="Escolha a etapa"
                        value={gatilho.etapa}
                        vazio={
                          temEtapaOpcional(gatilho.quando)
                            ? 'Qualquer (aberto ou ganho)'
                            : undefined
                        }
                      />
                    )}
                  </CampoForm>
                </div>
                {/* Sem `gap` entre os dois: o do cartão apareceria antes do painel abrir. */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-sm" htmlFor={`${idBase}-ativo`}>
                      <Switch
                        checked={gatilho.ativo}
                        id={`${idBase}-ativo`}
                        onCheckedChange={(ativo) =>
                          mudarGatilho(i, (atual) => ({ ...atual, ativo }))
                        }
                      />
                      Ligado
                    </label>
                    <Button
                      onClick={() => setGatilhos((atuais) => atuais.filter((_, j) => j !== i))}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      <Trash2 aria-hidden="true" />
                      Remover gatilho
                    </Button>
                  </div>
                  <Recolhivel
                    aberto={Boolean(gatilho.quando) && gatilho.quando !== QUANDO.ENTROU_NA_ETAPA}
                  >
                    <AlturaNaTroca chave={gatilho.quando ?? QUANDO.ENTROU_NA_ETAPA}>
                      <TrocaDeConteudo
                        chave={gatilho.quando ?? QUANDO.ENTROU_NA_ETAPA}
                        className="grid gap-3 pt-3"
                        deslocar={false}
                      >
                        {temEtapaOpcional(gatilho.quando) ? (
                          <CamposEmDias
                            campos={dados.opcoes.camposDeData ?? []}
                            erroDe={(campo) => erroDe(`gatilhos.${i}.${campo}`)}
                            gatilho={gatilho}
                            idBase={idBase}
                            onMudar={(parcial) =>
                              mudarGatilho(i, (atual) => ({ ...atual, ...parcial }))
                            }
                          />
                        ) : (
                          <CamposDeTempo
                            erroDe={(campo) => erroDe(`gatilhos.${i}.${campo}`)}
                            gatilho={gatilho}
                            idBase={idBase}
                            onMudar={(parcial) =>
                              mudarGatilho(i, (atual) => ({ ...atual, ...parcial }))
                            }
                            teto={travas.followUpsTeto ?? LIMITES_DO_GATILHO.FOLLOW_UPS_TETO}
                          />
                        )}
                        <p className="text-xs text-muted-foreground">
                          {AJUDA_DO_TIPO[gatilho.quando]}
                          {gatilho.quando === QUANDO.SEM_INTERACAO &&
                            travas.reativacoesPorDia &&
                            ` No máximo ${travas.reativacoesPorDia} por gatilho em 24 h.`}
                        </p>
                      </TrocaDeConteudo>
                    </AlturaNaTroca>
                  </Recolhivel>
                </div>

                <p className="meta-label text-muted-foreground">Faça</p>
                <Surge gap={3} visivel={Boolean(erroDe(`gatilhos.${i}.acoes`))}>
                  <FieldError className="text-sm" message={erroDe(`gatilhos.${i}.acoes`)} />
                </Surge>
                <AcoesDoGatilho
                  erroDe={(campo) => erroDe(`gatilhos.${i}.acoes.${campo}`)}
                  gatilho={gatilho}
                  idBase={idBase}
                  onMudar={(j, parcial) => mudarAcao(i, j, parcial)}
                  onRemover={(j) =>
                    mudarGatilho(i, (atual) => ({
                      ...atual,
                      acoes: atual.acoes.filter((_, k) => k !== j),
                    }))
                  }
                  templates={templates}
                  usuarios={usuarios}
                />
                <Surge
                  className="flex flex-wrap gap-2"
                  gap={3}
                  visivel={gatilho.acoes.length < LIMITES_DO_GATILHO.ACOES}
                >
                  {OPCOES_DE_ACAO.map(({ valor, rotulo }) => (
                    <Button
                      key={valor}
                      onClick={() =>
                        mudarGatilho(i, (atual) => ({
                          ...atual,
                          acoes: [...atual.acoes, acaoNova(valor)],
                        }))
                      }
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      <Plus aria-hidden="true" />
                      {rotulo}
                    </Button>
                  ))}
                </Surge>
              </Card>
            </ItemRecolhivel>
          );
        })}
      </ListaQueAbre>

      {etapas.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {OPCOES_DE_QUANDO.map(({ valor }) => (
            <Button
              key={valor}
              onClick={() =>
                setGatilhos((atuais) => [
                  ...atuais,
                  gatilhoNovo(
                    pipelineId,
                    valor === QUANDO.ENTROU_NA_ETAPA
                      ? (sugerida?.chave ?? '')
                      : etapaInicialDo(etapas, valor),
                    undefined,
                    valor,
                  ),
                ])
              }
              size="sm"
              type="button"
              variant="outline"
            >
              <Plus aria-hidden="true" />
              {ROTULO_DO_NOVO_GATILHO[valor]}
            </Button>
          ))}
          {etapas.some((etapa) => etapa.categoria === 'ganho') && (
            <Button
              onClick={() => {
                setGatilhos((atuais) => [...atuais, ...reguaDePosVenda(pipelineId, etapas)]);
                setAviso('Régua criada desligada: escolha os templates, ligue e salve.');
              }}
              size="sm"
              type="button"
              variant="outline"
            >
              <Plus aria-hidden="true" />
              Régua D+0, D+3, D+7
            </Button>
          )}
        </div>
      )}

      <div className="max-w-xs">
        <CampoForm
          ajuda={`Vale para todas as automações. Máximo de ${travas.mensagensPorPessoaTeto}.`}
          erro={erroDe('configuracao.mensagensPorPessoaPorDia')}
          id={`gatilhos-${pipelineId}-limite`}
          label="Mensagens automáticas por pessoa por dia"
        >
          {(controle) => (
            <Input
              {...controle}
              inputMode="numeric"
              max={travas.mensagensPorPessoaTeto}
              min={0}
              onChange={(event) => setLimite(event.target.value)}
              type="number"
              value={limite}
            />
          )}
        </CampoForm>
      </div>

      <p className="text-xs text-muted-foreground">
        Sempre valem: o mesmo gatilho não roda de novo no mesmo negócio em {travas.lacoMinutos}{' '}
        minutos; mensagem não vai para quem pediu para sair; fora da janela de 24 h só sai template
        aprovado; mensagem por tempo só sai no horário de atendimento; a resposta do cliente cancela
        o que estava pendente nos gatilhos por tempo (os de entrada na etapa seguem); ação que pede
        aprovação vence em {travas.aprovacaoHoras} h.
      </p>

      <Surge visivel={Boolean(salvar.error) && !Object.keys(errosCliente).length}>
        <ApiErrorAlert
          error={salvar.error}
          id={`gatilhos-${pipelineId}-erro`}
          title="Não foi possível salvar os gatilhos"
        />
      </Surge>

      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />

      <div className="flex justify-end">
        <Button
          aria-busy={salvar.isPending}
          disabled={salvar.isPending}
          loading={salvar.isPending}
          loadingText="Salvando…"
          onClick={handleSalvar}
          type="button"
        >
          Salvar gatilhos
        </Button>
      </div>
    </div>
  );
}

/**
 * Seção "Gatilhos por etapa" da aba Automações.
 *
 * @param {{ pipeline: import('../../api/pipelines.api').Pipeline, podeEditar: boolean }} props
 *   `podeEditar`: só o DONO grava (o back recusa os demais)
 */
export function GatilhosDoFunil({ pipeline, podeEditar }) {
  const consulta = useGatilhosDoFunil(pipeline.id);
  const dados = consulta.data;
  const [esperou] = useState(!dados);

  let conteudo;

  if (consulta.error) {
    conteudo = <ApiErrorAlert error={consulta.error} id={`gatilhos-${pipeline.id}-leitura`} />;
  } else if (!dados) {
    conteudo = (
      <div aria-busy="true" className="grid gap-2">
        <Skeleton className="h-24" />
        <Skeleton className="h-10" />
      </div>
    );
  } else if (podeEditar) {
    conteudo = (
      <div className={esperou ? 'flow-aparece' : undefined}>
        <EditorDosGatilhos dados={dados} key={dados.versao} pipelineId={pipeline.id} />
      </div>
    );
  } else {
    const nomeDaEtapa = new Map(
      (dados.opcoes.funis.find((item) => item.id === pipeline.id)?.etapas ?? []).map((etapa) => [
        etapa.chave,
        etapa.nome,
      ]),
    );

    conteudo =
      dados.gatilhos.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum gatilho neste funil.</p>
      ) : (
        <ul className="grid gap-1 text-sm">
          {dados.gatilhos.map((gatilho) => (
            <li key={gatilho.id}>
              {resumoDoGatilho(gatilho, nomeDaEtapa)}
              {!gatilho.ativo && <span className="text-muted-foreground"> (desligado)</span>}
            </li>
          ))}
        </ul>
      );
  }

  return (
    <section className="grid gap-3" data-tour="funil-editor-gatilhos">
      <div className="grid gap-1">
        <h3 className="meta-label text-muted-foreground">Gatilhos por etapa</h3>
        <p className="text-sm text-muted-foreground">
          Quando um negócio entra numa etapa, é ganho, o lead para de responder ou chega uma data, o
          CRM faz sozinho o que você configurar aqui.
          {!podeEditar && ' Só o proprietário altera.'}
        </p>
      </div>
      <AlturaNaTroca chave={dados ? 'pronto' : consulta.error ? 'erro' : 'carregando'}>
        {conteudo}
      </AlturaNaTroca>
      {dados && (
        <HistoricoDasAutomacoes
          etapas={dados.opcoes.funis.find((item) => item.id === pipeline.id)?.etapas ?? []}
          pipelineId={pipeline.id}
          podeDecidir={podeEditar}
          templates={dados.opcoes.templates}
        />
      )}
    </section>
  );
}
