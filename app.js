// Без ?. и ??: см. комментарий в logic.js
{
const KEY = 'aifreelancer-v3';
const $ = s => document.querySelector(s), main = $('#main');
document.documentElement.className = 'js';
const clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rub = n => Number(n).toLocaleString('ru-RU') + '\u00a0₽';
const pl = (n, a, b, c) => n + '\u00a0' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c);
const dn = n => pl(n, 'день', 'дня', 'дней');

let S = clone(SEED);
try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved) S = Object.assign(S, saved); } catch (e) { /* хранилище недоступно: работаем в памяти */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* то же */ } };

let back = '', pend = null; // pend: заказ, который ждёт входа
const dev = id => S.devs.find(d => d.id === id), proj = id => S.projects.find(p => p.id === id), deal = id => S.deals.find(d => d.id === id), serv = id => S.services.find(s => s.id === id);
// Переписка до сделки: пока сообщений нет, чат с фрилансером пустой и в S.chats не лежит
const chat = id => S.chats.find(c => c.id === id) || (dev(id) ? { id, client: 'me', dev: id, msgs: [] } : null);
const post = (c, m) => { if (!S.chats.includes(c)) S.chats.unshift(c); c.msgs.push(m); };
const blocked = (p, d) => offerBlock(p, d.id === 'me' && S.auth ? Object.assign({}, d, { minor: S.auth.minor }) : d, S.responses, (chat(d.id) || { msgs: [] }).msgs.map(m => m[2]).filter(Boolean));
const revs = id => S.deals.filter(x => x.dev === id && x.review);
/* ico объявлен ниже и вызывается уже после загрузки */
const stars = id => { const l = revs(id), r = rating(l.map(x => x.review)); return r === null ? '<span class="quiet">Пока без отзывов</span>' : `<span class="rate">${ico('star')}<b>${r.toLocaleString('ru-RU', { minimumFractionDigits: 1 })}</b> из 5, ${pl(l.length, 'отзыв', 'отзыва', 'отзывов')}</span>`; };
const asItem = s => Object.assign({}, s, { text: s.gets.join(' ') });
const devItem = d => Object.assign({}, d, { title: d.name + ' ' + d.role, text: d.about + ' ' + d.cases.map(c => c.t).join(' '), cat: '' });
let hide, wipe;
const fade = () => { const l = $('#live'); if (document.hidden) { hide = setTimeout(fade, 1000); return; } l.className = 'off'; wipe = setTimeout(() => { l.textContent = ''; }, 200); };
// На телефоне подсказка стоит под шапкой, а когда шапка уехала, у верхнего края
const place = () => $('#live').style.setProperty('--live-top', Math.max(8, $('.top').getBoundingClientRect().bottom + 2) + 'px');
const say = t => { const l = $('#live'); clearTimeout(hide); clearTimeout(wipe); l.textContent = ''; l.className = 'off'; setTimeout(() => { place(); l.textContent = t; l.className = ''; }, 50); hide = setTimeout(fade, 4500); };
const note = (to, text, link) => S.notes.unshift({ to, text, link });
const uid = () => Date.now().toString(36);
const go = h => { fresh = true; if (location.hash === '#' + h) route(); else location.hash = h; };

const chips = tags => `<ul class="chips">${tags.map(t => `<li class="chip">${esc(t)}</li>`).join('')}</ul>`;
const matchBox = m => `<div class="match"><p class="match__n"><b>${m.pct}%</b> стека</p><ul class="chips">${m.have.map(t => `<li class="chip chip--have">${esc(t)}</li>`).join('')}${m.miss.map(t => `<li class="chip chip--miss"><span class="visually-hidden">Нет: </span>${esc(t)}</li>`).join('')}</ul></div>`;
const flags = p => [p.junior && 'Подходит начинающим', p.pilot && `Оплачиваемый пилот, ${rub(p.pilot)}`, p.minor && 'Можно с 16 лет'].filter(Boolean).map(t => `<li>${t}</li>`).join('');
const empty = (t, more) => `<div class="empty"><p><b>${t}</b></p>${more}</div>`;

/* Витрина */
const ico = n => `<svg class="ico" aria-hidden="true"><use href="#i-${n}" xlink:href="#i-${n}"></use></svg>`;
const ICONS = { 'Telegram Mini App': 'smartphone', 'Telegram-бот': 'bot', 'AI-ассистент': 'brain-circuit', 'Автоматизация': 'workflow', 'Парсинг и данные': 'chart-column', 'Веб-сервис': 'panels-top-left', 'Сайт': 'code-xml' };
const catNo = c => Object.keys(CATS).indexOf(c) + 1;
const ava = d => `<span class="ava cat${S.devs.indexOf(d) % 7 + 1}" aria-hidden="true">${esc(d.name[0])}</span>`;
const who = d => `<div class="who">${ava(d)}<div><p>${esc(d.name)}</p><p>${stars(d.id)}</p></div></div>`;
// Обложка услуги: 3D-картинка категории, сборка в art/covers.html
const cover = s => `<img class="cover" src="img/cover-${catNo(s.cat)}.webp" width="960" height="540" alt="" loading="lazy">`;
const short = id => { const l = revs(id), r = rating(l.map(x => x.review)); return r === null ? '<span class="rate">Без отзывов</span>' : `<span class="rate">${ico('star')}<b>${r.toLocaleString('ru-RU', { minimumFractionDigits: 1 })}</b> <span class="visually-hidden">из 5, отзывов: </span>(${l.length})</span>`; };
const card = s => { const on = S.favs.includes(s.id); return `<li class="card">${cover(s)}<button class="fav" type="button" data-act="fav" data-id="${s.id}" aria-pressed="${on}" aria-label="В избранное: ${esc(s.title)}">${ico('heart')}</button>
    <div class="card__b"><h3><a href="#service-${s.id}">${esc(s.title)}</a></h3><p class="quiet">${esc(dev(s.dev).name)}, ${dn(s.days)}</p><p class="card__p"><b>${s.extras.length ? 'от ' : ''}${rub(s.price)}</b>${short(s.dev)}</p></div></li>`; };
const projRow = p => { const n = S.responses.filter(r => r.p === p.id).length; return `<li class="row row--p"><div><h2><a href="#project-${p.id}">${esc(p.title)}</a></h2><p>${esc(p.text)}</p><ul class="flags">${flags(p)}</ul></div>
    <p class="row__n"><b>${rub(p.budget)}</b> ${dn(p.days)}<br>${n ? pl(n, 'отклик', 'отклика', 'откликов') : 'Нет откликов'}</p>${S.role === 'dev' ? matchBox(match(dev('me').stack, p.stack)) : chips(p.stack)}</li>`; };
