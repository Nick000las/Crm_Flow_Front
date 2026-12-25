/**
 * @file Criar ou editar um cupom (M9.1). O desconto não muda depois de criado: na edição, código,
 * valor e duração são só leitura.
 */
import { useRef, useState } from 'react';

import { DialogoComRascunho } from '@/components/dialogo-com-rascunho';
import { Button } from '@/components/ui/button';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { useRascunhoDoDialogo } from '@/hooks/use-rascunho-do-dialogo';
import {
  CampoDeData,
  CampoDeDinheiro,
  CampoDeSelect,
  CampoDeTexto,
  CampoDeTextoLongo,
} from '@/modules/financeiro/components/campos';

import { criarCupom, editarCupom } from '../api/assinaturas.api';
import { useGravacao } from '../hooks/use-assinaturas';
import { DESCRICAO_MAX, erroPorCampo } from '../lib/assinaturas';
import {
  lerCupomNovo,
  lerEdicaoDoCupom,
  opcoesDeDuracao,
  opcoesDeTipo,
  textoDaDuracao,
  textoDoDesconto,
  valoresDaValidade,
  valoresDoCupomNovo,
} from '../lib/cupons';
import { focarPrimeiroErro } from '../lib/foco';
import { ErroAoSalvar } from './erro-ao-salvar';

function DescontoFixado({ cupom }) {
  return (
    <dl className="grid gap-3 rounded-lg border border-border bg-surface/60 p-3 text-sm sm:grid-cols-3">
      {[
        ['Código', cupom.codigo],
        ['Desconto', textoDoDesconto(cupom)],
        ['Duração', textoDaDuracao(cupom)],
      ].map(([rotulo, texto]) => (
        <div className="min-w-0" key={rotulo}>
          <dt className="text-xs text-muted-foreground">{rotulo}</dt>
          <dd className="font-medium break-words">{texto}</dd>
        </div>
      ))}
    </dl>
  );
}

function CamposDoDesconto({ valores, opcoes, erro, onMudar }) {
  return (
    <>
      <CampoDeTexto
        ajuda="De 3 a 30 letras, números, hífen ou sublinhado."
        autoComplete="off"
        erro={erro('codigo')}
        id="cupom-codigo"
        maxLength={30}
        onChange={(codigo) => onMudar({ codigo: codigo.toUpperCase() })}
        placeholder="NATAL-15"
        rotulo="Código"
        value={valores.codigo}
      />
      <div className="grid items-start gap-3 sm:grid-cols-2">
        <CampoDeSelect
          erro={erro('tipo')}
          id="cupom-tipo"
          onChange={(tipo) => onMudar({ tipo })}
          opcoes={opcoesDeTipo(opcoes.tiposDeCupom)}
          rotulo="Tipo do desconto"
          value={valores.tipo}
        />
        {valores.tipo === 'percentual' ? (
          <CampoDeTexto
            erro={erro('percentual')}
            id="cupom-percentual"
            inputMode="decimal"
            onChange={(percentual) => onMudar({ percentual })}
            placeholder="12,5"
            rotulo="Percentual (%)"
            value={valores.percentual}
          />
        ) : (
          <CampoDeDinheiro
            erro={erro('valorCentavos')}
            id="cupom-valor"
            onChange={(valorCentavos) => onMudar({ valorCentavos })}
            rotulo="Valor (R$)"
            value={valores.valorCentavos}
          />
        )}
        <CampoDeSelect
          erro={erro('duracao')}
          id="cupom-duracao"
          onChange={(duracao) => onMudar({ duracao })}
          opcoes={opcoesDeDuracao(opcoes.duracoesDoCupom)}
          rotulo="Duração"
          value={valores.duracao}
        />
        {valores.duracao === 'meses' && (
          <CampoDeTexto
            ajuda="De 1 a 120."
            erro={erro('meses')}
            id="cupom-meses"
            inputMode="numeric"
            onChange={(meses) => onMudar({ meses })}
            rotulo="Quantos meses"
            value={valores.meses}
          />
        )}
      </div>
    </>
  );
}

