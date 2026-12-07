import {action,element} from './catalog.js';
import {now} from './demo-clock.js';
import {relativeDate} from './mood.js';
import {clock} from './schedule.js';
import {currentRole,profiles} from './role-brief.js';
import {sources,sourceUpdate,setSubscription} from './subscriptions.js';

const bookingKey = 'onework.v2.room-bookings';
const roomName = 'Даниловский форт · Нева';
const topics = [
  ['pipeline',/сборк|пайплайн|pipeline|депло/i],
  ['releases',/релиз/i], ['bugs',/баг|ошибк|дефект/i],
  ['agents',/агент/i], ['feedback',/отзыв|обратн/i],
  ['lunch',/столов|обед|меню/i], ['rooms',/переговор|брон|комнат/i],
  ['mood',/настроен/i]
];

function readRoomBookings() {
  const values = JSON.parse(localStorage.getItem(bookingKey) || '[]');
  if (!Array.isArray(values)) throw new Error('Invalid booking history');
  return values;
}

function dateLabel(date) {
  return new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'})
    .format(new Date(date+'T12:00:00Z'));
}

function icon(name) {
  const glyph = element('span','day-system-icon');
  glyph.style.setProperty('--icon','url(assets/'+name+'.svg)');
  glyph.setAttribute('aria-hidden','true');
  return glyph;
}

function iconButton(label,name,fn) {
  const button = action('','icon-button',fn);
  button.setAttribute('aria-label',label);
  button.title = label;
  button.append(icon(name));
  return button;
}

function roomRequest(question,selectedDate) {
  const today = relativeDate(0);
  let date = /завтра/i.test(question) ? relativeDate(1) : selectedDate;
  if (date < today || /сегодня/i.test(question)) date = today;
  const match = question.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/);
  const nextSlot = Math.max(9*60,Math.ceil((now()+1)/30)*30);
  let start = match ? Number(match[1])*60+Number(match[2]) : 9*60;
  if (!match && date === today) {
    if (nextSlot >= 18*60) date = relativeDate(1);
    else start = nextSlot;
  }
  return {date,time:clock(start)};
}

