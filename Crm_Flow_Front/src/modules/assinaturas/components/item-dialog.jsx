/**
 * @file Criar ou editar um plano ou add-on (M9.1). Na edição vai só o que mudou; mudar preço ou
 * condição cria uma versão, e a tela avisa antes de salvar.
 */
import { useRef, useState } from 'react';
import { Info } from 'lucide-react';

import { DialogoComRascunho } from '@/components/dialogo-com-rascunho';
import { Alert } from '@/components/ui/alert';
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
  CampoDeDinheiro,
  CampoDeTexto,
  CampoDeTextoLongo,
} from '@/modules/financeiro/components/campos';

import { criarItem, editarItem } from '../api/assinaturas.api';
import { useGravacao } from '../hooks/use-assinaturas';
import { DESCRICAO_MAX, erroPorCampo, NOME_MAX } from '../lib/assinaturas';
import {
  alternarModulo,
  criaVersao,
  edicaoDoItem,
  lerItem,
  PLANOS,
  rotuloDaForma,
  rotuloDoLimite,
  TEXTOS_DO_TIPO,
  valoresDoItem,
} from '../lib/catalogo';
import { focarPrimeiroErro } from '../lib/foco';
import { ErroAoSalvar } from './erro-ao-salvar';
import { ListaDeMarcacao } from './lista-de-marcacao';