function FormDoCupom({ cupom, opcoes, onSalvo }) {
  const [valores, setValores] = useState(() =>
    cupom ? valoresDaValidade(cupom) : valoresDoCupomNovo(),
  );
  const [erros, setErros] = useState({});
  const form = useRef(null);
  const gravar = useGravacao((api, corpo) =>
    cupom ? editarCupom(api, cupom.id, corpo) : criarCupom(api, corpo),
  );
  const erro = erroPorCampo(erros, gravar.error, 'codigo');
  const lido = cupom ? lerEdicaoDoCupom(cupom, valores) : lerCupomNovo(valores);
  const nadaMudou = 'corpo' in lido && Object.keys(lido.corpo).length === 0;

  useRascunhoDoDialogo(valores, gravar.isPending);

  function mudar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setErros({});
    gravar.reset();
  }

  function enviar(event) {
    event.preventDefault();

    if (gravar.isPending || nadaMudou) {
      return;
    }

    if ('erros' in lido) {
      setErros(lido.erros);
      focarPrimeiroErro(form);

      return;
    }

    gravar.mutate(lido.corpo, { onSuccess: onSalvo, onError: () => focarPrimeiroErro(form) });
  }

  return (
    <Form className="grid gap-5" noValidate onSubmit={enviar} ref={form}>
      {cupom ? (
        <DescontoFixado cupom={cupom} />
      ) : (
        <CamposDoDesconto erro={erro} onMudar={mudar} opcoes={opcoes} valores={valores} />
      )}
      <div className="grid items-start gap-3 sm:grid-cols-2">
        <CampoDeData
          erro={erro('validoDe')}
          id="cupom-de"
          onChange={(validoDe) => mudar({ validoDe })}
          rotulo="Válido a partir de (opcional)"
          value={valores.validoDe}
        />
        <CampoDeData
          ajuda="O cupom ainda vale neste dia."
          erro={erro('validoAte')}
          id="cupom-ate"
          onChange={(validoAte) => mudar({ validoAte })}
          rotulo="Válido até (opcional)"
          value={valores.validoAte}
        />
      </div>
      <CampoDeTexto
        ajuda="Em branco é sem limite."
        erro={erro('limiteUsos')}
        id="cupom-limite"
        inputMode="numeric"
        onChange={(limiteUsos) => mudar({ limiteUsos })}
        rotulo="Limite de usos"
        value={valores.limiteUsos}
      />
      <CampoDeTextoLongo
        erro={erro('descricao')}
        id="cupom-descricao"
        maxLength={DESCRICAO_MAX}
        onChange={(descricao) => mudar({ descricao })}
        rotulo="Descrição (opcional)"
        value={valores.descricao}
      />
      <ErroAoSalvar campos={Object.keys(valores)} error={gravar.error} />
      <DialogFooter>
        <DialogClose
          render={<Button disabled={gravar.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button
          disabled={nadaMudou}
          loading={gravar.isPending}
          loadingText="Salvando…"
          type="submit"
        >
          {cupom ? 'Salvar' : 'Criar cupom'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{ open: boolean, cupom?: any, opcoes: any, onClose: () => void, onSalvo: () => void }} props
 *   `cupom`: ausente ao criar
 */
export function CupomDialog({ open, cupom = null, opcoes, onClose, onSalvo }) {
  return (
    <DialogoComRascunho onClose={onClose} open={open}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{cupom ? 'Editar cupom' : 'Novo cupom'}</DialogTitle>
          <DialogDescription>
            {cupom
              ? 'O código e o desconto não mudam. Para outro desconto, crie outro cupom.'
              : 'Confira o código e o desconto: eles não mudam depois de criados.'}
          </DialogDescription>
        </DialogHeader>
        {open && <FormDoCupom cupom={cupom} onSalvo={onSalvo} opcoes={opcoes} />}
      </DialogContent>
    </DialogoComRascunho>
  );
}
