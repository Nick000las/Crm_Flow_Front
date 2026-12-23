/**
 * @file Diz se a tela já passou pela condição: só anima o que chegou depois dela (esqueleto, estado
 * vazio, troca de visão). O que já estava pronto na montagem fica com a entrada da própria tela.
 */
import { useState } from 'react';

/**
 * @param {boolean} condicao
 * @returns {boolean} `true` desde a primeira vez em que `condicao` valeu
 */
export function useEsperou(condicao) {
  const [esperou, setEsperou] = useState(condicao);

  if (condicao && !esperou) {
    setEsperou(true);
  }

  return esperou;
}
