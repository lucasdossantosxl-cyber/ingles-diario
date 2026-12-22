// Conteúdo do app. A ordem é: aula, conversa, aula, conversa...
const BC = 'https://learnenglish.britishcouncil.org/free-resources/';
const pair = (path, title, pt, talk, situation, twist) => [
  { type: 'aula', level: path.split('/')[1].toUpperCase(), title: pt, en: title, url: BC + path },
  { type: 'conversa', level: path.split('/')[1].toUpperCase(), title: talk, situation, twist },
];

export const LESSONS = [
  ...pair('speaking/a2/talking-about-your-job', 'Talking about your job', 'Falar do seu trabalho',
    'Explicar o que você faz', 'You just met me at an online event. Ask me what I do in IT.', 'You do not know anything about technology, so I must explain it in simple words.'),
  ...pair('listening/a2/changing-meeting-time', 'Changing a meeting time', 'Mudar o horário de uma reunião',
    'Remarcar uma reunião', 'You are my colleague. I need to move our meeting to another time.', 'You cannot accept the first new time. We must find another one.'),
  ...pair('listening/a2/morning-briefing', 'A morning briefing', 'Uma reunião da manhã',
    'Dar avisos e sua atualização do dia', 'We are in the morning meeting. I give two short announcements and say what I will do today. Ask me about each one.', 'You arrived late and missed the first announcement. Ask me to say it again in other words.'),
  ...pair('speaking/a2/giving-instructions', 'Giving instructions', 'Dar instruções',
    'Guiar um colega passo a passo', 'You are a new colleague. Ask me how to connect to a printer or restart a computer.', 'One step does not work. Tell me and ask for help.'),
  ...pair('speaking/a2/showing-interest', 'Showing interest', 'Mostrar interesse',
    'Conversar antes da reunião', 'We are waiting for a meeting to start. Make small talk about the weekend.', 'You tell me surprising news. I must react and ask you questions.'),
  ...pair('listening/a2/leaving-message', 'Leaving a message', 'Deixar uma mensagem',
    'Deixar um recado sobre um problema', 'I call an imaginary company because a website is slow. The person I need is out. Take my message: the reason, when it started, and when to call me back.', 'The line is bad. Ask me to repeat and spell two things.'),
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
    'Responder em uma entrevista', 'You interview me for an IT job at an imaginary company. Ask about my experience, my strengths and why I want the job.', 'Ask me about a difficult problem at work and how I solved it.'),

  // Nível B1
  ...pair('speaking/b1/agreeing-disagreeing', 'Agreeing and disagreeing', 'Concordar e discordar',
    'Discordar com educação', 'We are choosing a tool for our team. You prefer one option and I prefer another. Discuss it with me.', 'You make a strong argument against my option. I must agree with part of it and defend the rest.'),
  ...pair('listening/b1/making-decision', 'Making a decision', 'Tomar uma decisão',
    'Decidir como fazer um projeto', 'We are planning an imaginary project. Ask me what we should do first, how long it takes and why.', 'We have half the time now. Ask me what we should cut.'),
  ...pair('speaking/b1/asking-favour', 'Asking a favour', 'Pedir um favor',
    'Pedir ajuda quando travou', 'You are my colleague. I am stuck on a task and I need your help today.', 'You are very busy. I must offer you something in return.'),
  ...pair('listening/b1/phone-call-customer', 'A phone call from a customer', 'A ligação de um cliente',
    'Atender um cliente com um problema', 'You are a customer of an imaginary company. Your access does not work. I answer your call and help you.', 'My first solution does not work and you are a little angry.'),
  ...pair('speaking/b1/responding-news', 'Responding to news', 'Reagir a notícias',
    'Reagir a boas e más notícias', 'You are a friend. Tell me one piece of good news and one piece of bad news. I react and ask questions.', 'Now I tell you some news from my life. Ask me how I feel about it.'),
  ...pair('listening/b1/team-meeting-about-diversity', 'A team meeting about diversity', 'Uma reunião de equipe',
    'Conduzir uma reunião', 'I lead a short team meeting about how we can work better together. You are two people in the team with different ideas.', 'The two people do not agree. I must find a next step.'),
  ...pair('listening/b1/interview-about-listening-skills', 'An interview about listening skills', 'Como entender melhor quem fala rápido',
    'Explicar um erro e como reproduzir', 'I found a bug in an imaginary app. Ask me what happened, the steps to see it again, and what I expected.', 'You speak a little faster. When I do not understand, I must ask you to explain.'),
  ...pair('listening/b1/work-life-balance', 'Work–life balance', 'Trabalho e vida pessoal',
    'Dar sua opinião e defender', 'Ask me if people should answer work messages at night. Ask for reasons and examples.', 'You have the opposite opinion. Challenge my reasons politely.'),
];

// Fala de 4, 3 e 2 minutos sobre o mesmo assunto, para ganhar velocidade.
export const CHALLENGE = { type: 'desafio', title: 'Fale do mesmo assunto três vezes' };

// Usadas na tarefa de 5 minutos enquanto ainda não há frases salvas.
export const STARTER = [
  { pt: 'Estou trabalhando em uma tarefa nova.', en: 'I’m working on a new task.' },
  { pt: 'Você pode repetir, por favor?', en: 'Can you say that again, please?' },
  { pt: 'Preciso de mais tempo para terminar.', en: 'I need more time to finish.' },
];
