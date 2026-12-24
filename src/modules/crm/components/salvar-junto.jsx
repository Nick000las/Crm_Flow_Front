/**
 * @file Junta as partes de uma tela de configuração numa barra de salvar só. Cada parte usa
 * `useParteDoSalvar`; um "Salvar" grava as que mudaram, na ordem da tela, e a que falhar mostra o
 * erro no próprio lugar e continua pendente.
 */
import { useCallback, useMemo, useState } from 'react';

import { BarraSalvarConfig } from '@/components/barra-salvar-config';

import { SalvarJuntoContext } from '../hooks/use-salvar-junto';

/**
 * @param {{
 *   children: import('react').ReactNode,
 *   ajudaIncompleto: string,
 *   onSalvo: () => void,
 * }} props `ajudaIncompleto`: o que falta quando uma parte mudou e ainda não dá para salvar
 */
export function SalvarJunto({ children, ajudaIncompleto, onSalvo }) {
  const [partes, setPartes] = useState(() => new Map());
  const [salvando, setSalvando] = useState(false);

  const registrar = useCallback(
    (id, parte) => setPartes((atuais) => new Map(atuais).set(id, parte)),
    [],
  );
  const remover = useCallback(
    (id) =>
      setPartes((atuais) => {
        const proximas = new Map(atuais);

        proximas.delete(id);

        return proximas;
      }),
    [],
  );
  const contexto = useMemo(() => ({ registrar, remover }), [registrar, remover]);
  const pendentes = [...partes.values()].filter((parte) => parte.mudou);
  const incompleto = pendentes.some((parte) => !parte.pronto);

  async function salvarTudo() {
    let tudoCerto = true;

    setSalvando(true);

    for (const parte of pendentes) {
      tudoCerto = (await parte.acoes.current.salvar()) && tudoCerto;
    }

    setSalvando(false);

    if (tudoCerto) {
      onSalvo();
    }
  }

  return (
    <SalvarJuntoContext.Provider value={contexto}>
      {children}
      <BarraSalvarConfig
        ajuda={incompleto ? ajudaIncompleto : null}
        desabilitado={incompleto}
        mudou={pendentes.length > 0}
        onDescartar={() => pendentes.forEach((parte) => parte.acoes.current.descartar())}
        onSalvar={salvarTudo}
        salvando={salvando}
      />
    </SalvarJuntoContext.Provider>
  );
}