const writeBtn = d => `<a class="btn btn--line" href="#chat-${d.id}" aria-label="Написать: ${esc(d.name)}">Написать</a>`;
const devRow = d => `<li class="row row--dev"><div class="who">${ava(d)}<div><h2><a href="#dev-${d.id}">${esc(d.name)}</a></h2><p>${esc(d.role)}</p><p>${stars(d.id)}</p></div></div><div><p>${esc(d.about)}</p>${chips(d.stack)}</div><div><p class="row__n"><b>${rub(d.rate)}</b> в час</p>${S.role === 'client' ? writeBtn(d) : ''}</div></li>`;
const opts = (list, cur) => list.map(o => `<option value="${o[0]}" ${o[0] === cur ? 'selected' : ''}>${o[1]}</option>`).join('');
const liveCard = (t, cat) => {
  if (t.trim().length < 15) return '';
  const d = buildBrief(t), r = (k, n, v) => `<div><dt>${n}</dt><dd>${v} <small>${d.from[k] === 'text' ? '' : 'предположение'}</small></dd></div>`;
  return `<dl class="live">${cat ? '' : r('cat', 'Категория', d.cat)}${r('days', 'Срок', dn(d.days))}${r('budget', 'Бюджет', rub(d.budget))}</dl>${chips(d.stack)}`;
};
const FLOW = [['Задача', 'Описываете словами или выбираете готовую услугу.'], ['Исполнитель', 'Сравниваете отклики по стеку, кейсам и отзывам.'], ['Резерв', 'Оплата этапа ждёт на площадке, пока идёт работа.'], ['Приёмка', 'Принимаете результат, и деньги уходят исполнителю.']];
const WHY = ['Только AI-разработчики', 'Отзывы после сделок', 'Оплата через резерв', 'Пилот перед работой'];
const ticks = l => l.map(t => `<li>${ico('circle-check')}${t}</li>`).join('');
const homeDev = d => `<li class="line-card dev"><div class="who">${ava(d)}<div><h3><a href="#dev-${d.id}">${esc(d.name)}</a></h3><p>${short(d.id)}</p></div></div>${chips(d.stack.slice(0, 3))}<p class="dev__r"><b>${rub(d.rate)}</b>/ч</p>${writeBtn(d)}</li>`;
const homeProj = p => { const n = S.responses.filter(r => r.p === p.id).length; return `<li class="line-card pro"><span class="tile cat${catNo(p.cat)}">${ico(ICONS[p.cat])}</span><div><h3><a href="#project-${p.id}">${esc(p.title)}</a></h3><p class="quiet">${esc(p.cat)}</p></div><p class="dev__r"><b>${rub(p.budget)}</b><br> <span class="quiet">${dn(p.days)}</span></p>${S.role === 'dev' ? (m => `<p class="pill ${m.pct ? '' : 'pill--none'}">${m.pct}% стека</p>`)(match(dev('me').stack, p.stack)) : `<p class="pill ${n ? '' : 'pill--new'}">${n ? pl(n, 'отклик', 'отклика', 'откликов') : 'Ждёт откликов'}</p>`}</li>`; };
const viewHome = () => {
  const open = S.projects.filter(p => p.status === 'open'), cl = S.role === 'client', me = dev('me');
  const best = open.slice().sort((a, b) => match(me.stack, b.stack).have.length - match(me.stack, a.stack).have.length)[0];
  const sec = (h, body, href, more) => `<section><div class="head"><h2>${h}</h2><a href="#${href}">${more}${ico('arrow-right')}</a></div>${body}</section>`;
  const sv = sec('Готовые услуги с фиксированной ценой', `<ul class="cards">${S.services.slice(0, 4).map(card).join('')}</ul>`, 'services', 'Все услуги');
  const pr = sec('Последние проекты', `<ul class="stack stack--join">${open.slice(0, 3).map(homeProj).join('')}</ul>`, 'projects', 'Все проекты');
  const fr = sec('Фрилансеры', `<ul class="stack">${S.devs.filter(d => d.id !== 'me').slice(0, 3).map(homeDev).join('')}</ul>`, 'devs', 'Все фрилансеры');
  const hero = cl ? `<h1>Опишите задачу, <span>получите ТЗ</span></h1><p class="lead">AI-разработчики откликнутся с ценой и сроком</p>
      <ul class="ticks">${ticks(['ТЗ из ваших слов', 'Оплата после приёмки', 'Отзывы по сделкам'])}</ul>
      <form class="bigform" id="f-hero"><label class="visually-hidden" for="hero-task">Опишите задачу</label><textarea id="hero-task" rows="2" maxlength="3000" placeholder="Например: бот в Telegram для записи клиентов, срок 2 недели">${esc(S.task || '')}</textarea><button class="btn btn--main" type="submit">Разместить проект${ico('arrow-right')}</button></form><p class="err" id="hero-e" role="alert"></p>`
    : `<h1>Найдите заказ <span>под свой стек</span></h1><p class="lead">Сразу видно, сколько технологий проекта вы знаете</p>
      <ul class="ticks">${ticks(['Оплата в резерве', 'Есть задачи для начинающих'])}</ul>
      <form class="bigform" id="f-home" role="search"><label class="visually-hidden" for="hq">Какую работу ищете</label><input id="hq" type="search" autocomplete="off" value="${esc(S.hq)}" placeholder="Например: боты для записи с оплатой"><button class="btn btn--main" type="submit">Найти проект${ico('arrow-right')}</button></form>`;
  const quick = cl ? `<form class="panel" id="f-quick"><h2>Быстрое размещение</h2><p class="quiet">ТЗ соберётся из вашего текста</p>
      <label class="visually-hidden" for="quick-cat">Категория</label><select id="quick-cat"><option value="">Выберите категорию</option>${Object.keys(CATS).map(c => `<option>${c}</option>`).join('')}</select>
      <label class="visually-hidden" for="quick-task">Задача</label><textarea id="quick-task" rows="3" maxlength="3000" placeholder="Опишите задачу…">${esc(S.task || '')}</textarea>
      <div id="live-card">${liveCard(S.task || '')}</div><p class="err" id="quick-e" role="alert"></p><button class="btn btn--main" type="submit">Разместить проект</button></form>`
    : best ? `<div class="panel"><h2>Ближе всего к вам</h2><h3><a href="#project-${best.id}">${esc(best.title)}</a></h3><p class="live__p"><b>${rub(best.budget)}</b> ${dn(best.days)}</p>${matchBox(match(me.stack, best.stack))}<a class="btn btn--line" href="#project-${best.id}">Открыть проект</a></div>` : '';
  const last = cl ? ['new', 'Своя задача'] : ['addservice', 'Своя услуга'];
  return `<div class="hero"><picture><source srcset="img/hero.webp" type="image/webp"><img src="img/hero.jpg" width="2000" height="1000" alt="" fetchpriority="high"></picture><div class="container hero__in">${hero}</div></div>
  <div class="container"><section class="catbar"><div><h2>Категории</h2><p class="quiet">Выберите направление</p></div><ul>${Object.keys(CATS).map(c => `<li><button type="button" class="cat ic${catNo(c)}" data-act="cat" data-c="${c}">${ico(ICONS[c])}<span>${c}</span></button></li>`).join('')}<li><a class="cat" href="#${last[0]}">${ico('plus')}<span>${last[1]}</span></a></li></ul><a class="cat-all" href="#${cl ? 'services' : 'projects'}" aria-label="${cl ? 'Услуги всех категорий' : 'Проекты всех категорий'}">${ico('chevron-right')}</a></section>
  <div class="cols"><div>${cl ? sv : pr}</div><aside>${quick}</aside></div>
  <div class="cols cols--2"><div>${cl ? fr + pr : sv}</div><aside><section class="panel why"><h2>Почему выбирают AI Freelancer?</h2><ul class="ticks">${ticks(WHY)}</ul><a class="btn btn--line" href="#how">Узнать больше${ico('arrow-right')}</a></section></aside></div></div>`;
};

const viewHow = () => `<h1>Как это работает</h1><ol class="how">${FLOW.map(f => `<li><h2>${f[0]}</h2><p>${f[1]}</p></li>`).join('')}</ol>
  <section><h2>Почему выбирают AI Freelancer?</h2><ul class="ticks">${ticks(WHY)}</ul></section><p class="bar"><a class="btn btn--main" href="#${S.role === 'client' ? 'new' : 'projects'}">${S.role === 'client' ? 'Разместить проект' : 'Найти проект'}</a></p>`;

/* Услуги */
const catSel = (id, cur) => `<select id="${id}" data-f="${id}"><option value="">Все категории</option>${Object.keys(CATS).map(c => `<option ${c === cur ? 'selected' : ''}>${c}</option>`).join('')}</select>`;
const listServices = () => {
  const l = search(S.sq, S.services.map(asItem)).filter(s => (!S.scat || s.cat === S.scat) && (!S.smax || s.price <= +S.smax) && (!S.fFav || S.favs.includes(s.id)));
  if (S.ssort === 'cheap') l.sort((a, b) => a.price - b.price);
  if (S.ssort === 'fast') l.sort((a, b) => a.days - b.days);
  return `<h2 class="visually-hidden">Список услуг</h2><p class="count" role="status">${l.length ? pl(l.length, 'услуга', 'услуги', 'услуг') : ''}</p>${l.length ? `<ul class="cards">${l.map(card).join('')}</ul>` : empty('Готовой услуги под такой запрос нет.', '<p>Опишите задачу, и фрилансеры предложат цену сами.</p><p><a class="btn" href="#new">Описать задачу</a></p><button class="link" type="button" data-act="clear">Сбросить фильтры</button>')}`;
};
const viewServices = () => `<h1>Готовые услуги</h1><form class="tray" role="search"><label for="sq">Что нужно сделать</label><input id="sq" data-f="sq" type="search" autocomplete="off" value="${esc(S.sq)}" placeholder="бот для записи клиентов">
  <div class="filters filters--3"><label class="visually-hidden" for="scat">Категория</label>${catSel('scat', S.scat)}<label class="visually-hidden" for="smax">Цена</label><select id="smax" data-f="smax">${opts([['', 'Любая цена'], ['15000', 'До 15 000 ₽'], ['30000', 'До 30 000 ₽'], ['60000', 'До 60 000 ₽']], S.smax)}</select><label class="visually-hidden" for="ssort">Порядок</label><select id="ssort" data-f="ssort">${opts([['fit', 'Сначала подходящие'], ['cheap', 'Сначала дешевле'], ['fast', 'Сначала быстрее']], S.ssort)}</select><label class="chk"><input type="checkbox" id="fFav" data-f="fFav" ${S.fFav ? 'checked' : ''}><span>Избранное</span></label></div></form><div id="list">${listServices()}</div>`;
