/**
 * @file Passo extra do assistente quando a rotina vem de um exemplo pronto (S2-A11): explica o que o
 * exemplo faz e o que o dono deve ajustar antes de ativar. Só leitura; nada é gravado.
 */
import { TEXTOS_ROTINAS as T } from '../../lib/rotinas-textos';

/**
 * @param {{ modelo: import('../../api/rotinas.api').ModeloDeRotina }} props
 */
export function IntroDoExemplo({ modelo }) {
  return (
    <div className="grid gap-4" role="group" aria-labelledby="intro-do-exemplo-titulo">
      <h4 className="text-sm font-semibold tracking-tight" id="intro-do-exemplo-titulo">
        {T.introTitulo(modelo.titulo)}
      </h4>

      <section aria-label={T.introOQueFaz} className="grid gap-1">
        <h5 className="text-sm font-medium">{T.introOQueFaz}</h5>
        <p className="text-sm text-muted-foreground">{modelo.explicacao}</p>
        <p className="text-xs text-muted-foreground">{T.exemploSemFechamento}</p>
      </section>

      <section aria-label={T.introAjustar} className="grid gap-1">
        <h5 className="text-sm font-medium">{T.introAjustar}</h5>
        <ul className="grid list-disc gap-1 pl-5 text-sm text-muted-foreground">
          {modelo.ajustes.map((ajuste) => (
            <li key={ajuste}>{ajuste}</li>
          ))}
        </ul>
      </section>

      <p className="text-xs text-muted-foreground" role="note">
        {T.introRodape}
      </p>
    </div>
  );
}
