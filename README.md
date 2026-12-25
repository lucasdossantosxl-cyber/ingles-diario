# Inglês de hoje

App pessoal: uma tarefa de inglês por dia, alternando aula e conversa por voz com IA.

- Rodar: `npm start` e abrir http://localhost:4173
- Testar: `npm test`
- `lessons.js` tem as lições, `logic.js` as regras, `store.js` o armazenamento, `app.js` as telas.

Os dados ficam no aparelho. Quem entra com Google também guarda uma cópia no Firestore (`cloud.js`), protegida por `firestore.rules`.

- Testar no navegador: `npm run e2e` (usa um Chrome separado; aceita um endereço, para testar o site publicado).