function CamposDoPlano({ valores, opcoes, erro, onMudar }) {
  const nomes = new Map(opcoes.modulos.map(({ key, name }) => [key, name]));
  // Um módulo que saiu do catálogo continua à vista, para poder ser desmarcado.
  const modulos = [...new Set([...nomes.keys(), ...valores.modulos])];

  return (
    <>
      <fieldset className="grid gap-2">
        <legend className="mb-1.5 text-sm font-medium">Limites</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {Object.entries(valores.limites).map(([chave, texto]) => (
            <CampoDeTexto
              erro={erro(`limites.${chave}`)}
              id={`item-limite-${chave}`}
              inputMode="numeric"
              key={chave}
              onChange={(novo) => onMudar({ limites: { ...valores.limites, [chave]: novo } })}
              placeholder="Ilimitado"
              rotulo={rotuloDoLimite(chave)}
              value={texto}
            />
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Em branco é ilimitado. Os limites são informativos e não bloqueiam ninguém.
        </p>
      </fieldset>
      <ListaDeMarcacao
        ajuda="Assinar o plano não liga os módulos na conta do cliente: isso continua no painel de administração."
        erro={erro('modulos')}
        legenda="Módulos incluídos"
        marcados={valores.modulos}
        onAlternar={(chave, marcado) =>
          onMudar({ modulos: alternarModulo(opcoes.modulos, valores.modulos, chave, marcado) })
        }
        opcoes={modulos.map((valor) => ({ valor, rotulo: nomes.get(valor) ?? valor }))}
      />
      <div className="grid items-start gap-3 sm:grid-cols-2">
        <CampoDeTexto
          ajuda="De 0 a 365. Zero é sem teste."
          erro={erro('trialDias')}
          id="item-trial"
          inputMode="numeric"
          onChange={(trialDias) => onMudar({ trialDias })}
          rotulo="Dias de teste grátis"
          value={valores.trialDias}
        />
        <CampoDeTexto
          ajuda="De 1 a 28. Em branco, vence no dia em que a assinatura começar."
          erro={erro('diaVencimento')}
          id="item-vencimento"
          inputMode="numeric"
          onChange={(diaVencimento) => onMudar({ diaVencimento })}
          rotulo="Dia do vencimento"
          value={valores.diaVencimento}
        />
      </div>
      <ListaDeMarcacao
        erro={erro('formasPagamento')}
        legenda="Formas de pagamento"
        marcados={valores.formasPagamento}
        onAlternar={(forma, marcado) =>
          onMudar({
            formasPagamento: marcado
              ? [...valores.formasPagamento, forma]
              : valores.formasPagamento.filter((atual) => atual !== forma),
          })
        }
        opcoes={opcoes.formasPagamento.map((valor) => ({ valor, rotulo: rotuloDaForma(valor) }))}
      />
    </>
  );
}

function FormDoItem({ tipo, item, opcoes, onSalvo }) {
  const [iniciais] = useState(() => valoresDoItem(tipo, item, opcoes));
  const [valores, setValores] = useState(iniciais);
  const [erros, setErros] = useState({});
  const form = useRef(null);
  const gravar = useGravacao((api, corpo) =>
    item ? editarItem(api, tipo, item.id, corpo) : criarItem(api, tipo, corpo),
  );
  const erro = erroPorCampo(erros, gravar.error, 'nome');
  const lido = lerItem(tipo, valores);
  const corpo = 'corpo' in lido && item ? edicaoDoItem(tipo, iniciais, lido.corpo) : lido.corpo;
  const novaVersao = Boolean(item && corpo && criaVersao(corpo));
  const nadaMudou = Boolean(item && corpo && Object.keys(corpo).length === 0);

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

    if (!corpo) {
      setErros(lido.erros);
      focarPrimeiroErro(form);

      return;
    }

    gravar.mutate(corpo, { onSuccess: onSalvo, onError: () => focarPrimeiroErro(form) });
  }

  return (
    <Form className="grid gap-5" noValidate onSubmit={enviar} ref={form}>
      <CampoDeTexto
        erro={erro('nome')}
        id="item-nome"
        maxLength={NOME_MAX}
        onChange={(nome) => mudar({ nome })}
        rotulo="Nome"
        value={valores.nome}
      />
      <CampoDeTextoLongo
        erro={erro('descricao')}
        id="item-descricao"
        maxLength={DESCRICAO_MAX}
        onChange={(descricao) => mudar({ descricao })}
        rotulo="Descrição (opcional)"
        value={valores.descricao}
      />
      <div className="grid items-start gap-3 sm:grid-cols-2">
        <CampoDeDinheiro
          ajuda={
            tipo === PLANOS ? 'Preencha um dos preços ou os dois. Zero é gratuito.' : undefined
          }
          erro={erro('mensalCentavos')}
          id="item-mensal"
          onChange={(mensalCentavos) => mudar({ mensalCentavos })}
          rotulo="Preço mensal (R$)"
          value={valores.mensalCentavos}
        />
        <CampoDeDinheiro
          erro={erro('anualCentavos')}
          id="item-anual"
          onChange={(anualCentavos) => mudar({ anualCentavos })}
          rotulo="Preço anual (R$)"
          value={valores.anualCentavos}
        />
      </div>
      {tipo === PLANOS ? (
        <CamposDoPlano erro={erro} onMudar={mudar} opcoes={opcoes} valores={valores} />
      ) : (
        <CampoDeTexto
          ajuda="Em branco é sem máximo."
          erro={erro('quantidadeMaxima')}
          id="item-quantidade"
          inputMode="numeric"
          onChange={(quantidadeMaxima) => mudar({ quantidadeMaxima })}
          rotulo="Quantidade máxima por assinatura"
          value={valores.quantidadeMaxima}
        />
      )}
      <div aria-live="polite">
        {novaVersao && (
          <Alert icon={Info} variant="warning">
            <p className="text-sm">
              Quem já assina continua nas condições atuais. As novas valem para as próximas
              assinaturas.
            </p>
          </Alert>
        )}
      </div>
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
          {!item
            ? `Criar ${TEXTOS_DO_TIPO[tipo].um}`
            : novaVersao
              ? 'Salvar nova versão'
              : 'Salvar'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{ tipo: 'planos' | 'addons', open: boolean, item?: any, opcoes: any, onClose: () => void,
 *   onSalvo: () => void }} props `item`: ausente ao criar
 */
export function ItemDialog({ tipo, open, item = null, opcoes, onClose, onSalvo }) {
  const { um } = TEXTOS_DO_TIPO[tipo];

  return (
    <DialogoComRascunho onClose={onClose} open={open}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{item ? `Editar ${um}` : `Novo ${um}`}</DialogTitle>
          <DialogDescription>
            {item
              ? 'Mudar o preço ou uma condição cria uma versão nova. Nome e descrição, não.'
              : 'Só o nome e um dos preços são obrigatórios.'}
          </DialogDescription>
        </DialogHeader>
        {open && <FormDoItem item={item} onSalvo={onSalvo} opcoes={opcoes} tipo={tipo} />}
      </DialogContent>
    </DialogoComRascunho>
  );
}
