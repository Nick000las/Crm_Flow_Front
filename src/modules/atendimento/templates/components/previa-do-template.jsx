/**
 * @file Prévia da mensagem do template como o cliente a recebe: cabeçalho, texto com os exemplos,
 * rodapé e botões.
 */
import { ExternalLink, Phone, Reply } from 'lucide-react';

import { Recolhivel } from '@/components/motion/recolhivel';

import { TIPOS_DE_BOTAO } from '../constants';
import { textoDaPrevia } from '../lib/templates';
import { TEXTOS_TEMPLATES as T } from '../lib/templates-textos';

const ICONES = Object.freeze({
  [TIPOS_DE_BOTAO.RESPOSTA_RAPIDA]: Reply,
  [TIPOS_DE_BOTAO.URL]: ExternalLink,
  [TIPOS_DE_BOTAO.TELEFONE]: Phone,
});

export function PreviaDoTemplate({ valores, campos }) {
  const texto = textoDaPrevia(valores.corpo, valores.exemplos, campos);
  const botoes = valores.botoes.filter((botao) => botao.texto.trim());

  return (
    <section aria-label={T.previa} className="flex flex-col gap-3">
      <h3 className="eyebrow">{T.previa}</h3>
      <div className="flex flex-col rounded-xl border border-border bg-card p-3.5 shadow-xs">
        <Recolhivel aberto={Boolean(valores.cabecalho.trim())}>
          <div className="pb-1.5">
            <p className="text-sm font-semibold wrap-anywhere">{valores.cabecalho}</p>
          </div>
        </Recolhivel>
        {texto.trim() ? (
          <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap">{texto}</p>
        ) : (
          <p className="text-sm text-muted-foreground">{T.previaVazia}</p>
        )}
        <Recolhivel aberto={Boolean(valores.rodape.trim())}>
          <div className="pt-1.5">
            <p className="text-xs wrap-anywhere text-muted-foreground">{valores.rodape}</p>
          </div>
        </Recolhivel>
      </div>
      <Recolhivel aberto={botoes.length > 0} className="-mt-3">
        <div className="pt-3">
          <ul className="grid gap-1.5">
            {botoes.map((botao, indice) => {
              const Icone = ICONES[botao.tipo];

              return (
                <li
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-primary shadow-2xs"
                  key={indice}
                >
                  <Icone aria-hidden="true" className="size-3.5" />
                  {botao.texto}
                </li>
              );
            })}
          </ul>
        </div>
      </Recolhivel>
    </section>
  );
}