const viewService = id => {
  const s = serv(id); if (!s) return lost();
  const d = dev(s.dev);
  return `<a class="back" href="#services">Все услуги</a><h1>${esc(s.title)}</h1><div class="two"><div>${cover(s)}
    <h2>Что вы получите</h2><ul class="gets">${s.gets.map(g => `<li>${esc(g)}</li>`).join('')}</ul>
    ${s.need ? `<h2>Что понадобится от вас</h2><p class="body">${esc(s.need)}</p>` : ''}${chips(s.stack)}
    <section><h2>Исполнитель</h2><ul class="rows"><li class="row row--d"><div class="who">${ava(d)}<div><h3><a href="#dev-${d.id}">${esc(d.name)}</a></h3><p>${esc(d.role)}</p><p>${stars(d.id)}</p></div></div><p>${esc(d.about)}</p></li></ul></section></div>
    <form class="brief order" id="f-order" data-id="${id}"><p class="sum"><b id="o-price">${rub(s.price)}</b> <span id="o-days">${dn(s.days)}</span></p>
    ${s.extras.length ? `<fieldset><legend>Дополнительно</legend>${s.extras.map((x, i) => `<label class="chk"><input type="checkbox" id="x${i}" data-extra="${i}"><span>${esc(x.t)}<small>+${rub(x.price)}, +${dn(x.days)}</small></span></label>`).join('')}</fieldset>` : ''}
    ${S.role === 'client' ? '<button class="btn btn--main" type="submit">Заказать</button><p class="quiet">Деньги резервируются и уходят исполнителю после вашей приёмки.</p>' : `<p class="quiet">${s.dev === 'me' ? 'Так вашу услугу видит заказчик.' : 'Заказать услугу можно в роли заказчика.'}</p>`}</form></div>`;
};
const picked = s => [].slice.call(document.querySelectorAll('[data-extra]')).filter(c => c.checked).reduce((t, c) => { const x = s.extras[c.dataset.extra]; return { price: t.price + x.price, days: t.days + x.days, names: t.names.concat(x.t) }; }, { price: s.price, days: s.days, names: [] });
const viewMyServices = () => { const l = S.services.filter(s => s.dev === 'me'); return `<h1>Мои услуги</h1><p><a class="btn" href="#addservice">Добавить услугу</a></p><h2 class="visually-hidden">Список услуг</h2>${l.length ? `<ul class="cards">${l.map(card).join('')}</ul>` : empty('Услуг пока нет.', '<p>Услуга с фиксированной ценой продаётся без откликов и переписки.</p>')}`; };
const viewAddService = () => `<a class="back" href="#myservices">Мои услуги</a><h1>Новая услуга</h1><form class="brief" id="f-serv" novalidate>
  <div class="fld"><label for="n-title">Название</label><input id="n-title" required maxlength="70" placeholder="Бот для приёма заказов"></div>
  <div class="fld"><label for="n-cat">Категория</label><select id="n-cat">${Object.keys(CATS).map(c => `<option>${c}</option>`).join('')}</select></div>
  <div class="fld"><label for="n-gets">Что получит заказчик</label><textarea id="n-gets" required rows="4" maxlength="600" aria-describedby="s-gets"></textarea><small id="s-gets" class="src">Каждый пункт с новой строки</small></div>
  <div class="fld"><label for="n-need">Что нужно от заказчика <span class="opt">необязательно</span></label><input id="n-need" maxlength="200"></div>
  <div class="fld"><label for="n-price">Цена, ₽</label><input id="n-price" required type="number" inputmode="numeric" min="500"></div>
  <div class="fld"><label for="n-days">Срок, дней</label><input id="n-days" required type="number" inputmode="numeric" min="1" max="365"></div><button class="btn btn--main" type="submit">Выставить услугу</button></form>`;

/* Заказчик */
const EX = ['Нужен бот в Telegram для записи клиентов в барбершоп, с предоплатой. Расписание ведём в гугл таблице. Срок 2 недели, бюджет до 60 000 рублей.',
  'Хочу ассистента на сайт, который отвечает клиентам по базе знаний и зовёт менеджера, если не уверен.',
  'Надо каждое утро собирать цены трёх конкурентов в одну таблицу. За 10 дней.'];
const viewNew = () => {
  const d = S.draft;
  return `<h1>Опишите задачу своими словами</h1>
  <form class="tray" id="f-parse">
    <label for="task">Что должно получиться и кто будет этим пользоваться</label>
    <textarea id="task" name="task" rows="5" maxlength="3000" >${esc(S.task || '')}</textarea>
    <p class="err" id="task-e" role="alert"></p>
    <div class="bar"><button class="btn ${d ? '' : 'btn--main'}" type="submit">${d ? 'Собрать заново' : 'Собрать ТЗ'}</button>
    <span class="exs">Пример: ${['запись в барбершоп', 'ассистент', 'сбор цен'].map((t, i) => `<button class="link" type="button" data-act="ex" data-i="${i}">${t}</button>`).join(' ')}</span></div>
  </form>${d ? brief(d) : `<p class="quiet">Из описания соберутся название, категория, стек, срок и бюджет. Каждое поле можно поправить до публикации.</p>`}`;
};
const SRC = { text: 'взято из текста', guess: 'предположение, проверьте', mixed: 'часть из текста, часть предположена', you: 'исправлено вами' };
const brief = d => {
  const row = (k, label, input) => `<div class="fld"><label for="b-${k}">${label}</label>${input}<small id="s-${k}" class="src src--${d.from[k]}">${SRC[d.from[k]]}</small></div>`;
  const chk = (k, t, h) => `<label class="chk"><input type="checkbox" id="b-${k}" data-draft="${k}" ${d[k] ? 'checked' : ''}><span>${t}<small>${h}</small></span></label>`;
  return `<form class="brief" id="f-publish" novalidate>
    <h2 id="brief-h" tabindex="-1">Черновик ТЗ</h2>
    ${row('title', 'Название', `<input id="b-title" required data-draft="title" maxlength="90" value="${esc(d.title)}" aria-describedby="s-title">`)}
    ${row('cat', 'Категория', `<select id="b-cat" data-draft="cat" aria-describedby="s-cat">${Object.keys(CATS).map(c => `<option ${c === d.cat ? 'selected' : ''}>${c}</option>`).join('')}</select>`)}
    ${row('stack', 'Стек', `<div><ul class="chips">${d.stack.map(t => `<li class="chip chip--have">${esc(t)}<button type="button" class="x" data-act="untag" data-t="${esc(t)}" aria-label="Убрать ${esc(t)}">×</button></li>`).join('')}</ul>
      <select id="b-stack" data-act="tag" aria-required="true" aria-describedby="s-stack"><option value="">Добавить технологию</option>${Object.keys(TAGS).filter(t => !d.stack.includes(t)).map(t => `<option>${t}</option>`).join('')}</select></div>`)}
    ${row('days', 'Срок, дней', `<input id="b-days" required data-draft="days" type="number" inputmode="numeric" min="1" max="365" value="${esc(d.days)}" aria-describedby="s-days">`)}
    ${row('budget', 'Бюджет, ₽', `<input id="b-budget" required data-draft="budget" type="number" inputmode="numeric" min="1000" value="${esc(d.budget)}" aria-describedby="s-budget">`)}
    <fieldset class="marks"><legend>Метки</legend>
      ${chk('junior', 'Подходит начинающим', 'Задачу можно дать без большого опыта')}
      ${chk('pilot', 'Оплачиваемый пилот', 'Сначала небольшой этап за 15% бюджета')}
      ${chk('minor', 'Можно с 16 лет', 'Откликнутся и несовершеннолетние')}
    </fieldset>
    ${d.ask.length ? `<div class="ask"><h3>Разработчики спросят</h3><ul>${d.ask.map(a => `<li>${a}</li>`).join('')}</ul><p>Допишите это в описание, и вопросов в откликах станет меньше.</p></div>` : ''}
    <div class="bar"><button class="btn btn--main" type="submit">Опубликовать</button><button class="link" type="button" data-act="drop">Удалить черновик</button></div>
  </form>`;
};
const viewMine = () => {
  const l = S.projects.filter(p => p.own);
  return `<h1>Мои задачи</h1>${l.length ? `<ul class="rows">${l.map(p => {
    const n = S.responses.filter(r => r.p === p.id).length;
    return `<li class="row"><div><h2><a href="#project-${p.id}">${esc(p.title)}</a></h2><p class="quiet">${p.status === 'open' ? 'Принимает отклики' : 'Исполнитель выбран'}</p></div><p class="row__n"><b>${n}</b> ${pl(n, 'отклик', 'отклика', 'откликов').split('\u00a0')[1]}</p><p class="row__n"><b>${rub(p.budget)}</b> ${dn(p.days)}</p></li>`;
  }).join('')}</ul>` : empty('Задач пока нет.', '<p>Опишите первую, это пара предложений.</p><a class="btn" href="#new">Описать задачу</a>')}`;
};

