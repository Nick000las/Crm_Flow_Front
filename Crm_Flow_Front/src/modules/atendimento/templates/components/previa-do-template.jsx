/**
 * @file Prévia da mensagem do template como o cliente a recebe: cabeçalho, texto com os exemplos,
 * rodapé e botões.
 */
import { ExternalLink, Phone, Reply } from 'lucide-react';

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
    <section aria-label={T.previa} className="grid content-start gap-3">
      <h3 className="eyebrow">{T.previa}</h3>
      <div className="grid gap-1.5 rounded-xl border border-border bg-card p-3.5 shadow-xs">
        {valores.cabecalho.trim() && (
          <p className="text-sm font-semibold wrap-break-word">{valores.cabecalho}</p>
        )}
        {texto.trim() ? (
          <p className="text-sm leading-relaxed wrap-break-word whitespace-pre-wrap">{texto}</p>
        ) : (
          <p className="text-sm text-muted-foreground">{T.previaVazia}</p>
        )}
        {valores.rodape.trim() && (
          <p className="text-xs wrap-break-word text-muted-foreground">{valores.rodape}</p>
        )}
      </div>
      {botoes.length > 0 && (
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
      )}
    </section>
  );
}
