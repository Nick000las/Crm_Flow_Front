/**
 * @file Configurações › Formulários (FM1, só gestão): a lista ou, com `?formulario=`, o editor
 * de um deles, para dar link direto. O link para a pessoa responder vem na FM2.
 */
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { PageHeader } from '@/components/page-header';

import { FormularioAberto } from './formulario-aberto';
import { FormularioDialog } from './formulario-dialog';
import { BotaoNovoFormulario, ListaFormularios } from './lista-formularios';

const PARAM_FORMULARIO = 'formulario';

/**
 * Formulários (FM1, só gestão): o cabeçalho da tela e, abaixo, a lista ou, com `?formulario=`,
 * o editor de um deles, para dar link direto. "Novo formulário" fica no cabeçalho só na lista.
 */
export function SecaoFormularios() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [aviso, setAviso] = useState(null);
  const [criando, setCriando] = useState(false);
  const id = searchParams.get(PARAM_FORMULARIO);

  function abrir(proximo, texto = null) {
    setAviso(texto);

    setSearchParams((atuais) => {
      const params = new URLSearchParams(atuais);

      if (proximo) {
        params.set(PARAM_FORMULARIO, proximo);
      } else {
        params.delete(PARAM_FORMULARIO);
      }

      return params;
    });
  }

  return (
    <>
      <PageHeader
        actions={!id && <BotaoNovoFormulario onNovo={() => setCriando(true)} />}
        description="Crie formulários para coletar dados dos leads."
        eyebrow="CRM"
        title="Formulários"
      />
      <div className="grid gap-4">
        <p
          className={
            aviso
              ? 'flow-aparece rounded-lg border border-border bg-surface px-3 py-2 text-sm'
              : 'sr-only'
          }
          role="status"
        >
          {aviso}
        </p>
        <TrocaDeConteudo chave={id ?? 'lista'} deslocar={false}>
          {id ? (
            <FormularioAberto id={id} key={id} onAviso={setAviso} onVoltar={() => abrir(null)} />
          ) : (
            <ListaFormularios onAbrir={abrir} />
          )}
        </TrocaDeConteudo>
        <FormularioDialog
          onCriado={(detalhe) => abrir(detalhe.id, `Formulário "${detalhe.nome}" criado.`)}
          onOpenChange={setCriando}
          open={criando}
        />
      </div>
    </>
  );
}
