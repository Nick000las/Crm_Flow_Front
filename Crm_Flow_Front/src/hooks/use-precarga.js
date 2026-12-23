/**
 * @file Adianta o código das telas: a do link sob o mouse, o foco ou o dedo e, com o navegador
 * ocioso, as mais usadas do menu.
 */
import { useEffect } from 'react';

import { quandoOcioso } from '@/lib/quando-ocioso';
import { precarregar, precarregarEndereco, telaDoEndereco } from '@/lib/telas';

const SINAIS_DE_INTENCAO = ['pointerover', 'focusin', 'pointerdown'];

function precarregarDoLink(evento) {
  const link = evento.target.closest?.('a[href]');

  if (link?.origin === window.location.origin) {
    precarregarEndereco(link);
  }
}

/** Uma escuta só para o app inteiro: vale para menu, cartões, listas e links dentro das telas. */
export function useIntencaoDeAbrir() {
  useEffect(() => {
    SINAIS_DE_INTENCAO.forEach((sinal) =>
      document.addEventListener(sinal, precarregarDoLink, { passive: true }),
    );

    return () =>
      SINAIS_DE_INTENCAO.forEach((sinal) => document.removeEventListener(sinal, precarregarDoLink));
  }, []);
}

/** @param {import('@/lib/modules-registry').ModuleEntry[]} modules os que a pessoa enxerga */
export function usePrecargaOciosa(modules) {
  useEffect(() => {
    // Quem pediu economia de dados carrega só o que abrir.
    if (navigator.connection?.saveData) {
      return undefined;
    }

    // As de configuração são grandes e de uso raro: ficam para o fim.
    const paginas = modules.flatMap((modulo) => modulo.pages);
    const fila = [
      ...paginas.filter((pagina) => !pagina.configuracao),
      ...paginas.filter((pagina) => pagina.configuracao),
    ]
      .map((pagina) => telaDoEndereco({ pathname: pagina.path, search: '' }))
      .filter((tela) => tela?.carregador);
    let cancelar;
    let ativa = true;

    // Uma por vez, e só depois de a anterior chegar: em paralelo, disputariam a rede com o clique.
    const proxima = async () => {
      const tela = fila.shift();

      if (!tela) {
        return;
      }

      await precarregar(tela);

      if (ativa) {
        cancelar = quandoOcioso(proxima);
      }
    };

    cancelar = quandoOcioso(proxima);

    return () => {
      ativa = false;
      cancelar();
    };
  }, [modules]);
}
