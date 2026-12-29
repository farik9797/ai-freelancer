// Чистая логика без DOM: разбор задачи, совпадение стека, поиск, скрытие контактов, этапы сделки.
// Без lookbehind и ?.: код должен читаться старыми мобильными браузерами (ES2017).
const NB = '(?:^|[^а-яёa-z])', NE = '(?![а-яёa-z])';
const rx = s => new RegExp(s, 'i');

const TAGS = {
  'Telegram Bot API': rx(`(${NB}бот[а-я]{0,3}${NE}|telegram bot|aiogram|telegraf)`),
  'Telegram Mini Apps': rx('(mini ?app|мини-?\\s?(апп|приложени))'),
  'Claude API': rx('(claude|клод|anthropic)'),
  'OpenAI API': rx('(openai|gpt|гпт)'),
  'RAG': rx(`(${NB}rag${NE}|баз[аеуы] знаний|отвеча[а-я]+ по документ)`),
  'React': rx('react'),
  'Next.js': rx('next\\.?js'),
  'Node.js': rx('node\\.?js'),
  'Python': rx('(python|питон|пайтон)'),
  'PostgreSQL': rx('postgres'),
  'Supabase': rx('supabase'),
  'n8n': rx('n8n'),
  'Google Sheets': rx('(google sheets|гугл[ -]?табли|google[ -]?табли)'),
  'amoCRM': rx('(amocrm|амо ?срм|амосрм)'),
  'Битрикс24': rx('(битрикс|bitrix)'),
  'WordPress': rx('(wordpress|вордпресс)'),
  'Платежи': rx('(оплат[аоеуы]|платеж|платёж|эквайринг|юkassa|юкасс|stripe)'),
  'Парсинг': rx('(парс[ие]|собирать цены|сбор цен|scrap)'),
};

// Срок и бюджет по категориям: предположение для прототипа, не рыночная статистика.
const CATS = {
  'Telegram Mini App': { re: TAGS['Telegram Mini Apps'], stack: ['Telegram Mini Apps', 'React'], days: 21, budget: 90000 },
  'Telegram-бот': { re: TAGS['Telegram Bot API'], stack: ['Telegram Bot API', 'Node.js'], days: 10, budget: 40000 },
  'AI-ассистент': { re: rx(`(${NB}(ии|ai)${NE}|нейросет|claude|gpt|ассистент|баз[аеуы] знаний)`), stack: ['Claude API', 'Python'], days: 18, budget: 80000 },
  'Автоматизация': { re: rx('(автоматиз|n8n|amocrm|битрикс|вручную|интеграц|перенос[а-я]* заяв)'), stack: ['n8n'], days: 10, budget: 45000 },
  'Парсинг и данные': { re: rx('(парс[ие]|собирать цены|сбор цен|выгруз|мониторинг цен)'), stack: ['Парсинг', 'Python'], days: 7, budget: 30000 },
  'Веб-сервис': { re: rx('(сервис|кабинет|платформ|дашборд|панел[ьи]|saas|веб-?приложени)'), stack: ['Next.js', 'PostgreSQL'], days: 30, budget: 130000 },
  'Сайт': { re: rx(`(${NB}сайт|лендинг|страниц|wordpress)`), stack: ['React'], days: 14, budget: 50000 },
};

const tagsIn = text => Object.keys(TAGS).filter(t => TAGS[t].test(text));

function categoryIn(text) {
  let best = null, max = 0;
  for (const [name, c] of Object.entries(CATS)) {
    const n = (text.match(new RegExp(c.re.source, 'gi')) || []).length;
    if (n > max) { max = n; best = name; }
  }
  return best;
}

function daysIn(text) {
  const words = { 'одну': 1, 'две': 2, 'два': 2, 'три': 3, 'четыре': 4 };
  const m = text.match(/(?:за|срок[а-я]*|в течение)\s*[:—–-]?\s*(?:до\s+)?(?:(\d+)(?:\s*[-–]\s*(\d+))?|(одну|две|два|три|четыре))?\s*(дн|день|недел|месяц)[а-яё]*(?![а-яё]|\s+до(?![а-яё]))/i);
  if (!m) return null;
  const n = +(m[2] || m[1]) || words[(m[3] || '').toLowerCase()] || 1;
  return n * (/^недел/i.test(m[4]) ? 7 : /^месяц/i.test(m[4]) ? 30 : 1) || null;
}

function budgetIn(text) {
  const num = '(\\d[\\d\\s\\u00a0]*(?:[.,]\\d+)?)\\s*';
  const unit = `(млн|тыс[а-я]*\\.?|к${NE}|k${NE}|т\\.?\\s?р)?`;
  const near = text.match(rx(`бюджет[^.\\d]{0,20}(?:\\d[\\d\\s]*\\s*[-–]\\s*)?${num}${unit}`));
  const m = near || text.match(rx(`${num}${unit}\\s*(?:₽|руб)`));
  if (!m) return null;
  const n = parseFloat(m[1].replace(/[\s\u00a0]/g, '').replace(',', '.'));
  const k = !m[2] ? 1 : /^млн/i.test(m[2]) ? 1e6 : 1000;
  return n * k >= 1000 ? Math.round(n * k) : null; // меньше тысячи скорее цена товара, а не бюджет
}

