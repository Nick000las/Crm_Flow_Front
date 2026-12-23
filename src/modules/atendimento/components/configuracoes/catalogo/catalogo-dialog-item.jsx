/**
 * @file Diálogo do item do catálogo (S2-AJ02): criar e editar com identificação, preço (máscara de
 * R$, "a partir de", preço especial com datas), composição e prazo. Validação por campo no mesmo
 * contrato do back; 409 de nome ou código vai no campo; 409 de versão oferece recarregar o item.
 */
import { useEffect, useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

import { useArquivosEnviaveis } from '../../../hooks/use-arquivos-enviaveis';
import {
  useCriarItemDoCatalogo,
  useEditarItemDoCatalogo,
  useRecarregarItemDoCatalogo,
} from '../../../hooks/use-catalogo';
import {
  aplicarMascaraDeReais,
  corpoDoItem,
  lerErroDoCatalogo,
  limitesEfetivos,
  MIDIAS_POR_ITEM_MAXIMO,
  POLITICAS_DE_PRECO,
  validarItem,
  valoresIniciais,
} from '../../../lib/catalogo';
import { TEXTOS_CATALOGO as T } from '../../../lib/catalogo-textos';
import { CatalogoComposicao } from './catalogo-composicao';

const D = T.dialog;

/** Mexer num campo limpa o erro dele, os dos componentes (`composicao.<i>.*`) e, no preço, o do especial. */
function semErrosDe(erros, chaves) {
  const limpar = chaves.includes('preco') ? [...chaves, 'precoEspecial'] : chaves;

  return Object.fromEntries(
    Object.entries(erros).filter(
      ([chave]) => !limpar.some((c) => chave === c || chave.startsWith(`${c}.`)),
    ),
  );
}

/** Um bloco do formulário com título. */
function Bloco({ titulo, children }) {
  return (
    <fieldset className="grid min-w-0 gap-3 border-0 p-0">
      <legend className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {titulo}
      </legend>
      {children}
    </fieldset>
  );
}

/** Os arquivos da biblioteca que o item pode anexar (até o máximo; o que saiu da biblioteca aparece à parte). */
function SeletorDeMidias({ escolhidas, onChange, prefixo }) {
  const biblioteca = useArquivosEnviaveis();
  const ativos = (biblioteca.data?.itens ?? []).filter((arquivo) => arquivo.estado === 'ativo');
  const conhecidos = new Set((biblioteca.data?.itens ?? []).map((arquivo) => arquivo.id));
  const fora = escolhidas.filter((id) => biblioteca.data && !conhecidos.has(id));
  const cheio = escolhidas.length >= MIDIAS_POR_ITEM_MAXIMO;

  function alternar(id, marcado) {
    onChange(marcado ? [...escolhidas, id] : escolhidas.filter((atual) => atual !== id));
  }

  if (biblioteca.isLoading) {
    return <p className="text-xs text-muted-foreground">{D.midiasCarregando}</p>;
  }

  if (biblioteca.isError) {
    return <p className="text-xs text-destructive">{D.midiasErro}</p>;
  }

  if (ativos.length === 0 && fora.length === 0) {
    return <p className="text-xs text-muted-foreground">{D.midiasVazia}</p>;
  }

  return (
    <ul className="grid max-h-48 gap-2 overflow-y-auto">
      {ativos.map((arquivo) => {
        const marcado = escolhidas.includes(arquivo.id);
        const id = `${prefixo}-midia-${arquivo.id}`;

        return (
          <li className="flex items-center gap-2.5" key={arquivo.id}>
            <Checkbox
              checked={marcado}
              disabled={!marcado && cheio}
              id={id}
              onCheckedChange={(valor) => alternar(arquivo.id, Boolean(valor))}
            />
            <Label htmlFor={id}>
              <span className="min-w-0 leading-snug wrap-anywhere">
                {arquivo.nome}
                <span className="ml-1.5 text-xs text-muted-foreground">({arquivo.tipo})</span>
              </span>
            </Label>
          </li>
        );
      })}
      {fora.map((id) => (
        <li className="flex items-center gap-2.5" key={id}>
          <Checkbox
            checked
            id={`${prefixo}-midia-${id}`}
            onCheckedChange={() => alternar(id, false)}
          />
          <Label htmlFor={`${prefixo}-midia-${id}`}>{D.midiaIndisponivel}</Label>
        </li>
      ))}
    </ul>
  );
}

/** Os que ficam à vista; o resto abre em "Mais detalhes". */
const CAMPOS_ESSENCIAIS = Object.freeze(['nome', 'tipo', 'preco']);

/** Montado só com o diálogo aberto: o rascunho nasce do item e morre ao fechar. */
function FormItem({ item, limites, onRecarregar, onSalvando, onSalvo }) {
  const editando = Boolean(item);
  const prefixo = useId();
  const [v, setV] = useState(() => valoresIniciais(item));
  const [erros, setErros] = useState({});
  const [detalhes, setDetalhes] = useState(false);
  const criar = useCriarItemDoCatalogo();
  const editar = useEditarItemDoCatalogo();
  const recarregar = useRecarregarItemDoCatalogo();
  const mutacao = editando ? editar : criar;
  const { componentesPorItem } = limitesEfetivos(limites);
  const erroDoBack = lerErroDoCatalogo(mutacao.error);
  const todos = { ...erroDoBack.campos, ...erros };

  useEffect(() => {
    onSalvando(mutacao.isPending || recarregar.isPending);

    return () => onSalvando(false);
  }, [mutacao.isPending, recarregar.isPending, onSalvando]);

  function alterar(parte) {
    setV((atual) => ({ ...atual, ...parte }));
    setErros((atuais) => semErrosDe(atuais, Object.keys(parte)));

    if (mutacao.error && !erroDoBack.versaoDesatualizada) {
      mutacao.reset();
    }
  }

  function aoEnviar(evento) {
    evento.preventDefault();

    const invalidos = validarItem(v, limites);

    if (Object.keys(invalidos).length > 0) {
      setErros(invalidos);

      return;
    }

    setErros({});

    const corpo = corpoDoItem(v);

    if (editando) {
      editar.mutate(
        { id: item.id, corpo, versao: item.versao },
        { onSuccess: () => onSalvo(D.salvoEditado) },
      );
    } else {
      criar.mutate(corpo, { onSuccess: () => onSalvo(D.salvoCriado) });
    }
  }

  const temErros = Object.keys(todos).length > 0;
  // Erro num campo recolhido abre os detalhes sozinho.
  const erroNosDetalhes = Object.keys(todos).some((chave) => !CAMPOS_ESSENCIAIS.includes(chave));

  function campo(chave, rotulo, ajuda, controle, extra) {
    const id = `${prefixo}-${chave}`;
    const erro = todos[chave];

    return (
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={id}>{rotulo}</Label>
        {controle({
          id,
          'aria-describedby': erro ? `${id}-erro` : ajuda ? `${id}-ajuda` : undefined,
          'aria-invalid': erro ? true : undefined,
        })}
        {ajuda && (
          <p className="text-xs text-muted-foreground" id={`${id}-ajuda`}>
            {ajuda}
          </p>
        )}
        {extra}
        <FieldError id={`${id}-erro`} message={erro} />
      </div>
    );
  }

  const reais = (chave) => (props) => (
    <Input
      {...props}
      autoComplete="off"
      inputMode="numeric"
      onChange={(e) => alterar({ [chave]: aplicarMascaraDeReais(e.target.value, v[chave]) })}
      placeholder="0,00"
      value={v[chave]}
    />
  );

  return (
    <Form className="grid gap-5" noValidate onSubmit={aoEnviar}>
      {erroDoBack.versaoDesatualizada && (
        <Alert variant="warning">
          <div className="grid gap-2">
            <p className="font-medium">{D.versaoTitulo}</p>
            <p className="text-xs">{D.versaoTexto}</p>
            <div>
              <Button
                loading={recarregar.isPending}
                loadingText={D.recarregando}
                onClick={() => recarregar.mutate(item.id, { onSuccess: onRecarregar })}
                size="sm"
                type="button"
                variant="outline"
              >
                {D.recarregar}
              </Button>
            </div>
          </div>
        </Alert>
      )}
      {erroDoBack.mensagem && <ApiErrorAlert error={mutacao.error} title={D.erroTitulo} />}
      {recarregar.error && <ApiErrorAlert error={recarregar.error} />}
      {temErros && !erroDoBack.versaoDesatualizada && (
        <Alert variant="destructive">Confira os campos marcados em vermelho.</Alert>
      )}

      <div className="grid gap-4">
        {campo('nome', D.nome, D.nomeAjuda, (props) => (
          <Input
            {...props}
            autoComplete="off"
            autoFocus
            maxLength={120}
            onChange={(e) => alterar({ nome: e.target.value })}
            value={v.nome}
          />
        ))}
        <div className="grid items-start gap-3 sm:grid-cols-2">
          {campo('tipo', D.tipo, null, (props) => (
            <NativeSelect
              {...props}
              onChange={(e) => alterar({ tipo: e.target.value })}
              value={v.tipo}
            >
              <option value="produto">{T.tipos.produto}</option>
              <option value="servico">{T.tipos.servico}</option>
            </NativeSelect>
          ))}
          {campo('preco', D.preco, D.precoAjuda, reais('preco'))}
        </div>
      </div>

      <details
        className="rounded-xl border border-border px-4 py-3"
        onToggle={(event) => setDetalhes(event.currentTarget.open)}
        open={detalhes || erroNosDetalhes}
      >
        <summary className="w-fit cursor-pointer text-sm font-medium">{D.maisDetalhes}</summary>
        <div className="mt-4 grid gap-5">
          <Bloco titulo={D.secaoBasico}>
            {campo('codigo', D.codigo, D.codigoAjuda, (props) => (
              <Input
                {...props}
                autoComplete="off"
                maxLength={60}
                onChange={(e) => alterar({ codigo: e.target.value })}
                value={v.codigo}
              />
            ))}
            {campo('categoria', D.categoria, D.categoriaAjuda, (props) => (
              <Input
                {...props}
                autoComplete="off"
                maxLength={60}
                onChange={(e) => alterar({ categoria: e.target.value })}
                value={v.categoria}
              />
            ))}
            {campo('descricaoCurta', D.descricaoCurta, D.descricaoCurtaAjuda, (props) => (
              <Textarea
                {...props}
                className="field-sizing-fixed h-16 resize-none"
                maxLength={200}
                onChange={(e) => alterar({ descricaoCurta: e.target.value })}
                value={v.descricaoCurta}
              />
            ))}
            {campo('descricao', D.descricao, null, (props) => (
              <Textarea
                {...props}
                className="field-sizing-fixed h-24 resize-none"
                maxLength={2000}
                onChange={(e) => alterar({ descricao: e.target.value })}
                value={v.descricao}
              />
            ))}
          </Bloco>

          <Bloco titulo={D.secaoPreco}>
            {campo('unidade', D.unidade, D.unidadeAjuda, (props) => (
              <Input
                {...props}
                autoComplete="off"
                maxLength={30}
                onChange={(e) => alterar({ unidade: e.target.value })}
                value={v.unidade}
              />
            ))}
            <div className="flex items-center gap-2.5">
              <Checkbox
                checked={v.aPartirDe}
                id={`${prefixo}-apartir`}
                onCheckedChange={(marcado) => alterar({ aPartirDe: Boolean(marcado) })}
              />
              <Label htmlFor={`${prefixo}-apartir`}>{D.aPartirDe}</Label>
            </div>
            {campo('precoEspecial', D.precoEspecial, D.precoEspecialAjuda, reais('precoEspecial'))}
            <div className="grid gap-3 sm:grid-cols-2">
              {campo('especialInicio', D.especialInicio, null, (props) => (
                <Input
                  {...props}
                  onChange={(e) => alterar({ especialInicio: e.target.value })}
                  type="date"
                  value={v.especialInicio}
                />
              ))}
              {campo('especialFim', D.especialFim, null, (props) => (
                <Input
                  {...props}
                  onChange={(e) => alterar({ especialFim: e.target.value })}
                  type="date"
                  value={v.especialFim}
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{D.especialDatasAjuda}</p>
          </Bloco>

          <Bloco titulo={D.secaoComposicao}>
            <CatalogoComposicao
              componentes={v.composicao}
              erros={todos}
              limite={componentesPorItem}
              onChange={(composicao) => alterar({ composicao })}
              prefixo={prefixo}
            />
          </Bloco>

          <Bloco titulo={D.secaoPrazo}>
            {campo('prazoTexto', D.prazoTexto, D.prazoTextoAjuda, (props) => (
              <Input
                {...props}
                autoComplete="off"
                maxLength={120}
                onChange={(e) => alterar({ prazoTexto: e.target.value })}
                value={v.prazoTexto}
              />
            ))}
            <div className="grid gap-3 sm:grid-cols-2">
              {campo('prazoValor', D.prazoValor, null, (props) => (
                <Input
                  {...props}
                  inputMode="numeric"
                  onChange={(e) => alterar({ prazoValor: e.target.value.replace(/\D/g, '') })}
                  value={v.prazoValor}
                />
              ))}
              {campo('prazoUnidade', D.prazoUnidade, null, (props) => (
                <NativeSelect
                  {...props}
                  onChange={(e) => alterar({ prazoUnidade: e.target.value })}
                  value={v.prazoUnidade}
                >
                  <option value="">{D.prazoSemUnidade}</option>
                  <option value="dias">{D.prazoDias}</option>
                  <option value="horas">{D.prazoHoras}</option>
                </NativeSelect>
              ))}
            </div>
          </Bloco>

          <Bloco titulo={D.secaoBot}>
            {campo('politicaPreco', D.politicaPreco, D.politicaPrecoAjuda, (props) => (
              <NativeSelect
                {...props}
                onChange={(e) => alterar({ politicaPreco: e.target.value })}
                value={v.politicaPreco}
              >
                {POLITICAS_DE_PRECO.map((politica) => (
                  <option key={politica} value={politica}>
                    {D.politicas[politica]}
                  </option>
                ))}
              </NativeSelect>
            ))}
            <div className="grid gap-1.5">
              <Label>{D.midias}</Label>
              <p className="text-xs text-muted-foreground">
                {D.midiasAjuda(MIDIAS_POR_ITEM_MAXIMO)}
              </p>
              <SeletorDeMidias
                escolhidas={v.midias}
                onChange={(midias) => alterar({ midias })}
                prefixo={prefixo}
              />
              <FieldError id={`${prefixo}-midias-erro`} message={todos.midias} />
            </div>
          </Bloco>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor={`${prefixo}-ativo`}>{D.ativo}</Label>
              <Switch
                checked={v.ativo}
                id={`${prefixo}-ativo`}
                onCheckedChange={(ativo) => alterar({ ativo })}
              />
            </div>
            {campo('ordem', D.ordem, D.ordemAjuda, (props) => (
              <Input
                {...props}
                inputMode="numeric"
                onChange={(e) => alterar({ ordem: e.target.value.replace(/\D/g, '') })}
                value={v.ordem}
              />
            ))}
          </div>
        </div>
      </details>

      <DialogFooter>
        <DialogClose
          render={<Button disabled={mutacao.isPending} type="button" variant="outline" />}
        >
          {T.cancelar}
        </DialogClose>
        <Button
          disabled={erroDoBack.versaoDesatualizada}
          loading={mutacao.isPending}
          loadingText={D.salvando}
          type="submit"
        >
          {editando ? D.salvar : D.criar}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   item?: import('../../../api/catalogo.api').ItemDoCatalogo | null,
 *   limites?: object,
 *   abertura: number,
 *   onSalvo: (aviso: string) => void,
 *   onRecarregar: (item: import('../../../api/catalogo.api').ItemDoCatalogo) => void,
 * }} props  Sem `item`, é um item novo.
 */
export function CatalogoDialogItem({
  open,
  onOpenChange,
  item = null,
  limites,
  abertura,
  onSalvo,
  onRecarregar,
}) {
  const [salvando, setSalvando] = useState(false);
  const editando = Boolean(item);

  return (
    <Dialog
      onOpenChange={(next) => {
        if (!salvando) {
          onOpenChange(next);
        }
      }}
      open={open}
    >
      <DialogContent className="sm:max-w-2xl" showCloseButton={!salvando}>
        <DialogHeader>
          <DialogTitle>{editando ? D.tituloEditar : D.tituloNovo}</DialogTitle>
          <DialogDescription>{editando ? D.descricaoEditar : D.descricaoNovo}</DialogDescription>
        </DialogHeader>
        {open && (
          <FormItem
            item={item}
            key={`${item?.id ?? 'novo'}-${item?.versao ?? 0}-${abertura}`}
            limites={limites}
            onRecarregar={onRecarregar}
            onSalvando={setSalvando}
            onSalvo={(aviso) => {
              onOpenChange(false);
              onSalvo(aviso);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
