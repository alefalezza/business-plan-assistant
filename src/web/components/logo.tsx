/* Logo in testata: il simbolo con i colori del tema e il nome come testo. */
import { APP_NAME } from '../../shared/appName.ts';

export const Logo = () => (
  <b className="logo">
    <svg viewBox="65 32.5 90 135" aria-hidden="true">
      <path
        d="M65 100a45 45 0 1 1 90 0h-25a20 20 0 1 0-40 0v55a12.5 12.5 0 0 1-25 0z"
        style={{ fill: 'var(--logo-a)' }}
      />
      <path
        d="M155 100a45 45 0 1 1-90 0V45a12.5 12.5 0 0 1 25 0v55a20 20 0 1 0 40 0z"
        style={{ fill: 'var(--logo-b)' }}
      />
    </svg>
    {APP_NAME}
  </b>
);
