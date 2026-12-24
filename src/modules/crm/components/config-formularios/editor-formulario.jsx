/**
 * @file Editor de um formulário: dados, perguntas (seções e campos), termo e alertas (FM5, que
 * precisam do schema em `campos`). Tudo é rascunho até "Salvar"; publicar grava uma versão nova
 * a partir do salvo. Montado com a `key` do `atualizadoEm`: depois de salvar, recomeça da
 * resposta.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { CircleAlert } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CampoForm } from '@/components/campo-form';
import { Surge } from '@/components/motion/surge';
import { PageHeader } from '@/components/page-header';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

import { useRegistrarRascunhoConfig } from '../../hooks/use-rascunho-config';
import {
  corpoDoPut,
  dadosDoForm,
  formularioMudou,
  itensIndisponiveis,
  pendenciasParaPublicar,
  rascunhoDoForm,
  situacaoDoFormulario,
  TERMO_SUGERIDO,
  VALIDADE,
  validarNoCliente,
} from '../../lib/formularios';
import { ControleTravado } from '../controle-travado';
import { ListaDeErros } from '../lista-de-erros';
import { AlertasDoFormulario } from './alertas-do-formulario';
import { ID_ADICIONAR_PERGUNTA, SecoesDoFormulario } from './secoes-do-formulario';
import { TRILHA } from './trilha';
import { VersoesDoFormulario } from './versoes-do-formulario';

const MOTIVO_NADA_NOVO = 'A versão publicada já é igual ao rascunho.';
const MOTIVO_PENDENTE = 'Complete o que falta para publicar.';
const ID_TERMO = 'formulario-termo';
const CAMPO_DA_PENDENCIA = Object.freeze({
  perguntas: ID_ADICIONAR_PERGUNTA,
  termo: ID_TERMO,
});
const TITULO = 'text-sm font-semibold';
const COM_ERRO = '[aria-invalid="true"], [data-com-erro] button[aria-expanded]';
const SEM_ERROS = Object.freeze({ dados: {}, porItem: {}, porAlerta: {}, geral: null });

/** Põe o foco no controle, no meio da tela: a barra de salvar cobre o pé da página. */
function irPara(id) {
  const alvo = document.getElementById(id);

  alvo?.scrollIntoView({ block: 'center' });
  alvo?.focus({ preventScroll: true });
}

/**
 * Editor de um formulário: perguntas na coluna principal; ajustes, termo, alertas (FM5, que
 * precisam do schema em `campos`) e versões ao lado, ou abaixo em tela estreita. Tudo é
 * rascunho até "Salvar"; publicar grava uma versão nova a partir do salvo.
 * Montado com a `key` do `atualizadoEm`: depois de salvar, recomeça da resposta.
 *
 * @param {{
 *   detalhe: import('../../lib/formularios').DetalheDoFormulario,
 *   elegiveis: import('../../lib/formularios').CampoElegivel[],
 *   campos: import('../../types').Campo[],
 *   falha: {
 *     error: unknown,
 *     publicando: boolean,
 *     erros: import('../../lib/formularios').ErrosDoFormulario,
 *   } | null,
 *   ocupado: boolean,
 *   nomePorId: Map<string, string>,
 *   onGravar: (pedido: {
 *     corpo: object | null,
 *     rascunho: import('../../lib/formularios').RascunhoNoForm,
 *     publicarDepois: boolean,
 *   }) => void,
 *   onMudou: () => void,
 * }} props
 */
