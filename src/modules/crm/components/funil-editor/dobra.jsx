/**
 * @file Parte recolhida de uma tela de configuração: o básico fica à vista e o resto abre no clique.
 */
import { useState } from 'react';

/**
 * @param {{ titulo: string, forcar?: boolean, children: import('react').ReactNode }} props
 *   `forcar`: abre sozinha quando há um erro lá dentro
 */
export function Dobra({ titulo, forcar = false, children }) {
  const [aberta, setAberta] = useState(false);

  return (
    <details
      className="text-sm"
      onToggle={(event) => setAberta(event.currentTarget.open)}
      open={aberta || forcar}
    >
      <summary className="w-fit cursor-pointer rounded-md text-sm font-medium text-muted-foreground outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50">
        {titulo}
      </summary>
      <div className="grid gap-3 pt-3">{children}</div>
    </details>
  );
}
