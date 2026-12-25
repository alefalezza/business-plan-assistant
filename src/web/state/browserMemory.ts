/* Piccole preferenze ricordate dal browser. La memoria può essere bloccata: allora non si ricorda nulla. */
export const recall = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
export const remember = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};
