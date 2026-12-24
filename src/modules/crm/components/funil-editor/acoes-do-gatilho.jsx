/**
 * @file O que uma automação faz: criar tarefa ou enviar uma mensagem aprovada do WhatsApp, e quem
 * faz ("Quem envia?").
 */
import { Plus, Trash2 } from 'lucide-react';

import { CampoForm } from '@/components/campo-form';
import { FieldError } from '@/components/field-error';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { useChavesDaLista } from '@/components/motion/use-chaves-da-lista';
import { SelectSimples } from '@/components/select-simples';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import {
  acaoNova,
  LIMITES_DO_GATILHO,
  OPCOES_DE_AUTONOMIA,
  TIPOS_DE_ACAO,
} from '../../lib/automacoes-do-funil';
import { TEXTOS_DAS_AUTOMACOES as T } from '../../lib/automacoes-do-funil-textos';
import { CampoNumero } from './campos-do-gatilho';

/** @param {{ id: string, label: string, valor: string, onMudar: (valor: string) => void }} props */
export function CampoQuemFaz({ id, label, valor, onMudar }) {
  return (
    <CampoForm id={id} label={label}>
      {(controle) => (
        <SelectSimples
          {...controle}
          onChange={onMudar}
          opcoes={[...OPCOES_DE_AUTONOMIA]}
          value={valor}
        />
      )}
    </CampoForm>
  );
}

/**
 * @param {{
 *   id: string,
 *   label?: string,
 *   ajuda?: string | null,
 *   erro: string | null,
 *   templates: { id: string, nome: string, categoria: string }[],
 *   valor: string,
 *   onMudar: (templateId: string) => void,
 * }} props
 */
export function CampoMensagem({
  id,
  label = T.mensagem,
  ajuda = T.ajudaDaMensagem,
  erro,
  templates,
  valor,
  onMudar,
}) {
  return (
    <CampoForm ajuda={ajuda} erro={erro} id={id} label={label} obrigatorio>
      {(controle) => (
        <SelectSimples
          {...controle}
          onChange={onMudar}
          opcoes={templates.map((template) => ({
            valor: template.id,
            rotulo: `${template.nome} (${template.categoria === 'marketing' ? 'marketing' : 'utilidade'})`,
          }))}
          placeholder={templates.length === 0 ? T.semMensagem : T.escolhaMensagem}
          value={valor}
        />
      )}
    </CampoForm>
  );
}

/**
 * @param {{
 *   acao: any,
 *   idBase: string,
 *   erroDe: (campo: string) => string | null,
 *   usuarios: { id: string, nome: string }[],
 *   onMudar: (parcial: object) => void,
 * }} props
 */
function CamposDaTarefa({ acao, idBase, erroDe, usuarios, onMudar }) {
  return (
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
        <CampoNumero
          ajuda={T.noDia}
          erro={erroDe('prazoEmDias')}
          id={`${idBase}-prazo`}
          label="Prazo (dias)"
          max={LIMITES_DO_GATILHO.PRAZO_MAXIMO_DIAS}
          min={0}
          onMudar={(prazoEmDias) => onMudar({ prazoEmDias })}
          valor={acao.prazoEmDias}
        />
        <CampoForm erro={erroDe('responsavelId')} id={`${idBase}-responsavel`} label="Responsável">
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
  );
}

/**
 * As ações não têm id, então cada linha ganha uma chave própria: assim sai a ação removida, não a
 * última. A única ação não se remove: para isso existe "Remover automação".
 *
 * @param {{
 *   acoes: import('../../api/automacoes.api').AcaoDoGatilho[],
 *   idBase: string,
 *   erroDe: (campo: string) => string | null,
 *   templates: { id: string, nome: string, categoria: string }[],
 *   usuarios: { id: string, nome: string }[],
 *   onMudar: (acoes: import('../../api/automacoes.api').AcaoDoGatilho[]) => void,
 * }} props `erroDe('')` é o erro da lista; `erroDe('0.titulo')`, o de um campo
 */
export function AcoesDoGatilho({ acoes, idBase, erroDe, templates, usuarios, onMudar }) {
  const { chaves, remover } = useChavesDaLista(acoes.length);

  return (
    <div className="flex flex-col gap-3">
      <Surge gap={3} primeiro visivel={Boolean(erroDe(''))}>
        <FieldError className="text-sm" message={erroDe('')} />
      </Surge>
      <ListaQueAbre className="-mb-3" ordem={chaves}>
        {acoes.map((acao, j) => {
          const ehTarefa = acao.tipo === TIPOS_DE_ACAO.CRIAR_TAREFA;
          const id = `${idBase}-acao-${j}`;
          const erroDaAcao = (campo) => erroDe(`${j}.${campo}`);
          const mudarAcao = (parcial) =>
            onMudar(acoes.map((atual, k) => (k === j ? { ...atual, ...parcial } : atual)));

          return (
            <ItemRecolhivel as="li" className="pb-3" data-item-animado={chaves[j]} key={chaves[j]}>
              <div className="grid gap-3 rounded-md border border-border p-3">
                <div className="flex min-h-7 items-center justify-between gap-2">
                  <span className="text-sm font-medium">
                    {ehTarefa ? T.tarefa : T.mensagemDoWhatsApp}
                  </span>
                  {acoes.length > 1 && (
                    <Button
                      aria-label={T.removerAcao}
                      className="flow-aparece"
                      onClick={() => {
                        remover(j);
                        onMudar(acoes.filter((_, k) => k !== j));
                      }}
                      size="icon-sm"
                      type="button"
                      variant="ghost"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  )}
                </div>
                {ehTarefa ? (
                  <CamposDaTarefa
                    acao={acao}
                    erroDe={erroDaAcao}
                    idBase={id}
                    onMudar={mudarAcao}
                    usuarios={usuarios}
                  />
                ) : (
                  <CampoMensagem
                    erro={erroDaAcao('templateId')}
                    id={`${id}-template`}
                    onMudar={(templateId) => mudarAcao({ templateId })}
                    templates={templates}
                    valor={acao.templateId}
                  />
                )}
                <CampoQuemFaz
                  id={`${id}-autonomia`}
                  label={ehTarefa ? T.quemCria : T.quemEnvia}
                  onMudar={(autonomia) => mudarAcao({ autonomia })}
                  valor={acao.autonomia}
                />
              </div>
            </ItemRecolhivel>
          );
        })}
      </ListaQueAbre>
      <Surge
        className="flex flex-wrap gap-2"
        gap={3}
        visivel={acoes.length < LIMITES_DO_GATILHO.ACOES}
      >
        {[
          [TIPOS_DE_ACAO.CRIAR_TAREFA, T.adicionarTarefa],
          [TIPOS_DE_ACAO.ENVIAR_TEMPLATE, T.adicionarMensagem],
        ].map(([tipo, rotulo]) => (
          <Button
            key={tipo}
            onClick={() => onMudar([...acoes, acaoNova(tipo)])}
            size="sm"
            type="button"
            variant="outline"
          >
            <Plus aria-hidden="true" />
            {rotulo}
          </Button>
        ))}
      </Surge>
    </div>
  );
}
