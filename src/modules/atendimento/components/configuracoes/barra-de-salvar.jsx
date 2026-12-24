/**
 * @file Barra única de salvar das telas das Configurações do Atendimento: fica presa ao fim da tela e
 * só aparece com mudança. Salva ou descarta todos os formulários alterados da tela.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';

import { Presenca } from '@/components/motion/presenca';
import { Button } from '@/components/ui/button';

import { RascunhosDaTela } from '../../hooks/use-rascunho-da-secao';

const T = Object.freeze({
  naoSalvas: 'Alterações não salvas',
  descartar: 'Descartar',
  salvar: 'Salvar',
  salvando: 'Salvando…',
});

/**
 * @param {{ children: import('react').ReactNode, onSujoChange: (sujo: boolean) => void }} props
 */
export function TelaComRascunhos({ children, onSujoChange }) {
  const [rascunhos, setRascunhos] = useState({});
  const registrar = useCallback(
    (id, rascunho) => setRascunhos((atuais) => ({ ...atuais, [id]: rascunho })),
    [],
  );
  const remover = useCallback(
    (id) =>
      setRascunhos((atuais) =>
        Object.fromEntries(Object.entries(atuais).filter(([chave]) => chave !== id)),
      ),
    [],
  );
  const tela = useMemo(() => ({ registrar, remover }), [registrar, remover]);
  const sujos = Object.values(rascunhos).filter((rascunho) => rascunho.sujo);
  const sujo = sujos.length > 0;
  const salvando = sujos.some((rascunho) => rascunho.salvando);

  useEffect(() => {
    onSujoChange(sujo);
  }, [sujo, onSujoChange]);

  useEffect(() => {
    if (!sujo) {
      return undefined;
    }

    function aoSairDaPagina(event) {
      event.preventDefault();
      event.returnValue = '';
    }

    window.addEventListener('beforeunload', aoSairDaPagina);

    return () => window.removeEventListener('beforeunload', aoSairDaPagina);
  }, [sujo]);

  const executar = (acao) => () => sujos.forEach((rascunho) => rascunho.acoes.current[acao]());

  return (
    <RascunhosDaTela.Provider value={tela}>
      {children}
      <Presenca
        aria-label={T.naoSalvas}
        className="sticky bottom-3 z-20 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-card px-4 py-3 shadow-md max-sm:gap-2 max-sm:px-3 max-sm:py-2"
        role="group"
        visivel={sujo}
      >
        <p className="flex items-center gap-2 text-sm font-medium" role="status">
          <span aria-hidden="true" className="size-2 rounded-full bg-warning" />
          {T.naoSalvas}
        </p>
        <div className="flex items-center gap-2">
          <Button
            disabled={salvando}
            onClick={executar('descartar')}
            size="sm"
            type="button"
            variant="outline"
          >
            {T.descartar}
          </Button>
          <Button
            disabled={sujos.some((rascunho) => !rascunho.podeSalvar)}
            loading={salvando}
            loadingText={T.salvando}
            onClick={executar('salvar')}
            size="sm"
            type="button"
          >
            {T.salvar}
          </Button>
        </div>
      </Presenca>
    </RascunhosDaTela.Provider>
  );
}