/* Разработчик */
const found = () => search(S.q, S.projects.filter(p => p.status === 'open'))
  .filter(p => (!S.cat || p.cat === S.cat) && (!S.fJunior || p.junior) && (!S.fPilot || p.pilot) && (!S.fMinor || p.minor));
const viewList = () => {
  const l = found().slice(), me = dev('me'), my = S.role === 'dev';
  if (my && !S.q.trim()) l.sort((a, b) => match(me.stack, b.stack).pct - match(me.stack, a.stack).pct);
  return `<p class="count" role="status">${l.length ? pl(l.length, 'проект', 'проекта', 'проектов') + (S.q.trim() ? ', сначала ближе к запросу' : my ? ', сначала ближе к вашему стеку' : '') : ''}</p>
  ${l.length ? `<ul class="rows">${l.map(projRow).join('')}</ul>`
    : empty('Под такой запрос проектов нет.', '<p>Попробуйте описать иначе или снимите фильтры.</p><button class="btn" type="button" data-act="clear">Показать все проекты</button>')}`;
};
const viewProjects = () => `<h1>Проекты</h1>
  <form class="tray" id="f-search" role="search">
    <label for="q">Напишите, чем хотите заняться</label>
    <input id="q" name="q" type="search" autocomplete="off" value="${esc(S.q)}" placeholder="боты для записи с оплатой">
    <div class="filters">
      <label class="visually-hidden" for="cat">Категория</label>
      <select id="cat" data-f="cat"><option value="">Все категории</option>${Object.keys(CATS).map(c => `<option ${c === S.cat ? 'selected' : ''}>${c}</option>`).join('')}</select>
      ${[['fJunior', 'Подходит начинающим'], ['fPilot', 'Оплачиваемый пилот'], ['fMinor', 'Можно с 16 лет']].map(f => `<label class="chk"><input type="checkbox" id="${f[0]}" data-f="${f[0]}" ${S[f[0]] ? 'checked' : ''}><span>${f[1]}</span></label>`).join('')}
    </div>
  </form><div id="list">${viewList()}</div>`;

const respForm = p => {
  const mine = S.responses.find(r => r.p === p.id && r.dev === 'me');
  if (p.status !== 'open') return '<p class="quiet">Исполнитель уже выбран.</p>';
  if (mine) return `<section class="brief"><h2>Ваш отклик отправлен</h2><p>${esc(mine.text)}</p><p>${rub(mine.price)}, ${dn(mine.days)}</p>${p.own ? '<p class="quiet">Переключитесь на заказчика наверху, чтобы увидеть отклик его глазами.</p>' : ''}</section>`;
  if (!canTake(p, S.auth)) return '<p class="notice">Этот проект доступен с 18 лет. Ищите проекты с меткой «Можно с 16 лет».</p>';
  if (!S.auth) return '<section class="brief"><h2>Откликнуться</h2><p>Чтобы отправить отклик, войдите: возраст определяет, какие проекты доступны.</p><button class="btn btn--main" type="button" data-act="login">Войти через Telegram</button></section>';
  return `<form class="brief" id="f-resp" data-id="${p.id}" novalidate><h2>Откликнуться</h2>
    <div class="fld"><label for="r-text">Как будете решать задачу</label><textarea id="r-text" required rows="4" maxlength="2000"></textarea></div>
    <div class="fld"><label for="r-price">Цена, ₽</label><input id="r-price" required type="number" inputmode="numeric" min="1000" value="${p.budget}"></div>
    <div class="fld"><label for="r-days">Срок, дней</label><input id="r-days" required type="number" inputmode="numeric" min="1" max="365" value="${p.days}"></div><div class="bar"><button class="btn btn--main" type="submit">Отправить отклик</button></div></form>`;
};
const viewProject = id => {
  const p = proj(id);
  if (!p) return lost();
  const client = S.role === 'client', rs = S.responses.filter(r => r.p === id).map(r => ({ r, d: dev(r.dev), m: match(dev(r.dev).stack, p.stack) })).sort((a, b) => b.m.pct - a.m.pct);
  let tail;
  if (!client) tail = respForm(p);
  else if (!p.own) tail = '<p class="quiet">Это задача другого заказчика. Чтобы откликнуться, переключитесь на разработчика.</p>';
  else if (!rs.length) {
    const top = S.devs.filter(d => d.id !== 'me' && (p.minor || !d.minor)).map(d => ({ d, m: match(d.stack, p.stack) })).filter(x => x.m.pct).sort((a, b) => b.m.pct - a.m.pct).slice(0, 3);
    tail = `<section><h2>Откликов пока нет</h2><p class="quiet">${top.length ? 'Ближе всего по стеку эти разработчики.' : 'Разработчиков с таким стеком в базе нет.'} ${top.length ? 'Предложите им проект или дождитесь откликов.' : 'Дождитесь откликов.'} Откликнуться самому можно, переключившись на разработчика.</p><ul class="rows">${top.map(x => `<li class="row row--d"><div><h3><a href="#dev-${x.d.id}">${esc(x.d.name)}</a></h3><p>${esc(x.d.about)}</p><a class="btn" href="#offer-${x.d.id}" aria-label="Предложить проект: ${esc(x.d.name)}">Предложить проект</a></div>${matchBox(x.m)}</li>`).join('')}</ul></section>`;
  } else tail = `<section><h2>${pl(rs.length, 'отклик', 'отклика', 'откликов')}</h2><ul class="rows">${rs.map(x => `<li class="row row--p"><div><div class="who">${ava(x.d)}<div><h3><a href="#dev-${x.d.id}">${esc(x.d.name)}</a></h3><p>${stars(x.d.id)}</p></div></div><p>${esc(x.r.text)}</p>
      <p class="case"><b>Кейс:</b> ${esc(x.d.cases[0].t)}, ${dn(x.d.cases[0].days)}. ${esc(x.d.cases[0].r)}</p>${p.status === 'open' ? `<button class="btn" type="button" data-act="hire" data-id="${x.r.id}">Выбрать исполнителем</button>` : ''}</div>
      <p class="row__n"><b>${rub(x.r.price)}</b> ${dn(x.r.days)}</p>${matchBox(x.m)}</li>`).join('')}</ul></section>`;
  return `<a class="back" href="#${client && p.own ? 'mine' : 'projects'}">${client && p.own ? 'Мои задачи' : 'Все проекты'}</a><h1>${esc(p.title)}</h1>
  <div class="two"><div><p class="body">${esc(p.text)}</p><ul class="flags">${flags(p)}</ul></div>
  <dl class="facts"><div><dt>Бюджет, ориентир</dt><dd>${rub(p.budget)}</dd></div><div><dt>Срок</dt><dd>${dn(p.days)}</dd></div><div><dt>Категория</dt><dd>${esc(p.cat)}</dd></div><div><dt>Заказчик</dt><dd>${p.own ? 'Демо-заказчик' : esc(p.client)}</dd></div><div class="wide"><dt>${client ? 'Стек' : 'Совпадение с вашим стеком'}</dt><dd>${client ? chips(p.stack) : matchBox(match(dev('me').stack, p.stack))}</dd></div></dl></div>${tail}`;
};

