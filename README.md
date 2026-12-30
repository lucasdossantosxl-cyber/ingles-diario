# Inglês de hoje

<img src="icon-192.png" width="96" alt="Ícone do app: um balão de conversa com um sinal de feito">

Uma tarefa de inglês por dia, alternando aula e conversa por voz com IA. Feito para quem trabalha em TI e quer sair do A2.

Versão atual: **0.9.2**. O número aparece no fim de **Ajustes**.

## Usar
- **No navegador:** https://lucasdossantosxl-cyber.github.io/ingles-diario/
- **No Android:** [baixe o APK](https://github.com/lucasdossantosxl-cyber/ingles-diario/releases/latest/download/ingles-de-hoje.apk), toque no arquivo e em **Instalar**. O que mudou em cada versão está em [Releases](https://github.com/lucasdossantosxl-cyber/ingles-diario/releases). É uma versão de teste, fora da Play Store.
- **No computador:** abra o site no Chrome ou no Edge e use a opção de instalar, na barra de endereço ou no menu. Ele ganha ícone e janela própria.
- **No iPhone:** use o site. O app para iPhone está parado.

## Como estudar
1. Abra o app e faça a tarefa do dia: uma aula ou uma conversa por voz com a IA.
2. Na conversa, diga “finish” no fim. Copie a resposta da IA e cole no app: ele guarda as frases e os seus erros.
3. Toque em **Feito**. Se quiser mais, faça o treino, que usa os seus erros.
4. Revise os **Flashcards** do dia. Dá para criar os seus, colar uma lista ou trazer texto do Anki. Cada um volta perto do dia em que você iria esquecer.
5. Em **Mais treinos** há uma história curta para ouvir, repetir e contar, um jogo de palavras e conversas com a sua própria situação.
   Nas histórias dá para gravar a sua voz e comparar. O áudio não sai do aparelho e some no fim.
6. Em **Minha evolução** fica o resumo da semana, com os erros que mais se repetem.
7. Uma vez por mês, grave a **Fala do mês** e compare com a anterior.

## Atualizar sem perder o progresso
- **No site:** não precisa fazer nada. A versão nova baixa sozinha e vale na próxima vez que você abrir.
- **No Android:** o app avisa na tela inicial quando sai versão nova. Instale o APK **por cima** do antigo. Não desinstale antes: desinstalar apaga o que está só no aparelho.
- **Site e app guardam o progresso separado.** Para juntar os dois, ou trocar de celular, use **Ajustes > Salvar cópia** em um e **Trazer cópia** no outro. Quem tem a conta liberada também pode entrar com Google nos dois, e o progresso se junta sozinho.
- **Limpar os dados do navegador apaga o progresso do site.** Salve uma cópia de vez em quando.
- **Onde está salvo?** A tela inicial mostra “Salvo na nuvem” ou “Só neste aparelho”. Tocar nesse texto abre a conta.

## O que tem
- 92 lições do A2 ao B2, cada uma com um foco de gramática.
- Conversa por voz no ChatGPT, Gemini ou Claude, com o prompt pronto.
- Treino de escuta e gramática com os erros das suas conversas, revisão das suas frases e 16 conversas extras.
- Fala do mês: você grava 1 minuto no seu gravador e compara com o mês anterior.
- Tempo que sobe aos poucos: 5 minutos a mais a cada 7 lições feitas.
- Funciona sem conta e sem internet. As aulas, a conversa com a IA e o login precisam de internet.

Os dados ficam no aparelho. Quem entra com Google também guarda uma cópia no Firestore, protegida por `firestore.rules`. Hoje a conta só está liberada para o dono do projeto. Veja a [política de privacidade](https://lucasdossantosxl-cyber.github.io/ingles-diario/privacidade.html).

## Para quem vai mexer no código
- Rodar no computador: `npm start` e abrir http://localhost:4173. Esse endereço só funciona no computador onde o comando está rodando.
- Testar as regras: `npm test`. Testar no navegador: `npm run e2e` (usa um Chrome separado; aceita um endereço, para testar o site publicado).
- `lessons.js` tem as lições, `logic.js` as regras, `store.js` o armazenamento, `cloud.js` a conta, `screens.js` as telas, `sheets.js` as janelas, `ui.js` os pedaços e `app.js` as ações.
- Publicar: cada envio para a `main` roda os testes no GitHub (**Actions > Site**) e só depois publica. Em **Settings > Pages**, a origem precisa ser **GitHub Actions**.
- Na Release, o arquivo precisa se chamar `ingles-de-hoje.apk`, porque o link de baixar usa esse nome.

## App para Android e iPhone

O iPhone está parado: o projeto continua em `ios/`, mas o GitHub não o compila mais.

O site e o app usam o mesmo código. O site sai da `main`, sem build: `scripts/pack-site.mjs` só separa os arquivos dele. O app sai de `www/`, feito por `npm run build:web`, e o Capacitor o coloca dentro de um projeto Android e um iOS.

| O que muda | Site | App |
|---|---|---|
| Firebase (`sdk.js`) | baixado do Google | dentro do app, abre sem internet |
| Login (`platform.js`) | janela do navegador | conta Google do celular |
| Voz | Web Speech | voz do sistema, en-US, 0,9 |
| Lembrete | Google Agenda | notificação do celular, que não toca se você já estudou |
| Cópia de segurança | baixa um arquivo | abre o compartilhar |
| Service worker | sim | não |

As versões do app ficam em `native/`. O build troca os dois arquivos, então o site nunca carrega código do app. O app só pede o microfone para gravar a voz nas histórias (`voice.js`); a conversa por voz acontece no app da IA. Os links abrem fora dele: se o ChatGPT, o Gemini ou o Claude estiver instalado, o celular pode abrir direto nele.

### Caminho mais fácil no Android: APK do GitHub
1. Em [**Actions > App**](https://github.com/lucasdossantosxl-cyber/ingles-diario/actions/workflows/app.yml), abra a última execução e baixe `ingles-de-hoje-apk`.
2. Abra o APK no celular e permita instalar dessa origem.

### No computador
- Todos: Node 22 ou mais novo e `npm ci`.
- Android: Android Studio e **JDK 21** (o Capacitor 9 não aceita o 17). Com o celular em modo de depuração USB: `npm run cap:sync` e `npx cap run android`. Só o APK: `npm run android:apk`. O APK sai fechado para depuração; para inspecionar no Chrome, use `cd android && ./gradlew assembleDebug -Pdepurar` e nunca publique esse arquivo.
- iPhone: Mac com Xcode 26 ou mais novo. `npm run ios:open`, escolha seu time em **Signing & Capabilities** e rode.
- `npm run test:app` confere o app fingindo ser um Android, sem precisar de celular.

### Configurar o login Google no app
1. `sh scripts/chave.sh debug` cria a chave de teste e mostra SHA-1 e SHA-256.
2. Firebase > Configurações do projeto > **Adicionar app > Android**, com o pacote `com.lucassantos.inglesdiario` e as duas impressões. Baixe `google-services.json` para `android/app/`.
3. Para o iPhone, **Adicionar app > iOS** com o mesmo identificador. Arraste `GoogleService-Info.plist` para o grupo `App` no Xcode. Em **Info > URL Types**, adicione o valor de `REVERSED_CLIENT_ID`. Sem esse arquivo o app do iPhone fecha ao abrir.
4. Quando criar a chave de release, adicione as impressões dela. Depois da primeira publicação, adicione também as da **assinatura do Google Play** (Play Console > Integridade do app).

### Secrets do GitHub (Settings > Secrets and variables > Actions)
| Nome | Conteúdo |
|---|---|
| `GOOGLE_SERVICES_JSON` | o texto do `google-services.json` |
| `DEBUG_KEYSTORE_BASE64` | `base64 -i android/app/debug.keystore` |
| `RELEASE_KEYSTORE_BASE64` | `base64 -i android/app/release.keystore` |
| `RELEASE_STORE_PASSWORD` | senha da chave de release |
| `RELEASE_KEY_ALIAS`, `RELEASE_KEY_PASSWORD` | opcionais; o padrão é `ingles` e a mesma senha |

### Gerar a versão para a loja
1. `sh scripts/chave.sh release`. Guarde a chave e a senha fora do computador também.
2. Mude a versão em `package.json`. O número do Android sobe sozinho; no iPhone, mude em **General** no Xcode.
3. Actions > App > **Run workflow** com a opção do AAB marcada, ou `npm run android:release` com as variáveis `RELEASE_*`.

### Antes de publicar nas lojas
- [ ] **Regras do banco:** hoje só o e-mail do dono entra. Para outras pessoas usarem a conta, é preciso mudar `firestore.rules` e testar de novo.
- [ ] Play Store: conta de desenvolvedor, teste fechado se a conta for pessoal e nova, formulário de segurança dos dados, classificação indicativa, ícone 512, imagem 1024x500 e capturas.
- [ ] App Store: conta Apple Developer, capturas de iPhone, rótulos de privacidade e uma conta de teste para a revisão. A Apple costuma exigir outra opção de login com privacidade equivalente, como **Entrar com a Apple**, quando há login Google.
- [ ] Política de privacidade: `privacidade.html`, já publicada com o site.
- [ ] Apagar conta e dados: em Ajustes, dentro do app.
