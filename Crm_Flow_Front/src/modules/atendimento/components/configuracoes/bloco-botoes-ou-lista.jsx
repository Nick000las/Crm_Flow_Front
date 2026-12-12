/**
 * @file Bloco opcional "Botões ou lista" do passo a passo da rotina (S2-A12, RESP-13): o dono
 * monta até 5 mensagens com botões de resposta rápida ou lista, vê a prévia do WhatsApp, os
 * contadores de limite da Meta e erros que dizem o que fazer. Tudo acessível por teclado.
 */
import { Plus, Trash2 } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Radio } from '@/components/ui/radio';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

import {
  adicionarOpcao,
  alterarOpcao,
  interativaVazia,
  limitesDasInterativas,
  limitesDoTipo,
  removerOpcao,
  TIPOS_DA_INTERATIVA,
  trocarTipo,
  validarInterativa,
} from '../../lib/interativas';
import { TEXTOS_INTERATIVAS as T } from '../../lib/interativas-textos';
import { PreviaWhatsApp } from './previa-whatsapp';

/** Contador "n de limite" que fica vermelho ao passar. */
function Contador({ id, texto, passou }) {
  return (
    <span
      className={cn(
        'text-xs tabular-nums',
        passou ? 'font-medium text-destructive' : 'text-muted-foreground',
      )}
      id={id}
    >
      {texto}
    </span>
  );
}

/**
 * Uma opção (botão ou item): texto com contador e, na lista, a descrição.
 *
 * @param {object} props
 */
function LinhaDaOpcao({
  item,
  opcao,
  posicao,
  prefixo,
  limite,
  erros,
  tentou,
  onChange,
  onRemover,
}) {
  const lista = item.tipo === TIPOS_DA_INTERATIVA.LISTA;
  const numero = posicao + 1;
  const idTitulo = `${prefixo}-titulo`;
  const idDescricao = `${prefixo}-descricao`;
  const erroTitulo = erros?.titulo && (tentou || opcao.titulo.trim() !== '') ? erros.titulo : null;
  const erroDescricao = erros?.descricao;
  const passouTitulo = opcao.titulo.trim().length > limite.titulo;

  return (
    <li className="grid gap-1.5 rounded-lg border border-border p-3">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={idTitulo}>{T.opcaoRotulo(item.tipo, numero)}</Label>
        <div className="flex items-center gap-2">
          <Contador
            id={`${idTitulo}-contador`}
            passou={passouTitulo}
            texto={T.contador(opcao.titulo.trim().length, limite.titulo)}
          />
          <Button
            aria-label={T.removerOpcao(item.tipo, numero)}
            onClick={onRemover}
            size="icon-xs"
            type="button"
            variant="ghost"
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </div>
      <Input
        aria-describedby={`${idTitulo}-contador${erroTitulo ? ` ${idTitulo}-erro` : ''}`}
        aria-invalid={erroTitulo ? true : undefined}
        id={idTitulo}
        name={idTitulo}
        onChange={(evento) => onChange('titulo', evento.target.value)}
        value={opcao.titulo}
      />
      <FieldError id={`${idTitulo}-erro`} message={erroTitulo} />

      {lista && (
        <>
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor={idDescricao}>{T.descricaoRotulo(numero)}</Label>
            <Contador
              id={`${idDescricao}-contador`}
              passou={opcao.descricao.trim().length > limite.descricao}
              texto={T.contador(opcao.descricao.trim().length, limite.descricao)}
            />
          </div>
          <Input
            aria-describedby={`${idDescricao}-contador${erroDescricao ? ` ${idDescricao}-erro` : ''}`}
            aria-invalid={erroDescricao ? true : undefined}
            id={idDescricao}
            name={idDescricao}
            onChange={(evento) => onChange('descricao', evento.target.value)}
            value={opcao.descricao}
          />
          <FieldError id={`${idDescricao}-erro`} message={erroDescricao} />
        </>
      )}
    </li>
  );
}

/**
 * Editor de uma mensagem com a prévia ao lado.
 *
 * @param {object} props
 */
