// Conteúdo do app. A ordem é: aula, conversa, aula, conversa...
const BC = 'https://learnenglish.britishcouncil.org/free-resources/';
const pair = (path, title, pt, talk, situation, twist) => [
  { type: 'aula', title: pt, en: title, url: BC + path },
  { type: 'conversa', title: talk, situation, twist },
];

export const LESSONS = [
  ...pair('speaking/a2/talking-about-your-job', 'Talking about your job', 'Falar do seu trabalho',
    'Explicar o que você faz', 'You just met me at an online event. Ask me what I do in IT.', 'You do not know anything about technology, so I must explain it in simple words.'),
  ...pair('listening/a2/changing-meeting-time', 'Changing a meeting time', 'Mudar o horário de uma reunião',
    'Remarcar uma reunião', 'You are my colleague. I need to move our meeting to another time.', 'You cannot accept the first new time. We must find another one.'),
  ...pair('listening/a2/morning-briefing', 'A morning briefing', 'Uma reunião da manhã',
    'Dar sua atualização na daily', 'You lead our daily meeting. Ask what I did yesterday, what I will do today, and if I am blocked.', 'You did not understand one of my tasks. Ask me to explain it again.'),
  ...pair('speaking/a2/giving-instructions', 'Giving instructions', 'Dar instruções',
    'Guiar um colega passo a passo', 'You are a new colleague. Ask me how to connect to a printer or restart a computer.', 'One step does not work. Tell me and ask for help.'),
  ...pair('speaking/a2/showing-interest', 'Showing interest', 'Mostrar interesse',
    'Conversar antes da reunião', 'We are waiting for a meeting to start. Make small talk about the weekend.', 'You tell me surprising news. I must react and ask you questions.'),
  ...pair('listening/a2/leaving-message', 'Leaving a message', 'Deixar uma mensagem',
    'Avisar de um problema', 'You are on the support team of an imaginary company. I call to say that a website is slow.', 'You need more details: when it started and who is affected.'),
  ...pair('speaking/a2/apologising', 'Apologising', 'Pedir desculpas',
    'Avisar de um atraso', 'You are waiting for my report. I am late. I must apologise and give a new date.', 'The new date is a problem for you. We must find a solution.'),
  ...pair('listening/a2/whos-who-office', "Who's who in the office", 'Quem é quem no escritório',
    'Apresentar seu time', 'You are new in the team. Ask me who does what, using imaginary names.', 'You ask who can help you with three different problems.'),
  ...pair('speaking/a2/talking-about-personal-interests', 'Talking about personal interests', 'Falar do que você gosta',
    'Falar dos seus hobbies', 'We are having coffee. Ask me about my hobbies and tell me about yours.', 'You want to try my hobby. Ask me how to start.'),
  ...pair('listening/a2/invitation-party', 'An invitation to a party', 'Um convite',
    'Combinar um almoço', 'You are my colleague. I invite you to lunch. We must choose the day, time and place.', 'You do not eat meat and you can only go late.'),
  ...pair('listening/a2/transport-announcements', 'Transport announcements', 'Avisos no transporte',
    'Resolver um problema de viagem', 'You work at a train station. My train is cancelled. I need help.', 'The next train is full. Offer me two other options.'),
  ...pair('listening/a2/four-conversations', 'Four conversations', 'Quatro conversas curtas',
    'Pedir ajuda quando travou', 'You are a helpful colleague. I am stuck on a task and I ask you for help.', 'Your first idea does not work. Ask me what I tried before.'),
];

// Usadas na tarefa de 5 minutos enquanto ainda não há frases salvas.
export const STARTER = [
  { pt: 'Estou trabalhando em uma tarefa nova.', en: 'I’m working on a new task.' },
  { pt: 'Você pode repetir, por favor?', en: 'Can you say that again, please?' },
  { pt: 'Preciso de mais tempo para terminar.', en: 'I need more time to finish.' },
];
