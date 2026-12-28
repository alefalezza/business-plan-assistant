/* Logo: il simbolo con i colori del tema e, in testata, il nome come testo. */
import { APP_NAME } from '../../shared/appName.ts';

export const Logo = ({ symbolOnly = false }: { symbolOnly?: boolean }) => (
  <b className="logo">
    {/* Senza il nome accanto, è il simbolo a doverlo dire a chi non lo vede. */}
    <svg
      viewBox="65 32.5 90 135"
      role={symbolOnly ? 'img' : undefined}
      aria-label={symbolOnly ? APP_NAME : undefined}
      aria-hidden={symbolOnly ? undefined : true}
    >
      <path
        d="M65 100a45 45 0 1 1 90 0h-25a20 20 0 1 0-40 0v55a12.5 12.5 0 0 1-25 0z"
        style={{ fill: 'var(--logo-a)' }}
      />
      <path
        d="M155 100a45 45 0 1 1-90 0V45a12.5 12.5 0 0 1 25 0v55a20 20 0 1 0 40 0z"
        style={{ fill: 'var(--logo-b)' }}
      />
    </svg>
    {!symbolOnly && APP_NAME}
  </b>
);
