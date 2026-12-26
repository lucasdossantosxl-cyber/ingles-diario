// App: o Firebase vai dentro do pacote. Sem getAuth(), que tenta abrir janelas do navegador e trava no iPhone.
export const load = () => Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore/lite')]);
export const authOf = (auth, app) => auth.initializeAuth(app, { persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence] });
