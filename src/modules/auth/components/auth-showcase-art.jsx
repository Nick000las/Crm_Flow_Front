/**
 * @file Arte geométrica abstrata e plana da marca Matiz exibida no painel lateral da tela de
 * autenticação, fundida diretamente na superfície azul-marinho `#101c31`.
 */
import matizLoginArt from '@/assets/brand/matiz-login-art.png';

/**
 * Ilustração geométrica abstrata do painel de apresentação do Matiz.
 *
 * @param {{ className?: string }} props
 */
export function AuthShowcaseArt({ className }) {
  return (
    <img
      alt=""
      aria-hidden="true"
      className={className ?? 'block h-auto w-full select-none object-contain'}
      decoding="async"
      src={matizLoginArt}
    />
  );
}
