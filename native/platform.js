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

const KEY = 'ingles-aviso', ID = 1;
export const reminding = () => localStorage.getItem(KEY) === '1';
export async function remind(on, time) { // devolve se o aviso ficou ligado
  if (on && (await LocalNotifications.requestPermissions()).display !== 'granted') on = false;
  await LocalNotifications.cancel({ notifications: [{ id: ID }] }).catch(() => {});
  if (on) {
    const [hour, minute] = time.split(':').map(Number);
    // Sem hora exata: pode atrasar alguns minutos, mas não pede permissão especial de alarme.
    await LocalNotifications.schedule({ notifications: [{ id: ID, title: 'Inglês de hoje', body: 'Sua tarefa de inglês de hoje', isExactNotification: false, schedule: { on: { hour, minute }, allowWhileIdle: true } }] });
  }
  localStorage.setItem(KEY, on ? '1' : '0');
  return on;
}
export function start(back) {
  App.addListener('backButton', () => { if (!back()) App.minimizeApp(); });
  SystemBars.setStyle({ style: SystemBarsStyle.Default }).catch(() => {});
}