function EditorDaMensagem({ item, indice, prefixo, limites, tentou, onChange, onRemover }) {
  const numero = indice + 1;
  const botoes = item.tipo === TIPOS_DA_INTERATIVA.BOTOES;
  const l = limitesDasInterativas(limites);
  const { opcoes: maximo, titulo: maximoDoTitulo } = limitesDoTipo(item.tipo, l);
  const erros = validarInterativa(item, l);
  const idCorpo = `${prefixo}-corpo`;
  const idRotulo = `${prefixo}-rotulo`;
  const erroCorpo = erros.corpo && (tentou || item.corpo.trim() !== '') ? erros.corpo : null;
  const cheio = item.opcoes.length >= maximo;

  return (
    <section
      aria-label={T.numero(numero)}
      className="grid gap-4 rounded-xl border border-border p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]"
    >
      <div className="grid content-start gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h5 className="text-sm font-semibold tracking-tight">{T.numero(numero)}</h5>
          <Button onClick={onRemover} size="sm" type="button" variant="ghost">
            <Trash2 aria-hidden="true" data-icon="inline-start" />
            {T.remover(numero)}
          </Button>
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium">{T.tipoRotulo}</legend>
          {Object.values(TIPOS_DA_INTERATIVA).map((tipo) => (
            <div className="flex items-start gap-2" key={tipo}>
              <Radio
                checked={item.tipo === tipo}
                className="mt-0.5"
                id={`${prefixo}-tipo-${tipo}`}
                name={`${prefixo}-tipo`}
                onChange={() => onChange(trocarTipo(item, tipo, l))}
                value={tipo}
              />
              <Label className="grid gap-0 font-normal" htmlFor={`${prefixo}-tipo-${tipo}`}>
                <span className="font-medium">{T.tipos[tipo]}</span>
                <span className="text-xs text-muted-foreground">{T.tipoAjuda[tipo]}</span>
              </Label>
            </div>
          ))}
        </fieldset>

        <div className="grid gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor={idCorpo}>{T.corpoRotulo}</Label>
            <Contador
              id={`${idCorpo}-contador`}
              passou={item.corpo.trim().length > l.corpo}
              texto={T.contadorCaracteres(item.corpo.trim().length, l.corpo)}
            />
          </div>
          <Textarea
            aria-describedby={`${idCorpo}-ajuda ${idCorpo}-contador${erroCorpo ? ` ${idCorpo}-erro` : ''}`}
            aria-invalid={erroCorpo ? true : undefined}
            className="field-sizing-fixed h-24 resize-none"
            id={idCorpo}
            name={idCorpo}
            onChange={(evento) => onChange({ ...item, corpo: evento.target.value })}
            value={item.corpo}
          />
          <p className="text-xs text-muted-foreground" id={`${idCorpo}-ajuda`}>
            {T.corpoAjuda}
          </p>
          <FieldError id={`${idCorpo}-erro`} message={erroCorpo} />
        </div>

        {!botoes && (
          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={idRotulo}>{T.rotuloDaListaRotulo}</Label>
              <Contador
                id={`${idRotulo}-contador`}
                passou={item.rotuloDoBotao.trim().length > l.rotuloDaLista}
                texto={T.contador(item.rotuloDoBotao.trim().length, l.rotuloDaLista)}
              />
            </div>
            <Input
              aria-describedby={`${idRotulo}-ajuda ${idRotulo}-contador${erros.rotuloDoBotao ? ` ${idRotulo}-erro` : ''}`}
              aria-invalid={erros.rotuloDoBotao ? true : undefined}
              id={idRotulo}
              name={idRotulo}
              onChange={(evento) => onChange({ ...item, rotuloDoBotao: evento.target.value })}
              value={item.rotuloDoBotao}
            />
            <p className="text-xs text-muted-foreground" id={`${idRotulo}-ajuda`}>
              {T.rotuloDaListaAjuda}
            </p>
            <FieldError id={`${idRotulo}-erro`} message={erros.rotuloDoBotao} />
          </div>
        )}

        <div className="grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h6 className="text-sm font-medium">{T.opcoesTitulo(item.tipo)}</h6>
            <Contador
              id={`${prefixo}-quantidade`}
              passou={item.opcoes.length > maximo}
              texto={T.contagemDeOpcoes(item.opcoes.length, maximo, item.tipo)}
            />
          </div>
          <FieldError id={`${prefixo}-opcoes-erro`} message={erros.opcoes} />
          <ul className="grid gap-2">
            {item.opcoes.map((opcao, posicao) => (
              <LinhaDaOpcao
                erros={erros.porOpcao[posicao]}
                item={item}
                key={posicao}
                limite={{ titulo: maximoDoTitulo, descricao: l.descricaoDoItem }}
                onChange={(campo, valor) => onChange(alterarOpcao(item, posicao, campo, valor))}
                onRemover={() => onChange(removerOpcao(item, posicao))}
                opcao={opcao}
                posicao={posicao}
                prefixo={`${prefixo}-opcao-${posicao + 1}`}
                tentou={tentou}
              />
            ))}
          </ul>
          <Button
            className="w-fit"
            disabled={cheio}
            onClick={() => onChange(adicionarOpcao(item, l))}
            size="sm"
            type="button"
            variant="outline"
          >
            <Plus aria-hidden="true" data-icon="inline-start" />
            {T.adicionarOpcao(item.tipo)}
          </Button>
        </div>
      </div>

      <div className="grid content-start gap-2">
        <p className="text-xs font-medium text-muted-foreground">{T.previaTitulo}</p>
        <PreviaWhatsApp indice={numero} item={item} />
        <p className="text-xs text-muted-foreground">{T.codigoNoPasso(numero)}</p>
      </div>
    </section>
  );
}

