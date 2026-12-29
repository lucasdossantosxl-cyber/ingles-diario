// O que muda entre site e app. Esta é a versão do site; a do app fica em native/platform.js.
export const NATIVE = false;
export const link = location.origin + location.pathname;
export function speak(text, rate) {
  if (!('speechSynthesis' in window)) return Promise.reject();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = rate; speechSynthesis.speak(u);
  return Promise.resolve();
}
export async function google({ auth, a }) {
  const p = new auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
  return (await auth.signInWithPopup(a, p)).user;
}
export const forget = async () => {};
export const hush = () => window.speechSynthesis?.cancel();
export const newest = async () => null; // o site se atualiza sozinho
export async function file(name, type, text) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export const reminding = () => false;
export const remind = async () => false; // no site, o lembrete é a agenda
export const later = async () => false;
export const dropLater = () => {};
export function start() { if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); }
