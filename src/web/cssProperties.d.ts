import 'react';

declare module 'react' {
  interface CSSProperties {
    /** Colore di una voce della legenda. */
    '--c'?: string;
  }
}
