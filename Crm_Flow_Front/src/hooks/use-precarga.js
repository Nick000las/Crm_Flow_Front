/**
 * @file Adianta o código das telas: a do link sob o mouse, o foco ou o dedo e, com o navegador
 * ocioso, as mais usadas do menu. Tela com `consulta` adianta também a primeira leitura dela.
 */
import { useCallback, useEffect, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { quandoOcioso } from '@/lib/quando-ocioso';
import { precarregar, precarregarEndereco, telaDoEndereco } from '@/lib/telas';

const SINAIS_DE_INTENCAO = ['pointerover', 'focusin', 'pointerdown'];

const telaDaPagina = (pagina) => telaDoEndereco({ pathname: pagina.path, search: '' });

/**
 * Busca a primeira leitura de uma tela, só para quem a tem no menu. Erro fica calado: a tela busca
 * de novo e cuida dele.
 *
 * @param {import('@/lib/modules-registry').ModuleEntry[]} modules os que a pessoa enxerga
 * @returns {(tela: import('@/lib/telas').Tela | null) => Promise<void> | undefined}
 */
export function useAdiantarDados(modules) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();
  const permitidas = useMemo(
    () => new Set(modules.flatMap((modulo) => modulo.pages).map(telaDaPagina)),
    [modules],
  );

  return useCallback(
    (tela) =>
      tela?.consulta && permitidas.has(tela)
        ? queryClient.prefetchQuery(tela.consulta(authApi))
        : undefined,
    [authApi, permitidas, queryClient],
  );
}

/**
 * Uma escuta só para o app inteiro: vale para menu, cartões, listas e links dentro das telas.
 *
 * @param {ReturnType<typeof useAdiantarDados>} [adiantarDados] o admin não passa: só o código
 */
export function useIntencaoDeAbrir(adiantarDados) {
  useEffect(() => {
    const precarregarDoLink = (evento) => {
      const link = evento.target.closest?.('a[href]');

      if (link?.origin === window.location.origin) {
        precarregarEndereco(link);
        adiantarDados?.(telaDoEndereco(link));
      }
    };

    SINAIS_DE_INTENCAO.forEach((sinal) =>
      document.addEventListener(sinal, precarregarDoLink, { passive: true }),
    );

    return () =>
      SINAIS_DE_INTENCAO.forEach((sinal) => document.removeEventListener(sinal, precarregarDoLink));
  }, [adiantarDados]);
}

/**
 * @param {import('@/lib/modules-registry').ModuleEntry[]} modules os que a pessoa enxerga
 * @param {ReturnType<typeof useAdiantarDados>} adiantarDados
 */
export function usePrecargaOciosa(modules, adiantarDados) {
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
      .map(telaDaPagina)
      .filter((tela) => tela?.carregador);
    let cancelar;
    let ativa = true;

    // Uma por vez, e só depois de a anterior chegar: em paralelo, disputariam a rede com o clique.
    const proxima = async () => {
      const tela = fila.shift();

      if (!tela) {
        return;
      }

      await Promise.all([precarregar(tela), adiantarDados(tela)]);

      if (ativa) {
        cancelar = quandoOcioso(proxima);
      }
    };

    cancelar = quandoOcioso(proxima);

    return () => {
      ativa = false;
      cancelar();
    };
  }, [modules, adiantarDados]);
}
