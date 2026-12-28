// Quando rever cada flashcard. É o FSRS-6, o algoritmo usado pelo Anki, com os pesos padrão.
// Fórmulas e pesos: https://github.com/open-spaced-repetition/ts-fsrs (licença MIT).
// s = quantos dias a memória dura, d = dificuldade de 1 a 10. Nota: 1 errei, 2 difícil, 3 lembrei.
const W = [.212, 1.2931, 2.3065, 8.2956, 6.4133, .8334, 3.0194, .001, 1.8722, .1666, .796, 1.4835, .0614, .2629, 1.6483, .6014, 1.8729, .5425, .0912, .0658, .1542];
const DECAY = -W[20], FACTOR = .9 ** (1 / DECAY) - 1;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x)), days = s => clamp(s, .001, 36500);
const firstD = g => W[4] - Math.exp((g - 1) * W[5]) + 1;
export const recall = (t, s) => (1 + FACTOR * t / s) ** DECAY; // chance de lembrar depois de t dias

export function remember(m, t, g) { // m: { s, d } ou null para cartão novo
  if (!m) return { s: W[g - 1], d: clamp(firstD(g), 1, 10) };
  const { s, d } = m, r = recall(t, s);
  const moved = d - W[6] * (g - 3) * (10 - d) / 9;
  let next;
  if (t === 0) { const k = s ** -W[19] * Math.exp(W[17] * (g - 3 + W[18])); next = s * (g > 1 ? Math.max(k, 1) : k); }
  else if (g === 1) next = Math.min(s / Math.exp(W[17] * W[18]), W[11] * d ** -W[12] * ((s + 1) ** W[13] - 1) * Math.exp((1 - r) * W[14]));
  else next = s * (1 + Math.exp(W[8]) * (11 - d) * s ** -W[9] * (Math.exp((1 - r) * W[10]) - 1) * (g === 2 ? W[15] : 1));
  return { s: days(next), d: clamp(W[7] * firstD(4) + (1 - W[7]) * moved, 1, 10) };
}
// Dias até a chance de lembrar cair para 90%. No máximo seis meses, para nada sumir de vez.
export const wait = s => clamp(Math.round(s), 1, 180);