export function openPixAgent(trigger,selectedDate) {
  const dialog = element('dialog','pix-command');
  dialog.setAttribute('aria-label','Пикс — личный агент');
  trigger.setAttribute('aria-expanded','true');
  const header = element('header','pix-command-head');
  const identity = element('div','pix-identity');
  const portrait = trigger.querySelector('svg').cloneNode(true);
  portrait.classList.add('pix-portrait');
  identity.append(portrait,element('strong','','Пикс'));
  header.append(identity,iconButton('Закрыть команды Пикса','tabler/x',()=>dialog.close()));
  const reply = element('div','pix-answer');
  reply.setAttribute('role','status');
  reply.setAttribute('aria-live','polite');
  const choices = element('div','pix-choices');
  const form = element('form','pix-prompt');
  const input = element('input');
  input.setAttribute('aria-label','Поручение Пиксу');
  input.placeholder = 'Попросить Пикса…';
  input.autocomplete = 'off';
  const send = element('button','icon-button');
  send.type = 'submit';
  send.setAttribute('aria-label','Отправить поручение');
  send.append(icon('io16-chat-send'));
  send.disabled = true;
  input.addEventListener('input',()=>{send.disabled = !input.value.trim();});
  form.append(input,send);
  dialog.append(header,reply,choices,form);

  function say(message) {
    reply.textContent = message;
    choices.replaceChildren();
  }
  function offer(label,fn) {
    choices.append(action(label,'ow-day-link',fn));
  }
  function sourceList(subscribe) {
    say(subscribe?'Какую карточку добавить?':'Из какой системы показать новости?');
    for (const source of sources) offer(source.title,()=>sourceAction(source.id,subscribe));
  }
  function sourceAction(id,subscribe) {
    const source = sources.find(item=>item.id===id);
    if (!source) return sourceList(subscribe);
    if (subscribe) {
      setSubscription(id,true);
      say('Карточка «'+source.title+'» добавлена в «Может быть полезно».');
    } else {
      say(sourceUpdate(id,selectedDate) || 'В этом источнике пока нет обновлений.');
      offer('Добавить в мои карточки',()=>sourceAction(id,true));
    }
  }
  function book(question) {
    const proposed = roomRequest(question,selectedDate);
    say(roomName+' · 4 места');
    const booking = element('form','pix-booking');
    const fields = element('div','pix-booking-fields');
    const dayField = element('label','','Дата');
    const day = element('input');
    day.type = 'date'; day.min = relativeDate(0); day.value = proposed.date; day.required = true;
    const timeField = element('label','','Начало');
    const time = element('input');
    time.type = 'time'; time.value = proposed.time; time.required = true;
    dayField.append(day); timeField.append(time); fields.append(dayField,timeField);
    const confirm = element('button','flow-primary','Забронировать на 30 минут');
    confirm.type = 'submit';
    const error = element('p','pix-booking-status');
    error.setAttribute('role','status');
    booking.append(fields,confirm,error);
    choices.append(booking);
    booking.onsubmit = async event=>{
      event.preventDefault();
      const [hour,minute] = time.value.split(':').map(Number);
      const start = hour*60+minute;
      if (day.value === relativeDate(0) && start < now() || start+30 > 1440) {
        error.textContent = 'Выберите будущие полчаса в пределах одного дня.';
        return;
      }
      const entry = {date:day.value,time:time.value,end:clock(start+30),room:roomName};
      function save() {
        const records = readRoomBookings();
        if (records.some(row=>row.room===entry.room && row.date===entry.date && row.time<entry.end && row.end>entry.time)) return false;
        localStorage.setItem(bookingKey,JSON.stringify([...records,entry]));
        return true;
      }
      confirm.disabled = true;
      try {
        const saved = navigator.locks ? await navigator.locks.request(bookingKey,save) : save();
        if (!saved) {
          error.textContent = 'В это время переговорка занята. Выберите другое время.';
          return;
        }
        setSubscription('rooms',true);
        document.dispatchEvent(new CustomEvent('onework-room-booked',{detail:entry}));
        say('Бронь в демо сохранена. '+entry.room+', '+dateLabel(entry.date)+', '+entry.time+'–'+entry.end+'.');
      } catch {
        error.textContent = 'Не удалось сохранить бронь в этом браузере.';
      } finally {confirm.disabled = false;}
    };
  }
  function defaults() {
    offer('Что нового в сборках?',()=>sourceAction('pipeline',false));
    offer('Добавить подписку',()=>sourceList(true));
    offer('Забронировать переговорку',()=>book(''));
  }
  function execute(question) {
    const subscribe = /подпи|подключ|интеграц|добав.*карточ/i.test(question);
    const topic = topics.find(([,pattern])=>pattern.test(question))?.[0];
    if (subscribe && !topic) return sourceList(true);
    if (!subscribe && topic==='rooms' && /заброн|сним|найди|закаж|нужна|резерв/i.test(question)) return book(question);
    if (topic) return sourceAction(topic,subscribe);
    if (/задач|дела|работе/i.test(question)) return say(profiles[currentRole()].today.map(([,title])=>'• '+title).join('\n'));
    if (/ново|новост|обнов/i.test(question)) return sourceList(false);
    say('Что посмотреть для вас?');
    defaults();
  }
  form.onsubmit = event=>{
    event.preventDefault();
    const question = input.value.trim();
    if (question) {execute(question);input.value='';send.disabled=true;input.focus();}
  };
  defaults();
  dialog.addEventListener('close',()=>{
    dialog.remove();
    trigger.setAttribute('aria-expanded','false');
    if (trigger.isConnected) trigger.focus({preventScroll:true});
  },{once:true});
  document.body.append(dialog);
  dialog.showModal();
  input.focus({preventScroll:true});
}
