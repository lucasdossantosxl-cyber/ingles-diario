// Versão do app (Android e iPhone). Mesmas funções de platform.js.
import { App } from '@capacitor/app';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Share } from '@capacitor/share';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';

export const NATIVE = Capacitor.isNativePlatform();
export const link = 'https://lucasdossantosxl-cyber.github.io/ingles-diario/';
export const speak = async (text, rate) => { await TextToSpeech.stop().catch(() => {}); await TextToSpeech.speak({ text, lang: 'en-US', rate }); };
export const hush = () => { TextToSpeech.stop().catch(() => {}); };
// Última versão publicada no GitHub. Só no Android, porque o APK de teste não se atualiza sozinho.
export async function newest() {
  if (Capacitor.getPlatform() !== 'android') return null;
  const r = await fetch('https://api.github.com/repos/lucasdossantosxl-cyber/ingles-diario/releases/latest');
  return r.ok ? (await r.json()).tag_name : null;
}

// O Google abre a janela do próprio celular e devolve um token; o Firebase do app entra com ele.
export async function google({ auth, a }) {
  try {
    const r = await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true });
    if (!r.credential?.idToken) throw Error('sem token');
    return (await auth.signInWithCredential(a, auth.GoogleAuthProvider.credential(r.credential.idToken))).user;
  } catch (e) { throw /cancel/i.test(e.message) ? Object.assign(Error('cancelado'), { code: 'auth/popup-closed-by-user' }) : e; }
}
export const forget = () => FirebaseAuthentication.signOut().catch(() => {});

// Baixar arquivo não existe dentro do app: abre o compartilhar do celular.
export async function file(name, type, data) {
  const { uri } = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache, encoding: Encoding.UTF8 });
  await Share.share({ files: [uri] }).catch(() => {});
}

const KEY = 'ingles-aviso', DAILY = Array.from({ length: 60 }, (_, i) => ({ id: i + 1 })), LATER = 99;
// Sem hora exata: pode atrasar alguns minutos, mas não pede permissão especial de alarme.
const notice = (id, at, body) => ({ id, title: 'Inglês de hoje', body, isExactNotification: false, schedule: { at: new Date(at), allowWhileIdle: true } });
const allowed = async ask => (await (ask ? LocalNotifications.requestPermissions() : LocalNotifications.checkPermissions())).display === 'granted';
let line = Promise.resolve(); // um pedido por vez: dois juntos poderiam misturar as listas
export const reminding = () => localStorage.getItem(KEY) === '1';
export function remind(on, times, ask = true) { // times: um aviso por dia. Devolve se ficou ligado
  const job = line.then(async () => {
    if (on && !await allowed(ask)) on = false;
    await LocalNotifications.cancel({ notifications: DAILY }).catch(() => {});
    if (on) await LocalNotifications.schedule({ notifications: times.slice(0, DAILY.length).map((at, i) => notice(i + 1, at, 'Sua tarefa de inglês de hoje')) });
    localStorage.setItem(KEY, on ? '1' : '0');
    return on;
  });
  line = job.catch(() => {});
  return job;
}
export async function later(at) { // “Estudar mais tarde”: um aviso só
  if (!await allowed(true)) return false;
  await LocalNotifications.schedule({ notifications: [notice(LATER, at, 'Chegou a hora que você escolheu')] });
  return true;
}
export const dropLater = () => { LocalNotifications.cancel({ notifications: [{ id: LATER }] }).catch(() => {}); };
export function start(back) {
  App.addListener('backButton', () => { if (!back()) App.minimizeApp(); });
  SystemBars.setStyle({ style: SystemBarsStyle.Default }).catch(() => {});
}