/**
 * @param {{
 *   valores: import('../../lib/interativas').InterativaDoFormulario[],
 *   onChange: (valores: import('../../lib/interativas').InterativaDoFormulario[]) => void,
 *   limites?: Partial<import('../../lib/interativas').LIMITES_PADRAO_DAS_INTERATIVAS>,
 *   erro?: string | null,
 *   id: string,
 * }} props `erro`: o aviso do passo ou do back; liga a exibição dos campos vazios.
 */
export function BlocoBotoesOuLista({ valores, onChange, limites, erro, id }) {
  const l = limitesDasInterativas(limites);
  const cheio = valores.length >= l.porRotina;
  const tentou = Boolean(erro);

  const alterar = (indice, novo) =>
    onChange(valores.map((item, posicao) => (posicao === indice ? novo : item)));

  return (
    <section
      aria-labelledby={`${id}-titulo`}
      className="grid gap-3 outline-none"
      id={id}
      tabIndex={-1}
    >
      <div className="grid gap-1">
        <h4 className="text-sm font-semibold tracking-tight" id={`${id}-titulo`}>
          {T.titulo}
        </h4>
        <p className="text-xs text-muted-foreground">{T.ajuda}</p>
        <p className="text-xs text-muted-foreground">{T.comoUsar}</p>
        <p className="text-xs text-muted-foreground">{T.limiteDoWhatsApp}</p>
        <p className="text-xs text-muted-foreground">{T.pilotoAviso}</p>
      </div>

      <FieldError id={`${id}-erro`} message={erro} />

      {valores.length === 0 && <p className="text-sm text-muted-foreground">{T.vazio}</p>}

      {valores.map((item, indice) => (
        <EditorDaMensagem
          indice={indice}
          item={item}
          key={indice}
          limites={l}
          onChange={(novo) => alterar(indice, novo)}
          onRemover={() => onChange(valores.filter((_, posicao) => posicao !== indice))}
          prefixo={`${id}-m${indice + 1}`}
          tentou={tentou}
        />
      ))}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={cheio}
          onClick={() => onChange([...valores, interativaVazia(TIPOS_DA_INTERATIVA.BOTOES)])}
          size="sm"
          type="button"
          variant="outline"
        >
          <Plus aria-hidden="true" data-icon="inline-start" />
          {T.adicionarBotoes}
        </Button>
        <Button
          disabled={cheio}
          onClick={() => onChange([...valores, interativaVazia(TIPOS_DA_INTERATIVA.LISTA)])}
          size="sm"
          type="button"
          variant="outline"
        >
          <Plus aria-hidden="true" data-icon="inline-start" />
          {T.adicionarLista}
        </Button>
        {cheio && (
          <p className="text-xs text-muted-foreground">{T.limiteDeMensagens(l.porRotina)}</p>
        )}
      </div>
    </section>
  );
}
