// Grava a voz para comparar com a frase. Fica só na memória: nunca vira arquivo nem sai do aparelho.
export const can = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
const LIMIT = 180000; // 3 minutos: ninguém esquece o microfone ligado
let rec, sound, clip, playing, turn = 0;
export const on = () => rec?.state === 'recording';
export const has = () => !!clip;
const hush = () => { try { playing?.stop(); } catch {} playing = null; };

export async function start(done) { // done: chamado quando a gravação termina, por toque ou pelo limite
  drop();
  const mine = ++turn, stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const close = () => stream.getTracks().forEach(t => t.stop());
  if (mine !== turn) return close(); // saiu da tela enquanto o celular pedia a permissão
  const parts = [], r = rec = new MediaRecorder(stream), end = setTimeout(stop, LIMIT);
  r.ondataavailable = e => parts.push(e.data);
  r.onstop = async () => {
    clearTimeout(end); close();
    if (mine !== turn) return;
    try { sound ??= new AudioContext(); clip = await sound.decodeAudioData(await new Blob(parts, { type: r.mimeType }).arrayBuffer()); } catch { clip = null; }
    if (mine === turn) done(!!clip);
  };
  r.start();
}
export const stop = () => { if (on()) rec.stop(); };
export async function play() {
  hush(); await sound.resume();
  playing = sound.createBufferSource(); playing.buffer = clip; playing.connect(sound.destination); playing.start();
}
export function drop() { turn++; stop(); hush(); clip = null; }
