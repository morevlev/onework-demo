import {bindVoice} from './pix-voice.js';
import {openAvatarPicker} from './pix-picker.js';
import {selectedAvatar} from './pix-family.js';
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
  ['tokens',/токен/i], ['quote',/цитат|ст[эе]й?тем/i],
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

export function openPixAgent(trigger,selectedDate,onAvatarChange) {
  // A second activation toggles the same native popover via the invoker.
  if (trigger.popoverTargetElement?.isConnected) return;
  const dialog = element('div','pix-command pix-popover');
  dialog.popover='auto';
  dialog.setAttribute('role','dialog');
  dialog.setAttribute('aria-label','Личный агент');
  trigger.setAttribute('aria-expanded','true');
  const header = element('header','pix-command-head');
  const name=element('span','pix-agent-name',selectedAvatar().name);
  const customize=action('','icon-button rename',()=>{
    cancelVoice();
    voiceStatus.textContent='';
    openAvatarPicker(customize,selectedAvatar(),a=>{
      name.textContent=a.name;
      onAvatarChange();
    });
  });
  customize.title='Редактировать облик';
  customize.setAttribute('aria-label',customize.title);
  customize.append(document.querySelector('#rename svg').cloneNode(true));
  header.append(name,customize);
  const reply = element('div','pix-answer');
  reply.setAttribute('role','status');
  reply.setAttribute('aria-live','polite');
  const choices = element('div','pix-choices');
  const form = element('form','pix-prompt');
  const input = element('input');
  input.setAttribute('aria-label','Поручение агенту');
  input.placeholder = 'Дать поручение…';
  input.autocomplete = 'off';
  const send = element('button','icon-button');
  send.type = 'submit';
  send.setAttribute('aria-label','Отправить поручение');
  send.append(icon('io16-chat-send'));
  send.disabled = true;
  input.addEventListener('input',()=>{send.disabled = !input.value.trim();});
  const voiceStatus=element('div','pix-voice-status');
  voiceStatus.setAttribute('role','status');
  const mic=element('button','icon-button pix-mic');
  mic.type='button';
  mic.setAttribute('aria-label','Голосовое поручение');
  mic.append(icon('tabler/microphone'));
  const cancelVoice=bindVoice(mic,input,voiceStatus);
  const entry=element('div','pix-entry');
  form.append(input,send);
  entry.append(form,mic);
  dialog.append(header,reply,choices,voiceStatus,entry);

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
    if (question) {cancelVoice();voiceStatus.textContent='';execute(question);input.value='';send.disabled=true;input.focus();}
  };
  defaults();
  trigger.after(dialog);
  trigger.popoverTargetElement=dialog;
  function place() {
    const r=trigger.getBoundingClientRect();
    const edge=8;
    const width=dialog.offsetWidth || Math.min(344,innerWidth-edge*2);
    const left=Math.max(edge,Math.min(innerWidth-width-edge,r.left+(r.width-width)/2));
    const below=innerHeight-r.bottom-edge*2;
    const above=r.top-edge*2;
    const flip=below<190 && above>below;
    dialog.style.left=left+'px';
    dialog.style.maxHeight=Math.max(0,flip?above:below)+'px';
    dialog.style.top=flip?'auto':r.bottom+edge+'px';
    dialog.style.bottom=flip?innerHeight-r.top+edge+'px':'auto';
  }
  const life=new AbortController();
  const options={signal:life.signal};
  function cleanup() {
    cancelVoice();
    life.abort();
    trigger.popoverTargetElement=null;
    trigger.setAttribute('aria-expanded','false');
    dialog.remove();
  }
  dialog.addEventListener('beforetoggle',e=>{
    if (e.newState==='open') place();
    else cancelVoice();
  });
  dialog.addEventListener('toggle',()=>{
    if (!dialog.matches(':popover-open')) {cleanup();return;}
    place();
    input.focus({preventScroll:true});
  });
  window.addEventListener('resize',place,options);
  document.addEventListener('scroll',place,{...options,capture:true});
  trigger.closest('dialog')?.addEventListener('close',cleanup,options);
}
