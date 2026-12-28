// Login com Google e cópia na nuvem. Só carrega o Firebase para quem entra na conta.
import { load, authOf } from './sdk.js';
import { google, forget } from './platform.js';
// Esta configuração é pública por natureza: quem protege os dados são as regras em firestore.rules.
const CONFIG = { apiKey: 'AIzaSyBbrfKWAnDCL0p4hnR2pCHxfVGS-j5Y9NE', authDomain: 'ingles-diario-55c0a.firebaseapp.com', projectId: 'ingles-diario-55c0a', appId: '1:546991599572:web:2fcfc30917b4732f417041' };
const KEY = 'ingles-conta', SENT = 'ingles-enviou'; // SENT: este aparelho já viu os dados desta conta na nuvem
let kit, user = null;

const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const mark = (v, key = KEY) => { try { v ? localStorage.setItem(key, v) : localStorage.removeItem(key); } catch {} };
const sent = () => { try { return localStorage.getItem(SENT) === user.uid; } catch { return false; } };
export const linked = () => !!saved(); // já entrou neste aparelho
export const who = () => user;
export function warm() { // deixa pronto antes do toque: senão o Chrome bloqueia a janela de login
  return kit ??= load().then(([a, auth, db]) => {
    const app = a.initializeApp(CONFIG); return { auth, db, a: authOf(auth, app), d: db.getFirestore(app) };
  }).catch(e => { kit = null; throw e; });
}
export async function resume() { // volta a sessão de quem já entrou
  if (!saved()) return null;
  const k = await warm(); await k.a.authStateReady(); user = k.a.currentUser;
  return user;
}
export async function enter(sameOwner) {
  const k = await warm(), u = await google(k), before = saved();
  if (before && before !== u.uid && !sameOwner()) { await k.auth.signOut(k.a); await forget(); return null; }
  user = u; mark(user.uid); mark(null, SENT); // entrar de novo é um pedido para voltar a salvar
  return user;
}
export async function leave() { const k = await warm(); await k.auth.signOut(k.a); await forget(); user = null; mark(null); mark(null, SENT); }
const place = k => k.db.doc(k.d, 'users', user.uid);
// Lê, junta e grava de uma vez: dois aparelhos ao mesmo tempo não apagam um ao outro.
export async function exchange(join) {
  const k = await warm();
  const text = await k.db.runTransaction(k.d, async t => {
    const got = await t.get(place(k));
    if (!got.exists() && sent()) throw Object.assign(Error('apagada'), { code: 'apagada' }); // apagaram em outro aparelho: não manda de volta
    const { text, changed } = join(got.exists() ? got.data().data : null);
    if (text.length > 900000) throw Object.assign(Error('grande demais'), { code: 'grande' });
    if (changed) t.set(place(k), { data: text, updated: k.db.serverTimestamp() });
    return text;
  });
  mark(user.uid, SENT);
  return text;
}
export async function erase() { // apaga os dados e a conta; devolve false se só a conta ficou para trás
  const k = await warm(); await k.db.deleteDoc(place(k));
  const gone = await k.auth.deleteUser(k.a.currentUser).then(() => true, () => false); // o Firebase pede login recente
  await leave(); return gone;
}
