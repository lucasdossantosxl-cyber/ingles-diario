# Inglês de hoje: contexto para novas criações

App pessoal para estudar inglês todo dia. Dono: trabalha em TI, nível A2, quer fluência. Dois planos antigos falharam: um por esquecimento, outro por ser bagunçado. Falar com ele em português simples.

## Regras do produto
- Uma tarefa por dia, em uma tela só, com link direto e botão de concluir.
- O tempo sobe 5 minutos só depois de 7 lições feitas. Dia perdido não acumula.
- Alterna aula e conversa por voz com IA (ChatGPT, Gemini ou Claude), com prompt pronto e um foco de língua.
- Outros estudos (Duolingo, curso, escuta) somam no total, com o tempo que a pessoa decide. Não avançam a lição.
- Tudo funciona sem conta e sem internet. O login só leva o progresso entre aparelhos.
- Visual: colorido, letras grandes, uma ação principal por tela. Nada de menus carregados.
- Textos em português simples e direto. Conteúdo novo precisa ter fonte conferida.

## Regras técnicas
- JavaScript puro, sem framework. `logic.js` guarda as regras, sem tela e testável. `lessons.js` guarda o conteúdo. `screens.js` e `sheets.js` montam as telas e janelas, `ui.js` os pedaços, e `app.js` tem o estado e as ações.
- Lição nova entra sempre no fim da lista: o progresso é guardado pelo número. Arquivo novo do site entra em `FILES` no `sw.js`.
- O site no GitHub Pages sai da `main` pelo workflow `site.yml`, sem build, e só se os testes passarem. O app nativo sai de `www/`, gerado por `npm run build:web`.
- Diferenças entre site e app ficam só em `platform.js` e `sdk.js` (site) e nas versões em `native/` (app).
- A cada versão: mudar `package.json`, o `CACHE` em `sw.js` e `VERSION` em `ui.js`. O teste confere.
- Dados que entram (cópia, nuvem, texto colado) passam por `readBackup` ou `parsePhrases`, e todo texto vai à tela com `esc`.
- Antes de entregar: `npm test`, `npm run e2e` e, se mexer no app, `npm run build:web`.

## Limites
- Publicar só na conta pessoal do GitHub e só depois do "pode publicar" do dono.
- Nada de senha, chave de assinatura, conta de serviço, e-mail pessoal ou dado de empresa no repositório.
- A configuração web do Firebase é pública. Quem protege os dados é `firestore.rules`.

## Plano do app nativo
O iPhone está parado desde a 0.9.2: não atualize nem teste, só mantenha a pasta `ios/`.
Capacitor para Android e iPhone, appId `com.lucassantos.inglesdiario`, nome "Inglês de hoje", webDir `www`.
Firebase por npm no app, login Google nativo, voz nativa, links abertos pelo sistema, botão voltar, lembrete local, APK de teste gerado pelo GitHub Actions.
Pronto quando: abre no celular, entra com Google, salva, lê em voz alta e funciona em modo avião; o projeto iOS roda no simulador; o site continua igual.
