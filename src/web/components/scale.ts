/** Passo "tondo" tra le linee orizzontali e limiti dell'asse che le contengono tutte. */
export const cashScale = (values: readonly number[]) => {
  const minimum = Math.min(0, ...values);
  const maximum = Math.max(1, ...values);
  const rawStep = (maximum - minimum) / 5;
  const power = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 2.5, 5, 10].map((x) => x * power).find((x) => x >= rawStep) ?? rawStep;
  const low = Math.floor(minimum / step) * step;
  const high = Math.ceil(maximum / step) * step;
  const lines = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => low + i * step);
  return { low, high, step, lines };
};
