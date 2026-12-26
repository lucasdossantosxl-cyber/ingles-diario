// Site: o Firebase vem pronto do Google, só quando a pessoa usa a conta. O app usa native/sdk.js.
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-';
export const load = () => Promise.all(['app', 'auth', 'firestore-lite'].map(x => import(`${SDK}${x}.js`)));
export const authOf = (auth, app) => auth.getAuth(app);
