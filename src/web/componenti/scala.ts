/** Passo "tondo" tra le linee orizzontali e limiti dell'asse che le contengono tutte. */
export const scalaCassa = (valori: readonly number[]) => {
  const minimo = Math.min(0, ...valori);
  const massimo = Math.max(1, ...valori);
  const grezzo = (massimo - minimo) / 5;
  const potenza = 10 ** Math.floor(Math.log10(grezzo));
  const passo = [1, 2, 2.5, 5, 10].map((x) => x * potenza).find((x) => x >= grezzo) ?? grezzo;
  const basso = Math.floor(minimo / passo) * passo;
  const alto = Math.ceil(massimo / passo) * passo;
  const linee = Array.from({ length: Math.round((alto - basso) / passo) + 1 }, (_, i) => basso + i * passo);
  return { basso, alto, passo, linee };
};