export function EditorFormulario({
  detalhe,
  elegiveis,
  campos,
  falha,
  ocupado,
  nomePorId,
  onGravar,
  onMudou,
}) {
  const [dados, setDados] = useState(() => dadosDoForm(detalhe));
  const [rascunho, setRascunho] = useState(() => rascunhoDoForm(detalhe.rascunho, campos));
  const [errosLocais, setErrosLocais] = useState(SEM_ERROS);
  const formRef = useRef(null);
  const inicial = useMemo(
    () => corpoDoPut(dadosDoForm(detalhe), rascunhoDoForm(detalhe.rascunho, campos), campos),
    [detalhe, campos],
  );
  const corpo = corpoDoPut(dados, rascunho, campos);
  const mudou = formularioMudou(inicial, corpo);

  useRegistrarRascunhoConfig(mudou);

  const indisponiveis = itensIndisponiveis(rascunho, elegiveis);
  const situacao = situacaoDoFormulario(detalhe);
  const nadaNovo = !mudou && Boolean(detalhe.versaoAtual) && !detalhe.alteracoesNaoPublicadas;
  const pendencias = pendenciasParaPublicar(rascunho);
  const motivoTravado = nadaNovo
    ? MOTIVO_NADA_NOVO
    : pendencias.length > 0
      ? MOTIVO_PENDENTE
      : null;
  const erros = falha?.erros;
  const erroDe = (campo) => errosLocais.dados[campo] ?? erros?.dados[campo] ?? null;

  const totalDeItens = rascunho.secoes.reduce((total, secao) => total + secao.itens.length, 0);

  // O campo com erro pode estar na outra coluna ou bem abaixo, no celular.
  useEffect(() => {
    formRef.current?.querySelector(COM_ERRO)?.focus();
  }, [errosLocais, falha]);

  function limpar() {
    setErrosLocais(SEM_ERROS);
    onMudou();
  }

  function mudarDado(campo, valor) {
    setDados((atuais) => ({ ...atuais, [campo]: valor }));
    limpar();
  }

  function mudarRascunho(proximo) {
    setRascunho(proximo);
    limpar();
  }

  function gravar(publicarDepois) {
    const validacao = validarNoCliente(dados, rascunho, elegiveis, campos);

    if (
      Object.keys(validacao.dados).length > 0 ||
      Object.keys(validacao.porItem).length > 0 ||
      Object.keys(validacao.porAlerta).length > 0 ||
      validacao.geral
    ) {
      setErrosLocais(validacao);

      return;
    }

    onGravar({ corpo: mudou ? corpo : null, rascunho, publicarDepois });
  }

  return (
    <Form
      className="@container grid grid-cols-[minmax(0,1fr)]"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        gravar(false);
      }}
      ref={formRef}
    >
      <PageHeader
        description={situacao}
        title={dados.nome.trim() || 'Formulário sem nome'}
        trail={TRILHA}
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        {errosLocais.geral && (
          <Alert icon={CircleAlert} variant="destructive">
            {errosLocais.geral}
          </Alert>
        )}
        <ApiErrorAlert
          error={falha?.error}
          id="formulario-gravar-erro"
          title={falha?.publicando ? 'Não foi possível publicar' : 'Não foi possível salvar'}
        />
        <ListaDeErros mensagens={erros?.outros ?? []} />

        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_21rem]">
          <section aria-labelledby="formulario-perguntas-titulo" className="grid min-w-0 gap-4">
            <h2 className={TITULO} id="formulario-perguntas-titulo">
              Perguntas
              <span className="ml-2 font-normal text-muted-foreground tabular-nums">
                {totalDeItens}
              </span>
            </h2>
            <CampoForm
              ajuda="Aparece antes das perguntas."
              erro={erros?.introducao}
              id="formulario-introducao"
              label="Introdução"
            >
              {(controle) => (
                <Textarea
                  {...controle}
                  className="min-h-16 bg-card wrap-anywhere"
                  onChange={(event) =>
                    mudarRascunho({ ...rascunho, introducao: event.target.value })
                  }
                  rows={2}
                  value={rascunho.introducao}
                />
              )}
            </CampoForm>

            <SecoesDoFormulario
              elegiveis={elegiveis}
              erroDasSecoes={erros?.secoes ?? null}
              errosPorItem={{ ...erros?.porItem, ...errosLocais.porItem }}
              errosPorSecao={erros?.porSecao ?? {}}
              indisponiveis={indisponiveis}
              onChange={mudarRascunho}
              rascunho={rascunho}
            />
          </section>

          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
            <Card
              aria-labelledby="formulario-ajustes-titulo"
              as="section"
              className="grid gap-4 p-4"
              layout="plain"
            >
              <h2 className={TITULO} id="formulario-ajustes-titulo">
                Ajustes
              </h2>
              <CampoForm erro={erroDe('nome')} id="formulario-nome" label="Nome" obrigatorio>
                {(controle) => (
                  <Input
                    {...controle}
                    onChange={(event) => mudarDado('nome', event.target.value)}
                    value={dados.nome}
                  />
                )}
              </CampoForm>
              <CampoForm
                erro={erroDe('validadeDias')}
                id="formulario-validade"
                label="Validade do link (dias)"
                obrigatorio
              >
                {(controle) => (
                  <Input
                    {...controle}
                    className="w-32 tabular-nums"
                    inputMode="numeric"
                    max={VALIDADE.MAXIMO}
                    min={VALIDADE.MINIMO}
                    onChange={(event) => mudarDado('validadeDias', event.target.value)}
                    type="number"
                    value={dados.validadeDias}
                  />
                )}
              </CampoForm>
              <div className="grid gap-1.5">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="formulario-ativo">Ativo</Label>
                  <Switch
                    aria-describedby="formulario-ativo-ajuda"
                    checked={dados.ativo}
                    id="formulario-ativo"
                    onCheckedChange={(ativo) => mudarDado('ativo', ativo)}
                  />
                </div>
                <p className="text-xs text-muted-foreground" id="formulario-ativo-ajuda">
                  Inativo, o formulário fica guardado, mas não é oferecido para envio.
                </p>
              </div>
              <CampoForm erro={erroDe('descricao')} id="formulario-descricao" label="Descrição">
                {(controle) => (
                  <Textarea
                    {...controle}
                    className="min-h-16 wrap-anywhere"
                    onChange={(event) => mudarDado('descricao', event.target.value)}
                    rows={2}
                    value={dados.descricao}
                  />
                )}
              </CampoForm>
              <div className="flex flex-col gap-2">
                <CampoForm
                  ajuda="Obrigatório para publicar. A pessoa aceita este texto antes de enviar."
                  erro={erros?.termo}
                  id={ID_TERMO}
                  label="Termo de aceite"
                >
                  {(controle) => (
                    <Textarea
                      {...controle}
                      className="wrap-anywhere"
                      onChange={(event) =>
                        mudarRascunho({ ...rascunho, termo: event.target.value })
                      }
                      placeholder="Ex.: Autorizo o uso dos meus dados para o atendimento."
                      rows={3}
                      value={rascunho.termo}
                    />
                  )}
                </CampoForm>
                <Surge gap={2} visivel={!rascunho.termo.trim()}>
                  <Button
                    onClick={() => {
                      mudarRascunho({ ...rascunho, termo: TERMO_SUGERIDO });
                      irPara(ID_TERMO);
                    }}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Usar texto sugerido
                  </Button>
                </Surge>
              </div>
            </Card>

            <AlertasDoFormulario
              campos={campos}
              erroGeral={erros?.alertas ?? null}
              errosPorAlerta={{ ...erros?.porAlerta, ...errosLocais.porAlerta }}
              onChange={mudarRascunho}
              rascunho={rascunho}
            />

            <VersoesDoFormulario formulario={detalhe} nomePorId={nomePorId} />
          </div>
        </div>

        <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/95 px-4 py-3 shadow-md backdrop-blur">
          <div className="grid min-w-0 gap-1.5 text-xs text-muted-foreground">
            {(mudou || pendencias.length === 0) && (
              <p>
                {mudou
                  ? 'Você tem alterações não salvas neste formulário.'
                  : nadaNovo
                    ? 'Nenhuma alteração pendente.'
                    : 'Rascunho pronto para publicar uma nova versão.'}
              </p>
            )}
            {pendencias.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span>Falta para publicar:</span>
                {pendencias.map(({ parte, rotulo }, indice) => (
                  <Button
                    className={indice > 0 ? 'max-sm:hidden' : undefined}
                    key={parte}
                    onClick={() => irPara(CAMPO_DA_PENDENCIA[parte])}
                    size="xs"
                    type="button"
                    variant="outline"
                  >
                    {rotulo}
                  </Button>
                ))}
                {pendencias.length > 1 && (
                  <span className="sm:hidden">e mais {pendencias.length - 1}</span>
                )}
              </div>
            )}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button
              aria-busy={ocupado}
              disabled={!mudou || ocupado}
              loading={ocupado}
              size="sm"
              type="submit"
              variant="outline"
            >
              Salvar
            </Button>
            <ControleTravado motivo={motivoTravado} motivoId="formulario-publicar-motivo">
              <Button
                aria-busy={ocupado}
                aria-describedby={motivoTravado ? 'formulario-publicar-motivo' : undefined}
                className={motivoTravado ? 'pointer-events-none' : undefined}
                disabled={Boolean(motivoTravado) || ocupado}
                loading={ocupado}
                onClick={() => gravar(true)}
                size="sm"
                type="button"
              >
                {mudou ? 'Salvar e publicar' : 'Publicar'}
              </Button>
            </ControleTravado>
          </div>
        </div>
      </div>
    </Form>
  );
}
