/* Chiavi per gli elenchi di React. Voci e messaggi non hanno un identificativo: ognuno riceve un numero. */
const keys = new WeakMap<object, number>();
let last = 0;

/** Sempre la stessa per lo stesso oggetto, finché la pagina è aperta. */
export const keyOf = (item: object) => {
  const key = keys.get(item) ?? ++last;
  keys.set(item, key);
  return key;
};
