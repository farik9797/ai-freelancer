// node test.js
const a = require('node:assert'), L = require('./logic.js');
const b = L.buildBrief('Нужен бот в Telegram для записи клиентов в барбершоп, с оплатой и выгрузкой в гугл таблицу. Срок 2 недели, бюджет до 60 000 рублей.');
a.equal(b.cat, 'Telegram-бот'); a.equal(b.days, 14); a.equal(b.budget, 60000);
for (const t of ['Telegram Bot API', 'Платежи', 'Google Sheets']) a.ok(b.stack.includes(t), t);
a.ok(b.title.startsWith('Бот в Telegram'));
const g = L.buildBrief('Хочу автоматизации заявок');
a.equal(g.cat, 'Автоматизация'); a.equal(g.from.budget, 'guess'); a.ok(!g.stack.includes('Claude API')); // «ии» внутри слова
a.equal(L.daysIn('напоминание за 2 дня до визита'), null); a.equal(L.daysIn('сделать за месяц'), 30); a.equal(L.daysIn('за 3-4 недели'), 28);
a.equal(L.budgetIn('бюджет 50-80 тысяч'), 80000); a.equal(L.budgetIn('каталог на 3 тыс. товаров'), null); a.equal(L.budgetIn('60к руб'), 60000); a.equal(L.budgetIn('билет за 500 руб'), null);
a.equal(L.match(['React'], ['React', 'n8n']).pct, 50); a.equal(L.match(['React'], []).pct, 0);
const ps = [{ title: 'Сайт', text: '', cat: 'Сайт', stack: ['React'] }, { title: 'Бот', text: '', cat: 'Telegram-бот', stack: ['Telegram Bot API'] }];
a.equal(L.search('хочу делать ботов', ps)[0].title, 'Бот'); a.equal(L.search('ксилофон', ps).length, 0); a.equal(L.search('', ps).length, 2);
for (const s of ['@ivan_dev', '+7 900 123-45-67', '8 (900) 123-45-67', 'a.b@mail.ru', 'https://t.me/ivan']) a.equal(L.maskContacts('пиши ' + s).trim(), 'пиши ' + L.HID, s);
for (const s of ['бюджет 60 000 и 80 000', 'ставлю @tanstack/query', 'к 12.01.2027']) a.equal(L.maskContacts(s), s);
a.equal(L.canTake({ minor: false }, { minor: true }), false); a.equal(L.canTake({ minor: false }, null), true);
const op = { id: 'p', status: 'open', minor: false }, od = { id: 'x', minor: false };
a.equal(L.offerBlock(op, od, [], []), ''); a.ok(L.offerBlock(op, { id: 'x', minor: true }, [], [])); a.ok(L.offerBlock(Object.assign({}, op, { status: 'taken' }), od, [], []));
a.ok(L.offerBlock(op, od, [{ p: 'p', dev: 'x' }], [])); a.equal(L.offerBlock(op, od, [{ p: 'p', dev: 'y' }], []), '');
a.ok(L.offerBlock(op, od, [], [{ p: 'p', st: 'new' }])); a.equal(L.offerBlock(op, od, [], [{ p: 'p', st: 'no' }]), ''); // после отказа можно предложить снова
let d = { stages: ['Пилот', 'Работа'], stage: 0, submitted: false, closed: false };
a.equal(L.dealStep(d, 'client', 'accept'), null); a.equal(L.dealStep(d, 'client', 'submit'), null);
a.equal(L.dealStep(d, 'dev', 'submit'), null); // без резерва сдавать нечего
d = L.dealStep(d, 'client', 'fund'); a.equal(L.dealStep(d, 'client', 'fund'), null);
d = L.dealStep(d, 'dev', 'submit'); a.ok(L.dealStep(d, 'client', 'stop').closed);
d = L.dealStep(d, 'client', 'accept'); a.equal(d.stage, 1); a.equal(d.closed, false); a.equal(d.funded, false);
d = L.dealStep(d, 'client', 'fund');
a.equal(L.rating([]), null); a.equal(L.rating([{ rate: 5 }, { rate: 4 }, { rate: 4 }]), 4.3);
a.ok(L.dealStep(L.dealStep(d, 'dev', 'submit'), 'client', 'accept').closed);
console.log('ok');
