/**
 * @file Mostra uma tela carregada sob demanda: na hora se o código já chegou, ou o esqueleto dela
 * enquanto chega. Depois de publicar uma versão nova, recarrega a página uma vez.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useRevelarTela } from '@/components/motion/revelar-tela';
import { recarregarPorVersaoNova } from '@/lib/carregador';
import { quandoOcioso } from '@/lib/quando-ocioso';
import { precarregar, TELAS } from '@/lib/telas';

/** O mesmo esqueleto do clique até o código chegar: a troca de um para o outro não aparece. */
export function EsqueletoDaTela({ tela }) {
  if (!tela.esqueleto) {
    return null;
  }

  return (
    <div className="min-w-0" data-esqueleto={tela.chave}>
      {tela.esqueleto}
    </div>
  );
}

function Conteudo({ tela, ...props }) {
  const [modulo, setModulo] = useState(() => tela.carregador.modulo);
  const [erro, setErro] = useState(null);
  const esperou = useRef(false);
  const revelar = useRevelarTela();

  // Só onde havia esqueleto: a ficha que abre por cima não pode esmaecer a lista de baixo.
  useLayoutEffect(() => {
    if (!modulo) {
      esperou.current = Boolean(tela.esqueleto);
    } else if (esperou.current) {
      esperou.current = false;
      revelar();
    }
  }, [modulo, tela, revelar]);

  useEffect(() => {
    let vivo = true;

    tela.carregador.carregar().then(
      (carregado) => vivo && setModulo(carregado),
      (falha) => {
        if (vivo && !recarregarPorVersaoNova()) {
          setErro(falha);
        }
      },
    );

    return () => {
      vivo = false;
    };
  }, [tela]);

  useEffect(() => {
    if (!modulo || !tela.depois) {
      return undefined;
    }

    return quandoOcioso(() => tela.depois.forEach((chave) => precarregar(TELAS[chave])));
  }, [modulo, tela]);

  if (erro) {
    // O `ScreenErrorBoundary` mostra a recuperação; "Tentar de novo" pede o arquivo outra vez.
    throw erro;
  }

  if (!modulo) {
    return <EsqueletoDaTela tela={tela} />;
  }

  const Pagina = modulo[tela.exporta ?? 'default'];

  return <Pagina {...props} />;
}

/**
 * @param {{ de: import('@/lib/telas').Tela } & Record<string, unknown>} props `de`: a tela; o resto
 *   vai para a página
 */
export function Tela({ de, ...props }) {
  // `key`: rotas vizinhas reaproveitariam o estado da tela anterior.
  return <Conteudo {...props} key={de.chave} tela={de} />;
}