/* Профили */
const listDevs = () => {
  const l = search(S.devQ, S.devs.map(devItem)).slice(), r = d => rating(revs(d.id).map(x => x.review)) || 0;
  l.sort(S.devSort === 'cheap' ? (x, y) => x.rate - y.rate : (x, y) => r(y) - r(x));
  return `<p class="count" role="status">${l.length ? pl(l.length, 'фрилансер', 'фрилансера', 'фрилансеров') : ''}</p>${l.length ? `<ul class="rows">${l.map(devRow).join('')}</ul>` : empty('Никого не нашлось.', '<p>Опубликуйте задачу: фрилансеры найдут её сами.</p><a class="btn" href="#new">Описать задачу</a>')}`;
};
const viewDevs = () => `<h1>Фрилансеры</h1><form class="tray" role="search"><label for="devQ">Кого ищете</label><div class="find find--2"><input id="devQ" data-f="devQ" type="search" autocomplete="off" value="${esc(S.devQ)}" placeholder="ассистент по документам"><label class="visually-hidden" for="devSort">Порядок</label><select id="devSort" data-f="devSort">${opts([['rate', 'Сначала выше оценка'], ['cheap', 'Сначала ниже ставка']], S.devSort)}</select></div></form><div id="list">${listDevs()}</div>`;
const viewDev = id => {
  const d = dev(id);
  if (!d) return lost();
  const rev = revs(id), sv = S.services.filter(x => x.dev === id), mine = id === 'me' && S.role === 'dev';
  return `<div class="who who--big">${ava(d)}<h1>${esc(d.name)}</h1></div><ul class="line"><li>${esc(d.role)}</li><li>${rub(d.rate)} в час</li><li>${stars(id)}</li></ul><p class="body">${esc(d.about)}</p>
  ${S.role === 'client' ? `<p class="bar"><a class="btn btn--main" href="#offer-${id}">Предложить проект</a><a class="btn btn--line" href="#chat-${id}">Написать</a></p>` : ''}
  ${mine ? `<form class="tray"><fieldset class="tags"><legend>Чем владею</legend>${Object.keys(TAGS).map((t, i) => `<label class="chk"><input type="checkbox" id="t${i}" data-mytag="${t}" ${d.stack.includes(t) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset></form>` : chips(d.stack)}
  ${sv.length ? `<section><h2>Услуги</h2><ul class="cards">${sv.map(card).join('')}</ul></section>` : ''}
  <section><h2>Кейсы</h2><ul class="rows">${d.cases.map(c => `<li class="row row--p"><div><h3>${esc(c.t)}</h3><p>${esc(c.r)}</p></div><p class="row__n"><b>${dn(c.days)}</b> срок</p>${chips(c.stack)}</li>`).join('')}</ul></section>
  <section><h2>Отзывы</h2>${rev.length ? `<ul class="rows">${rev.map(x => `<li class="row"><div><h3>Оценка ${x.review.rate} из 5</h3><p>${esc(x.review.text)}</p><p class="quiet">${x.client === 'me' ? 'Демо-заказчик' : esc(x.client)}, сделка «${esc(x.title)}»</p></div></li>`).join('')}</ul>` : '<p class="quiet">Отзывов нет. Оставить отзыв может только заказчик после закрытой сделки на площадке.</p>'}</section>`;
};

/* Сделки */
const status = d => d.closed ? (d.stopped ? 'Остановлена после пилота' : 'Закрыта') : !d.funded ? `«${d.stages[d.stage]}» ждёт резерва` : d.submitted ? `«${d.stages[d.stage]}» на приёмке` : `«${d.stages[d.stage]}» в работе`;
const other = (d, r) => r === 'client' ? dev(d.dev).name : d.client === 'me' ? 'Демо-заказчик' : d.client;
// Лента и поле сообщения, общие для сделки и переписки до неё
const talk = (c, r, kind) => `<ul id="msgs" tabindex="0" aria-label="Сообщения">${c.msgs.map((m, i) => `<li class="${m[0] === r ? 'my' : ''}"><span class="visually-hidden">${m[0] === r ? 'Вы' : 'Собеседник'}: </span>${esc(m[1])}${m[2] ? offerCard(c, m[2], i, r) : ''}</li>`).join('')}</ul>
    <form id="f-msg" data-kind="${kind}" data-id="${c.id}"><label class="visually-hidden" for="msg">Сообщение</label><input id="msg" autocomplete="off" maxlength="2000" placeholder="Сообщение"><button class="btn" type="submit">Отправить</button></form>
    <p class="quiet">Телефоны, почта и ники в сообщениях скрываются.</p>`;
const offerCard = (c, o, i, r) => {
  const p = proj(o.p), open = p.status === 'open', b = (a, t, main) => `<button class="btn ${main ? 'btn--main' : ''}" type="button" data-act="answer" data-id="${c.id}" data-i="${i}" data-s="${a}">${t}</button>`;
  const res = S.responses.find(x => x.p === o.p && x.dev === c.dev);
  const st = o.st === 'no' ? 'Фрилансер отказался' : !open ? 'Исполнитель уже выбран' : o.st === 'yes' ? 'Фрилансер согласен' : r === 'client' ? 'Ждёт ответа фрилансера' : '';
  return `<div class="offer"><h3><a href="#project-${p.id}">${esc(p.title)}</a></h3><p>${rub(o.price)}, ${dn(o.days)}</p>${st ? `<p class="quiet">${st}</p>` : ''}
    ${open && o.st === 'new' && r === 'dev' ? `<div class="bar">${b('yes', 'Согласиться', 1)}${b('no', 'Отказаться')}</div>` : ''}${open && o.st === 'yes' && res && r === 'client' ? `<button class="btn btn--main" type="button" data-act="hire" data-id="${res.id}">Начать сделку</button>` : ''}</div>`;
};
const needLogin = t => `<section class="brief"><p>${t}</p><button class="btn btn--main" type="button" data-act="login">Войти через Telegram</button></section>`;
const viewChat = id => {
  const c = chat(id), r = S.role; if (!c) return lost();
  const d = dev(c.dev), cl = r === 'client';
  return `<a class="back" href="#deals">Сделки и переписка</a><h1>${esc(other(c, r))}</h1><div class="two two--deal"><section class="chat"><h2>Переписка</h2>
    ${!S.auth ? (c.msgs.length ? `<p class="quiet">${pl(c.msgs.length, 'сообщение', 'сообщения', 'сообщений')} в переписке.</p>` : '') + needLogin('Чтобы читать и писать сообщения, войдите.') : `${c.msgs.length ? '' : `<p class="quiet">${cl ? 'Спросите об опыте, сроках или цене. Договориться об оплате можно только через сделку.' : 'Заказчик ещё ничего не написал.'}</p>`}${talk(c, r, 'chat')}`}</section>
  <aside class="act">${cl ? `<div class="who">${ava(d)}<div><h2><a href="#dev-${d.id}">${esc(d.name)}</a></h2><p>${stars(d.id)}</p></div></div><p>${esc(d.role)}, ${rub(d.rate)} в час</p>${c.client === 'me' ? `<a class="btn btn--main" href="#offer-${d.id}">Предложить проект</a>` : ''}` : '<h2>Заказчик</h2><p>Предложенный проект появится в переписке. Согласие ещё не сделка: её начинает заказчик.</p>'}
    <p class="notice">В прототипе за собеседника отвечаете вы: переключите роль наверху.</p></aside></div>`;
};
const viewOffer = id => {
  const d = dev(id); if (!d) return lost();
  const head = `<a class="back" href="#dev-${id}">${esc(d.name)}</a><h1>Предложить проект</h1>`, make = '<a class="btn" href="#new">Описать задачу</a>';
  if (S.role !== 'client') return head + empty('Проект предлагает заказчик.', '<p>Переключитесь на заказчика наверху.</p>');
  if (!S.auth) return head + needLogin('Чтобы предложить проект, войдите.');
  const l = S.projects.filter(p => p.own).map(p => ({ p, no: blocked(p, d) })), first = l.find(x => !x.no);
  if (!first) return head + empty(l.length ? 'Подходящих задач нет.' : 'У вас пока нет задач.', `${l.length ? `<ul class="notes">${l.map(x => `<li>«${esc(x.p.title)}»: ${x.no}</li>`).join('')}</ul>` : ''}<p>Опубликуйте новую задачу, потом вернитесь к фрилансеру.</p>${make}`);
  return `${head}<form class="brief" id="f-offer" data-id="${id}" novalidate><fieldset><legend>Какой проект</legend>${l.map(x => `<label class="chk"><input type="radio" name="p" id="op-${x.p.id}" value="${x.p.id}" ${x === first ? 'checked' : ''} ${x.no ? 'disabled' : ''}><span>${esc(x.p.title)}<small>${rub(x.p.budget)}, ${dn(x.p.days)}${x.no ? '. Нельзя: ' + x.no : ''}</small></span></label>`).join('')}</fieldset>
    <div><label for="r-offer">Сообщение <span class="opt">необязательно</span></label><textarea id="r-offer" rows="3" maxlength="2000"></textarea></div>
    <button class="btn btn--main" type="submit">Отправить предложение</button><p class="quiet">Фрилансер увидит бюджет и срок из задачи. Согласие придёт в переписку.</p></form>`;
};
const viewDeals = () => {
  const l = S.deals.filter(d => d[S.role] === 'me'), n = S.notes.filter(x => x.to === S.role).slice(0, 6), t = S.chats.filter(c => c[S.role] === 'me');
  return `<h1>Сделки</h1>${l.length ? `<ul class="rows">${l.map(d => `<li class="row"><div><h2><a href="#deal-${d.id}">${esc(d.title)}</a></h2><p class="quiet">${esc(other(d, S.role))}</p></div><p>${esc(status(d))}</p><p class="row__n"><b>${rub(d.price)}</b></p></li>`).join('')}</ul>` : empty('Сделок пока нет.', `<p>Сделка появится, когда заказчик выберет отклик или закажет услугу.</p><a class="btn" href="#${S.role === 'client' ? 'services' : 'projects'}">${S.role === 'client' ? 'Выбрать услугу' : 'Найти проект'}</a>`)}
  <section><h2>Переписка до сделки</h2>${t.length ? `<ul class="rows">${t.map(c => { const m = c.msgs[c.msgs.length - 1]; return `<li class="row row--c"><h3><a href="#chat-${c.id}">${esc(other(c, S.role))}</a></h3><p class="quiet">${m[0] === S.role ? 'Вы: ' : ''}${esc(m[2] ? 'Предложение: ' + proj(m[2].p).title : m[1])}</p></li>`; }).join('')}</ul>` : `<p class="quiet">${S.role === 'client' ? 'Напишите фрилансеру из каталога, и переписка появится здесь.' : 'Когда заказчик напишет вам, переписка появится здесь.'}</p>`}</section>
  <section><h2>Что пришлёт бот в Telegram</h2>${n.length ? `<ul class="notes">${n.map(x => `<li><a href="#${x.link}">${esc(x.text)}</a></li>`).join('')}</ul>` : '<p class="quiet">Новых уведомлений нет.</p>'}</section>`;
};
const viewDeal = (id, tg) => {
  const d = deal(id), r = S.role;
  if (!d) return lost();
  const b = (a, t, m) => `<button class="btn ${m ? 'btn--main' : ''}" type="button" data-act="step" data-id="${id}" data-s="${a}">${t}</button>`;
  let act = '';
  const sum = d.stages[d.stage] === 'Пилот' ? d.pilot : d.price - d.pilot;
  if (!d.closed && !d.funded) act = r === 'client' ? b('fund', `Зарезервировать ${rub(sum)}`, 1) : '<p>Начинайте после того, как заказчик зарезервирует оплату.</p>';
  else if (!d.closed) {
    if (r === 'dev') act = d.submitted ? '<p>Этап сдан. Ждём решения заказчика.</p>' : b('submit', `Сдать этап «${d.stages[d.stage]}»`, 1);
    else act = d.submitted ? b('accept', `Принять и выплатить ${rub(sum)}`, 1) + b('rework', 'Вернуть на доработку') + (d.stages[d.stage] === 'Пилот' ? b('stop', 'Закончить на пилоте') : '') : '<p>Исполнитель работает. Кнопка приёмки появится, когда он сдаст этап.</p>';
  } else if (d.review) act = `<p>Отзыв оставлен: ${d.review.rate} из 5. ${esc(d.review.text)}</p>`;
  else if (r === 'client') act = `<form id="f-review" data-id="${id}" novalidate><fieldset class="seg"><legend>Оценка от 1 до 5</legend>${[1, 2, 3, 4, 5].map(n => `<input type="radio" name="rate" id="rt${n}" value="${n}"><label for="rt${n}">${n}</label>`).join('')}</fieldset>
      <label for="rv">Отзыв о работе</label><textarea id="rv" required rows="3" maxlength="1000"></textarea><button class="btn btn--main" type="submit">Оставить отзыв</button></form>`;
  else act = '<p>Сделка закрыта. Заказчик может оставить отзыв.</p>';
  return `${tg ? `<a class="back" href="#deal-${id}">Вернуться на сайт</a>` : '<a class="back" href="#deals">Все сделки</a>'}<h1>${esc(d.title)}</h1>
  <ol class="steps">${d.stages.map((s, i) => { const done = i < d.stage || (d.closed && i === d.stage), now = !d.closed && i === d.stage; return `<li class="${done ? 'done' : now ? 'now' : ''}" ${now ? 'aria-current="step"' : ''}><b>${s}</b> ${done ? 'принят' : now ? (!d.funded ? 'ждёт резерва' : d.submitted ? 'на приёмке' : 'в работе') : d.stopped ? 'не начинали' : 'впереди'}${s === 'Пилот' ? ', ' + rub(d.pilot) : ', ' + rub(d.price - d.pilot)}</li>`; }).join('')}</ol>
  <div class="two two--deal"><section class="chat"><h2>${esc(other(d, r))}</h2>${talk(d, r, 'deal')}</section>
  <aside class="act"><h2>${esc(status(d))}</h2>${act}<p class="notice">Деньги в прототипе условные. Резерв держит площадка, пока заказчик не примет этап.</p>${tg ? '' : `<a href="#tg-${id}">Показать как Mini App в Telegram</a>`}</aside></div>`;
};

const viewLogin = () => S.auth ? `<h1>Вы вошли</h1><p class="body">${S.auth.minor ? 'Возраст 16 или 17 лет: доступны только проекты с меткой «Можно с 16 лет».' : 'Возраст от 18 лет: доступны все проекты.'}</p><button class="btn" type="button" data-act="logout">Выйти</button>`
  : `<h1>Вход и регистрация через Telegram</h1><p class="body">В прототипе вход условный: Telegram не открывается, данные никуда не уходят.</p>
  <form class="brief" id="f-login"><fieldset class="seg"><legend>Сколько вам лет</legend><input type="radio" name="age" id="a18" value="18" checked><label for="a18">18 и больше</label><input type="radio" name="age" id="a16" value="16"><label for="a16">16 или 17</label></fieldset>
  <p class="quiet">Площадка работает с 16 лет. От возраста зависит, на какие проекты можно откликаться.</p><button class="btn btn--main" type="submit">Войти в демо-профиль</button></form>`;
const lost = () => `<h1>Такой страницы нет</h1>${empty('Возможно, данные прототипа сбросили.', '<a class="btn" href="#home">На главную</a>')}`;

/* Маршруты: только простые #имена, чтобы ссылки работали и внутри артефакта */
const NAV = { client: [['services', 'Услуги'], ['devs', 'Фрилансеры'], ['projects', 'Проекты'], ['mine', 'Мои задачи'], ['deals', 'Сделки']], dev: [['projects', 'Проекты'], ['services', 'Услуги'], ['myservices', 'Мои услуги'], ['deals', 'Сделки'], ['dev-me', 'Профиль']] };
const FRONT = [['services', 'Услуги'], ['devs', 'Фрилансеры'], ['projects', 'Проекты'], ['how', 'Как это работает']]; // шапка главной для гостя
const PARENT = { project: 'projects', service: 'services', deal: 'deals', dev: 'devs', tg: 'deals', chat: 'deals', offer: 'devs', new: 'mine', addservice: 'myservices' };
const here = () => { const h = location.hash.slice(1); return !h || h === 'home' || h === 'main' ? 'home' : h; };
let shown = '', fresh = false; // fresh: переход по ссылке, а не кнопкой «Назад»
const pos = {}; // прокрутка экранов
const forget = () => { delete S.keep[here()]; };
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const draw = () => {
  const h = here(), m = h.match(/^(project|service|deal|dev|tg|chat|offer)-(.+)$/);
  let top = PARENT[m ? m[1] : h];
  if (m && m[1] === 'project' && S.role === 'client' && (proj(m[2]) || {}).own) top = 'mine';
  if (m && m[1] === 'service' && S.role === 'dev' && (serv(m[2]) || {}).dev === 'me') top = 'myservices';
  document.body.className = m && m[1] === 'tg' ? 'tg' : '';
  // На главной у гостя переключатель ролей стоит в подвале, чтобы шапка была как в макете
  const front = h === 'home' && !S.auth; if (h === 'home') document.body.className = front ? 'at-home front' : 'at-home';
  const slot = $(front ? '#foot-role' : '#head-role'); if (!slot.contains($('#role'))) slot.appendChild($('#role'));
  $('#start').setAttribute('href', S.role === 'client' ? '#new' : '#projects');
  main.className = h === 'home' ? 'home' : 'container';
  $('#nav').innerHTML = (front && S.role === 'client' ? FRONT : NAV[S.role]).map(n => `<a href="#${n[0]}" ${n[0] === h ? 'aria-current="page"' : n[0] === top ? 'aria-current="true"' : ''}>${n[1]}</a>`).join('');
  const cur = $('#nav [aria-current]'); if (cur) $('#nav').scrollLeft = cur.offsetLeft - $('#nav').offsetLeft - 40;
  $('#role-' + S.role).checked = true;
  $('#acc').textContent = S.auth ? 'Аккаунт' : 'Войти'; $('#reg').hidden = !front;
  const plain = { home: viewHome, how: viewHow, services: viewServices, myservices: viewMyServices, addservice: viewAddService, new: viewNew, mine: viewMine, projects: viewProjects, devs: viewDevs, deals: viewDeals, login: viewLogin };
  main.innerHTML = m ? { project: viewProject, service: viewService, deal: viewDeal, dev: viewDev, chat: viewChat, offer: viewOffer, tg: i => viewDeal(i, true) }[m[1]](m[2]) : (plain[h] || lost)();
  const ms = $('#msgs'); if (ms) ms.scrollTop = ms.scrollHeight;
  document.title = main.querySelector('h1').textContent + ' | AI Freelancer';
  const saved = S.keep[h] || {}; Object.keys(saved).forEach(i => { const e = document.getElementById(i); if (e) e.value = saved[i]; });
  if (shown && shown !== h) { main.focus(); window.scrollTo(0, fresh ? 0 : pos[h] || 0); }
  shown = h; fresh = false; save();
};
const route = () => { if (location.hash === '#main') return; pos[shown] = window.scrollY; draw(); };
const redraw = id => { draw(); const e = id && document.getElementById(id); if (e) e.focus(); };
const needAuth = () => { if (S.auth) return false; back = here(); go('login'); return true; };
let bad = []; // показанные ошибки: f поле, b текст, was прежнее описание поля, own текст создан здесь
const clearErr = t => { bad = bad.filter(x => {
  if (t && t !== x.f && !(t.name && t.name === x.f.name)) return true;
  x.f.removeAttribute('aria-invalid'); x.f.setAttribute('aria-describedby', x.was);
  if (x.own) x.b.parentNode.removeChild(x.b); else x.b.textContent = '';
  return false;
}); };
const mark = (text, field, box) => {
  const f = $(field), was = f.getAttribute('aria-describedby') || '', wrap = f.closest('.fld, fieldset');
  let b = box && $(box);
  if (!b) { b = document.createElement('p'); b.className = 'err'; b.id = f.id + '-err'; if (wrap) wrap.appendChild(b); else f.insertAdjacentElement('afterend', b); }
  b.textContent = text; f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', (was + ' ' + b.id).trim());
  bad.push({ f, b, was, own: !box });
};
const fail = (box, text, field) => { clearErr(); mark(text, field, box); bad[0].f.focus(); };
// Правила [нарушено, текст, поле]: показывает все ошибки формы сразу, фокус на первой
const wrong = rules => {
  clearErr(); rules.filter(r => r[0]).forEach(r => mark(r[1], r[2]));
  if (!bad.length) return false;
  bad[0].f.focus(); if (bad.length > 1) say('Нужно поправить ' + pl(bad.length, 'поле', 'поля', 'полей')); return true;
};
// Необратимое действие срабатывает со второго нажатия
const sure = b => { if (b.dataset.sure) return true; const old = b.textContent; b.dataset.sure = 1; b.textContent = 'Точно? Нажмите ещё раз'; say('Нажмите ещё раз, чтобы подтвердить'); setTimeout(() => { delete b.dataset.sure; b.textContent = old; }, 4000); return false; };

const order = (s, t) => {
  if (!S.auth) { needAuth(); pend = [s.id, t]; return; }
  const n = { id: 'n' + uid(), title: s.title, client: 'me', dev: s.dev, price: t.price, pilot: 0, stages: ['Работа'], stage: 0, submitted: false, funded: false, closed: false, review: null, msgs: [['client', `Заказываю услугу «${s.title}»${t.names.length ? '. Дополнительно: ' + t.names.join(', ') : ''}. Срок: ${dn(t.days)}.`]] };
  S.deals.unshift(n); note('dev', `Новый заказ: «${s.title}»`, 'deal-' + n.id); go('deal-' + n.id);
};
const publish = () => {
  const d = S.draft;
  if (wrong([
    [!d.title.trim(), 'Напишите название: по нему разработчики узнают задачу в списке.', '#b-title'],
    [!d.stack.length, 'Добавьте хотя бы одну технологию, иначе совпадение не посчитать.', '#b-stack'],
    [!(d.days >= 1 && d.days <= 365), 'Укажите срок от 1 до 365 дней.', '#b-days'],
    [!(d.budget >= 1000), 'Укажите бюджет от 1 000 ₽.', '#b-budget'],
  ])) return;
  if (needAuth()) return;
  const id = 'u' + uid();
  S.projects.unshift({ id, own: true, title: maskContacts(d.title.trim()), text: maskContacts(d.text), cat: d.cat, stack: d.stack, days: +d.days, budget: +d.budget, junior: d.junior, pilot: d.pilot ? Math.round(d.budget * 0.15 / 500) * 500 : 0, minor: d.minor, status: 'open' });
  S.draft = null; S.task = '';
  say('Задача опубликована'); go('project-' + id);
};

document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, id = f.dataset.id;
  if (f.id === 'f-parse') {
    const t = $('#task').value.trim();
    if (t.length < 15) return fail('#task-e', 'Напишите хотя бы одно предложение: что сделать и для кого.', '#task');
    S.task = t; S.draft = buildBrief(t); redraw('brief-h'); say('Черновик ТЗ готов');
  } else if (f.id === 'f-publish') publish();
  else if (f.id === 'f-login') { S.auth = { minor: f.elements.age.value === '16' }; const b = back; back = ''; const o = pend; pend = null; if (o && b === 'service-' + o[0]) order(serv(o[0]), o[1]); else if (b === 'new' && S.draft) publish(); else go(b || 'home'); }
  else if (f.id === 'f-resp') {
    const text = $('#r-text').value.trim(), price = +$('#r-price').value, days = +$('#r-days').value;
    if (wrong([
      [text.length < 20, 'Опишите решение хотя бы в одном предложении.', '#r-text'],
      [!(price >= 1000), 'Укажите цену от 1 000 ₽.', '#r-price'],
      [!(days >= 1 && days <= 365), 'Укажите срок от 1 до 365 дней.', '#r-days'],
    ])) return;
    if (!S.auth || !canTake(proj(id), S.auth)) return redraw();
    S.responses.push({ id: 'r' + uid(), p: id, dev: 'me', price, days, text: maskContacts(text) });
    if (proj(id).own) note('client', `Новый отклик на «${proj(id).title}»`, 'project-' + id);
    forget(); redraw(); say('Отклик отправлен');
  } else if (f.id === 'f-hero') {
    const t = $('#hero-task').value.trim();
    if (t.length < 15) return fail('#hero-e', 'Напишите хотя бы одно предложение: что сделать и для кого.', '#hero-task');
    S.task = t; S.draft = buildBrief(t); go('new');
  } else if (f.id === 'f-quick') {
    const t = $('#quick-task').value.trim(), c = $('#quick-cat').value;
    if (t.length < 15) return fail('#quick-e', 'Напишите хотя бы одно предложение: что сделать и для кого.', '#quick-task');
    S.task = t; S.draft = buildBrief(t); if (c) { S.draft.cat = c; S.draft.from.cat = 'you'; } go('new');
  } else if (f.id === 'f-home') {
    S.hq = $('#hq').value; Object.assign(S, { q: S.hq, cat: '', fJunior: false, fPilot: false, fMinor: false }); go('projects');
  } else if (f.id === 'f-order') {
    if (S.role === 'client') order(serv(id), picked(serv(id)));
  } else if (f.id === 'f-serv') {
    const title = $('#n-title').value.trim(), gets = $('#n-gets').value.split('\n').map(x => maskContacts(x.trim())).filter(Boolean), price = +$('#n-price').value, days = +$('#n-days').value, cat = $('#n-cat').value;
    if (wrong([
      [title.length < 5, 'Напишите название: что именно вы сделаете.', '#n-title'],
      [!gets.length, 'Перечислите, что получит заказчик, хотя бы один пункт.', '#n-gets'],
      [!(price >= 500), 'Укажите цену от 500 ₽.', '#n-price'],
      [!(days >= 1 && days <= 365), 'Укажите срок от 1 до 365 дней.', '#n-days'],
    ])) return;
    const tags = tagsIn(title + ' ' + gets.join(' '));
    S.services.unshift({ id: 'v' + uid(), dev: 'me', title: maskContacts(title), cat, price, days, gets, need: maskContacts($('#n-need').value.trim()), stack: tags.length ? tags : CATS[cat].stack, extras: [] });
    forget(); go('myservices'); say('Услуга выставлена');
  } else if (f.id === 'f-msg') {
    const t = $('#msg').value.trim(); if (!t) return;
    const safe = maskContacts(t), to = S.role === 'client' ? 'dev' : 'client';
    if (f.dataset.kind === 'chat') { if (needAuth()) return; const c = chat(id); post(c, [S.role, safe]); note(to, `${other(c, to)}: новое сообщение`, 'chat-' + id); }
    else { const d = deal(id); d.msgs.push([S.role, safe]); note(to, `Сообщение по сделке «${d.title}»`, 'deal-' + id); }
    forget(); redraw('msg'); if (safe !== t) say('Контакт в сообщении скрыт');
  } else if (f.id === 'f-offer') {
    if (needAuth()) return;
    const d = dev(id), p = proj(f.elements.p.value); if (!p || !p.own || blocked(p, d)) return redraw();
    post(chat(id), ['client', maskContacts($('#r-offer').value.trim()) || 'Предлагаю проект. Посмотрите, пожалуйста.', { p: p.id, price: p.budget, days: p.days, st: 'new' }]);
    note('dev', `Вам предлагают проект «${p.title}»`, 'chat-' + id); forget(); go('chat-' + id); say('Предложение отправлено');
  } else if (f.id === 'f-review') {
    const t = $('#rv').value.trim();
    if (wrong([
      [!f.elements.rate.value, 'Поставьте оценку от 1 до 5.', '#rt1'],
      [t.length < 10, 'Напишите пару слов о том, как прошла работа.', '#rv'],
    ])) return;
    deal(id).review = { rate: +f.elements.rate.value, text: maskContacts(t) }; forget(); redraw(); say('Отзыв появился в профиле исполнителя');
  }
});

document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]'); if (link && link.getAttribute('href') !== location.hash) fresh = true;
  const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'SELECT') return;
  const a = b.dataset.act, id = b.dataset.id;
  if ((a === 'reset' || a === 'drop' || b.dataset.s === 'accept' || b.dataset.s === 'stop') && !sure(b)) return;
  if (a === 'ex') { S.task = EX[b.dataset.i]; S.draft = buildBrief(S.task); redraw('brief-h'); }
  if (a === 'untag') { S.draft.stack = S.draft.stack.filter(t => t !== b.dataset.t); S.draft.from.stack = 'you'; redraw('b-stack'); }
  if (a === 'drop') { S.draft = null; redraw('task'); }
  if (a === 'clear') { Object.assign(S, { q: '', cat: '', fJunior: false, fPilot: false, fMinor: false, sq: '', scat: '', smax: '', fFav: false }); redraw(here() === 'services' ? 'sq' : 'q'); }
  if (a === 'cat') { if (S.role === 'client') { Object.assign(S, { sq: '', smax: '', fFav: false, scat: b.dataset.c }); go('services'); } else { Object.assign(S, { q: '', fJunior: false, fPilot: false, fMinor: false, cat: b.dataset.c }); go('projects'); } }
  if (a === 'fav') { const on = !S.favs.includes(id); S.favs = on ? S.favs.concat(id) : S.favs.filter(x => x !== id); b.setAttribute('aria-pressed', on); save(); say(on ? 'Услуга в избранном' : 'Убрано из избранного'); }
  if (a === 'login') needAuth();
  if (a === 'logout') { S.auth = null; redraw(); }
  if (a === 'reset') { S = clone(SEED); back = ''; save(); go('home'); say('Исходные данные возвращены'); }
  if (a === 'answer') {
    if (needAuth()) return;
    const c = chat(id), o = c.msgs[b.dataset.i][2], p = proj(o.p), d = dev(c.dev), yes = b.dataset.s === 'yes'; if (o.st !== 'new') return;
    o.st = 'no'; const no = yes ? blocked(p, d) : ''; // на время проверки само предложение не считается отправленным
    if (no) { o.st = 'new'; say('Согласиться нельзя: ' + no); return; }
    const text = yes ? 'Беру проект на ваших условиях.' : 'Спасибо, сейчас взять не могу.';
    if (yes) { o.st = 'yes'; S.responses.push({ id: 'r' + uid(), p: p.id, dev: d.id, price: o.price, days: o.days, text }); }
    post(c, ['dev', text]); note('client', `${d.name}: ${yes ? 'согласие' : 'отказ'} по проекту «${p.title}»`, 'chat-' + id); redraw('msg'); say(yes ? 'Вы согласились на проект' : 'Вы отказались от проекта');
  }
  if (a === 'hire') {
    if (needAuth()) return;
    const r = S.responses.find(x => x.id === id), p = proj(r.p), pilot = Math.min(p.pilot, r.price);
    p.status = 'taken';
    const n = { id: 'n' + uid(), title: p.title, client: p.own ? 'me' : p.client, dev: r.dev, price: r.price, pilot, stages: pilot ? ['Пилот', 'Основная работа'] : ['Основная работа'], stage: 0, submitted: false, funded: false, closed: false, review: null, msgs: [['dev', r.text]] };
    S.deals.unshift(n); note('dev', `Вас выбрали на проект «${p.title}»`, 'deal-' + n.id); go('deal-' + n.id);
  }
  if (a === 'step') {
    const i = S.deals.findIndex(d => d.id === id), old = S.deals[i], next = dealStep(old, S.role, b.dataset.s); if (!next) return;
    S.deals[i] = next;
    const s = old.stages[old.stage], t = { fund: `Оплата этапа «${s}» в резерве`, submit: `Этап «${s}» сдан`, accept: `Этап «${s}» принят`, rework: `Этап «${s}» вернули на доработку`, stop: 'Сделка закончена на пилоте' }[b.dataset.s];
    note(S.role === 'client' ? 'dev' : 'client', `${t}: ${old.title}`, 'deal-' + id); redraw('main'); say(t);
  }
});

const paint = () => { $('#list').innerHTML = ({ services: listServices, devs: listDevs }[here()] || viewList)(); save(); };
document.addEventListener('input', e => {
  const t = e.target, k = t.dataset.draft;
  clearErr(t);
  if (/^(r|n)-|^(msg|rv)$/.test(t.id)) { (S.keep[here()] = S.keep[here()] || {})[t.id] = t.value; save(); }
  if (t.id === 'task') { S.task = t.value; save(); }
  if (t.id === 'hero-task' || t.id === 'quick-task') {
    S.task = t.value; $(t.id === 'hero-task' ? '#quick-task' : '#hero-task').value = t.value;
    $('#live-card').innerHTML = liveCard(t.value, $('#quick-cat').value); save();
  }
  if (t.type === 'search' && t.id !== 'hq') { S[t.id] = t.value; paint(); }
  if (k && t.type !== 'checkbox') {
    S.draft[k] = t.type === 'number' ? +t.value : t.value; S.draft.from[k] = 'you'; t.removeAttribute('aria-invalid');
    const n = $('#s-' + k); n.textContent = SRC.you; n.className = 'src src--you'; save();
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  clearErr(t);
  if (t.dataset.draft && t.type === 'checkbox') { S.draft[t.dataset.draft] = t.checked; save(); }
  if (t.dataset.act === 'tag' && t.value) { S.draft.stack.push(t.value); S.draft.from.stack = 'you'; redraw('b-stack'); }
  if (t.dataset.f) { S[t.dataset.f] = t.type === 'checkbox' ? t.checked : t.value; paint(); }
  if (t.dataset.extra) { const x = picked(serv($('#f-order').dataset.id)); $('#o-price').textContent = rub(x.price); $('#o-days').textContent = dn(x.days); }
  if (t.dataset.mytag) { const me = dev('me'), x = t.dataset.mytag; me.stack = me.stack.filter(y => y !== x).concat(t.checked ? x : []); save(); }
  if (t.name === 'role') { S.role = t.value; if (/^(project|service|deal|tg|chat|offer|dev-)/.test(here())) redraw('role-' + S.role); else { save(); go('home'); } }
});
window.addEventListener('hashchange', route);
window.addEventListener('scroll', place, { passive: true });
draw();
}
