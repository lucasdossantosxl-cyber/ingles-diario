// Conteúdo do app. A ordem é: aula, conversa, aula, conversa...
const BC = 'https://learnenglish.britishcouncil.org/free-resources/';
const pair = (path, title, pt, talk, situation, twist) => [
  { type: 'aula', level: path.split('/')[1].toUpperCase(), title: pt, en: title, url: BC + path },
  { type: 'conversa', level: path.split('/')[1].toUpperCase(), title: talk, situation, twist },
];

const PAIRS = [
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

// Um foco de língua por par. [nome, nome em inglês, explicação, exemplo, erro comum, correção]
const FOCUS = [
  ['Presente simples', 'present simple', 'Para rotina e fatos. Com he, she e it, o verbo ganha -s.', 'She works in support.', 'She work with computers.', 'She works with computers.'],
  ['Pedir com can e could', 'requests with can and could', 'Depois de can ou could, o verbo vem sem “to”. Could é mais educado.', 'Could we move it to Friday?', 'Can we to change the time?', 'Can we change the time?'],
  ['Planos com going to', 'plans with going to', 'Para o que você já decidiu fazer. Não esqueça o am, is ou are.', 'I’m going to test it today.', 'I going to test it today.', 'I’m going to test it today.'],
  ['Dar instruções', 'imperatives and sequence words', 'Comece direto pelo verbo. Organize com first, then e finally.', 'First, open the menu. Then, click on Save.', 'You click in Save.', 'Click on Save.'],
  ['Perguntas no passado', 'past simple questions', 'O did já marca o passado, então o verbo volta para a forma normal.', 'What did you do on Saturday?', 'What did you did?', 'What did you do?'],
  ['Sempre use um sujeito', 'subject pronoun it', 'Em português dá para dizer só “é lento”. Em inglês, precisa do it.', 'It’s very slow today.', 'Is very slow today.', 'It’s very slow today.'],
  ['Pedir desculpas', 'sorry for + -ing', 'Depois de sorry for, o verbo ganha -ing.', 'I’m sorry for being late.', 'I’m sorry for be late.', 'I’m sorry for being late.'],
  ['Posse com ’s', 'possessive ’s', 'Quem tem vem primeiro, com ’s. Depois vem a coisa.', 'This is Maria’s computer.', 'This is the computer of Maria.', 'This is Maria’s computer.'],
  ['Falar do que gosta', 'like + -ing', 'Like não leva “of”. O verbo depois dele pode levar -ing.', 'I like playing football.', 'I like of playing football.', 'I like playing football.'],
  ['Dia e hora', 'prepositions on, at and in for time', 'On para dias, at para horas, in para meses e anos.', 'Let’s meet on Friday at noon.', 'Let’s meet in Friday.', 'Let’s meet on Friday.'],
  ['Dizer que existe', 'there is and there are', '“Ter” no sentido de existir é there is ou there are, não have.', 'There are two trains today.', 'Have two trains today.', 'There are two trains today.'],
  ['Experiência até hoje', 'present perfect with for and since', 'Começou antes e continua: have + particípio. For para duração, since para o início.', 'I’ve worked here for two years.', 'I work here since 2020.', 'I’ve worked here since 2020.'],
  ['Concordar e discordar', 'agree as a verb', 'Agree já é o verbo. Não use am, is ou are antes.', 'I don’t agree with this option.', 'I’m not agree with this.', 'I don’t agree with this.'],
  ['Condição real', 'first conditional', 'Depois de if, use o presente. O will fica na outra parte.', 'If we have time, we’ll add it.', 'If we will have time, we’ll add it.', 'If we have time, we’ll add it.'],
  ['Pedir com would you mind', 'would you mind + -ing', 'É um pedido bem educado. O verbo depois leva -ing.', 'Would you mind helping me?', 'Would you mind to help me?', 'Would you mind helping me?'],
  ['Pergunta indireta', 'indirect questions', 'Depois de can you tell me, a ordem é de frase normal, não de pergunta.', 'Can you tell me what the problem is?', 'Can you tell me what is the problem?', 'Can you tell me what the problem is?'],
  ['Bored ou boring', 'adjectives with -ed and -ing', '-ed é como a pessoa se sente. -ing é o que causa isso.', 'I’m surprised. The news is surprising.', 'I’m very boring today.', 'I’m very bored today.'],
  ['Sugerir', 'suggest + -ing', 'Depois de suggest, o verbo leva -ing, sem “to”.', 'I suggest starting with the tests.', 'I suggest to start with the tests.', 'I suggest starting with the tests.'],
  ['O que estava acontecendo', 'past continuous and past simple', 'Was ou were + -ing para a ação em andamento. Passado simples para o que interrompeu.', 'The app closed while I was saving the file.', 'The app closed when I saving the file.', 'The app closed when I was saving the file.'],
  ['Comparar', 'comparatives', 'Palavra curta ganha -er. Palavra longa usa more.', 'It’s easier to rest on weekends.', 'It’s more easy to rest on weekends.', 'It’s easier to rest on weekends.'],
].map(([name, en, tip, good, wrong, right]) => ({ name, en, tip, good, wrong, right }));
export const LESSONS = PAIRS.map((l, i) => ({ ...l, focus: FOCUS[i >> 1] }));

// Fala de 4, 3 e 2 minutos sobre o mesmo assunto, para ganhar velocidade.
export const CHALLENGE = { type: 'desafio', title: 'Fale do mesmo assunto três vezes' };

// Usadas na tarefa de 5 minutos enquanto ainda não há frases salvas.
export const STARTER = [
  { pt: 'Estou trabalhando em uma tarefa nova.', en: 'I’m working on a new task.' },
  { pt: 'Você pode repetir, por favor?', en: 'Can you say that again, please?' },
  { pt: 'Preciso de mais tempo para terminar.', en: 'I need more time to finish.' },
];

// Conversas extras: a pessoa escolhe quando quiser falar mais. Não mudam a lição do dia.
export const TALKS = [
  ['A2', 'Um chamado de suporte', 'You are a coworker and your computer is very slow. I work in support and ask you questions to help.', 'You also have an urgent meeting in ten minutes.'],
  ['A2', 'Senha que não funciona', 'You cannot sign in to your account. I help you step by step.', 'The first solution does not work.'],
  ['A2', 'Primeiro dia no time', 'I am new in the team. You show me the team and ask about me.', 'You ask me to introduce myself to another person.'],
  ['A2', 'Café com um colega', 'We are having coffee at work. We talk about the weekend and our plans.', 'You invite me to something and I cannot go.'],
  ['A2', 'Status de uma tarefa', 'You are my team leader. You ask about my task: what is done, what is next and when it will be ready.', 'You need it one day earlier.'],
  ['A2', 'Pedir um equipamento', 'I need a new monitor or headset. You work in the equipment team and ask me why I need it.', 'The item I want is not available.'],
  ['B1', 'Sistema fora do ar', 'A service is down. You are a manager who needs an update. I explain what we know and what we are doing.', 'You ask for an exact time and I do not know it.'],
  ['B1', 'Explicar para quem não é de TI', 'You do not work in IT. I explain a technical problem to you with simple words.', 'You did not understand and ask for a comparison with daily life.'],
  ['B1', 'Entrevista de emprego', 'You interview me for an IT job. Ask about my experience, a difficult problem and how I solved it.', 'You ask about a mistake I made and what I learned.'],
  ['B1', 'Prazo impossível', 'You want a new feature in two days. I explain why it is difficult and offer another plan.', 'You do not like my first plan.'],
  ['B1', 'O que aprendemos com o erro', 'We talk after a problem in a system. You ask what happened, why, and how we can avoid it.', 'You disagree with my explanation.'],
  ['B1', 'Mostrar uma ideia', 'I present an idea to improve our work. You ask about the benefits, the cost and the risks.', 'You have a cheaper idea and I defend mine.'],
].map(([level, title, situation, twist]) => ({ type: 'conversa', level, title, situation, twist, extra: true }));
