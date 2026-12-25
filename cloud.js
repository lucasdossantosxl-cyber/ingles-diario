// Login com Google e cópia na nuvem. Só carrega o Firebase para quem entra na conta.
// Esta configuração é pública por natureza: quem protege os dados são as regras em firestore.rules.
const CONFIG = { apiKey: 'AIzaSyBbrfKWAnDCL0p4hnR2pCHxfVGS-j5Y9NE', authDomain: 'ingles-diario-55c0a.firebaseapp.com', projectId: 'ingles-diario-55c0a', appId: '1:546991599572:web:2fcfc30917b4732f417041' };
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-', KEY = 'ingles-conta';
let kit, user = null;

const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const mark = v => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch {} };
export const linked = () => !!saved(); // já entrou neste aparelho
export const who = () => user;
export function warm() { // deixa pronto antes do toque: senão o Chrome bloqueia a janela de login
  return kit ??= Promise.all(['app', 'auth', 'firestore-lite'].map(x => import(`${SDK}${x}.js`))).then(([a, auth, db]) => {
    const app = a.initializeApp(CONFIG); return { auth, db, a: auth.getAuth(app), d: db.getFirestore(app) };
  }).catch(e => { kit = null; throw e; });
}
export async function resume() { // volta a sessão de quem já entrou
  if (!saved()) return null;
  const k = await warm(); await k.a.authStateReady(); user = k.a.currentUser;
  return user;
}
export async function enter(sameOwner) {
  const k = await warm(), p = new k.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
  const r = await k.auth.signInWithPopup(k.a, p), before = saved();
  if (before && before !== r.user.uid && !sameOwner()) { await k.auth.signOut(k.a); return null; }
  user = r.user; mark(user.uid);
  return user;
}
export async function leave() { const k = await warm(); await k.auth.signOut(k.a); user = null; mark(null); }
const place = k => k.db.doc(k.d, 'users', user.uid);
// Lê, junta e grava de uma vez: dois aparelhos ao mesmo tempo não apagam um ao outro.
export async function exchange(join) {
  const k = await warm();
  return k.db.runTransaction(k.d, async t => {
    const got = await t.get(place(k)), { text, changed } = join(got.exists() ? got.data().data : null);
    if (text.length > 900000) throw Object.assign(Error('grande demais'), { code: 'grande' });
    if (changed) t.set(place(k), { data: text, updated: k.db.serverTimestamp() });
    return text;
  });
}
export async function erase() { const k = await warm(); await k.db.deleteDoc(place(k)); await leave(); }