function titleFrom(text) {
  let t = text.trim().split(/[.!?\n](?:\s|$)/)[0].trim()
    .replace(/^(здравствуйте|привет|добрый день)[,\s]*/i, '')
    .replace(/^(мне|нам)\s+/i, '')
    .replace(/^(нужен|нужна|нужно|нужны|хочу|хотим|ищу|требуется|сделать)\s+(сделать\s+|создать\s+)?/i, '');
  if (t.length > 64) t = t.slice(0, 64).replace(/[\s,]+\S*$/, '');
  return t ? t[0].toUpperCase() + t.slice(1) : '';
}

// shortcut: разбор по словарю, заменить на вызов Claude API через сервер, когда появится бэкенд. Форма ответа та же.
function buildBrief(text) {
  const found = categoryIn(text), cat = found || 'Веб-сервис', c = CATS[cat];
  const named = tagsIn(text);
  const stack = [...new Set([...named, ...c.stack])];
  const days = daysIn(text), budget = budgetIn(text);
  const ask = [];
  if (!days) ask.push('К какому сроку нужен результат');
  if (!budget) ask.push('На какую сумму вы рассчитываете');
  if (!/(клиент|сотрудник|менеджер|пользовател|покупател|ученик|админ)/i.test(text)) ask.push('Кто будет этим пользоваться');
  if (!/(дизайн|макет|фирменн)/i.test(text)) ask.push('Есть ли готовый дизайн');
  return {
    text, title: titleFrom(text), cat, stack,
    days: days || c.days,
    budget: budget || Math.round(c.budget * (1 + 0.15 * Math.max(0, stack.length - 2)) / 5000) * 5000,
    from: { title: 'text', cat: found ? 'text' : 'guess', stack: named.length ? 'mixed' : 'guess', days: days ? 'text' : 'guess', budget: budget ? 'text' : 'guess' },
    ask, junior: false, pilot: false, minor: false,
  };
}

function match(mine, need) {
  const have = need.filter(t => mine.includes(t));
  return { have, miss: need.filter(t => !have.includes(t)), pct: need.length ? Math.round(have.length / need.length * 100) : 0 };
}

const STOP = /^(хочу|хотел|делат|сдела|проек|найти|задач|нужен|нужна|нужно|работ|котор|чтобы|может|больш|опыт|созда)/;
function search(query, projects) {
  const q = query.trim().toLowerCase();
  if (!q) return projects;
  const tags = tagsIn(q), cat = categoryIn(q);
  const stems = (q.match(/[a-zа-яё0-9]{4,}/g) || []).map(w => w.slice(0, 5)).filter(w => !STOP.test(w));
  return projects
    .map(p => {
      const hay = `${p.title} ${p.text} ${p.cat} ${p.stack.join(' ')}`.toLowerCase();
      return { p, s: 3 * tags.filter(t => p.stack.includes(t)).length + (cat === p.cat ? 2 : 0) + stems.filter(w => hay.includes(w)).length };
    })
    .filter(x => x.s > 0).sort((a, b) => b.s - a.s).map(x => x.p);
}

const HID = '[контакт скрыт]';
const maskContacts = s => s
  .replace(/[\w.+-]+@[\w-]+\.[a-zа-я]{2,}/gi, HID)
  .replace(/(?:https?:\/\/)?(?:t\.me|telegram\.me|wa\.me|vk\.com)\/\S+/gi, HID)
  .replace(/(^|[^\w@])@[a-z]\w{3,}(?![\w/])/gi, '$1' + HID)
  .replace(/(^|\D)(?:\+\d|8(?=[\s(-]*9\d\d))[\d\s()-]{8,}\d/g, '$1' + HID);

const canTake = (project, auth) => !(auth && auth.minor) || project.minor;

// Почему проект нельзя предложить этому фрилансеру; пустая строка: можно. sent: уже отправленные ему предложения
const offerBlock = (p, d, responses, sent) => p.status !== 'open' ? 'исполнитель уже выбран'
  : !canTake(p, d) ? 'только с 18 лет'
  : responses.some(r => r.p === p.id && r.dev === d.id) ? 'отклик от этого фрилансера уже есть'
  : sent.some(o => o.p === p.id && o.st === 'new') ? 'уже предложен, ждёт ответа' : '';

const rating = reviews => reviews.length ? Math.round(reviews.reduce((s, r) => s + r.rate, 0) / reviews.length * 10) / 10 : null;

// Заказчик резервирует этап, исполнитель сдаёт, заказчик принимает, и резерв уходит исполнителю. Возвращает новую сделку или null, если действие недоступно.
function dealStep(d, role, act) {
  const last = d.stage === d.stages.length - 1;
  if (d.closed) return null;
  if (role === 'client' && act === 'fund' && !d.funded) return Object.assign({}, d, { funded: true });
  if (role === 'dev' && act === 'submit' && d.funded && !d.submitted) return Object.assign({}, d, { submitted: true });
  if (role === 'client' && act === 'accept' && d.submitted) return last ? Object.assign({}, d, { submitted: false, funded: false, closed: true }) : Object.assign({}, d, { submitted: false, funded: false, stage: d.stage + 1 });
  if (role === 'client' && act === 'rework' && d.submitted) return Object.assign({}, d, { submitted: false });
  if (role === 'client' && act === 'stop' && d.submitted && d.stages[d.stage] === 'Пилот') return Object.assign({}, d, { submitted: false, funded: false, closed: true, stopped: true });
  return null;
}

if (typeof module !== 'undefined') module.exports = { TAGS, CATS, buildBrief, daysIn, budgetIn, match, search, maskContacts, canTake, offerBlock, rating, dealStep, HID };
