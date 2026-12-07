import {updateClock} from './pixel-clock.js';
import {relativeDate, recordFor, entryDraft, saveDraft, closeDay, moodValue, readDailyNote, saveDailyNote, workDuration, saveLoggedMinutes} from './mood.js';
import {openWorkItems} from './catalog.js';
import {profiles,currentRole,openEvidence} from './role-brief.js';
import { action, element, openRecords } from './catalog.js';
import { activityInfo, clock, events, stateAt, conference, adjacentCalendars } from './schedule.js';
import { now, dayBounds, isActualTime, workingDate, morningRequested, clearMorningRequest } from './demo-clock.js';
import { started, startDay, eveningPending, periodAt, picker, messageForMood } from './mood.js';
import { createTimeline, toneOf, materialsLink } from './timeline.js';
import { appendExtras } from './day-extras.js';
function markLive(node, render) {
  node.dayUpdate = render;
  node.dataset.dayLive = '';
  render();
  return node;
}
function refresh() {
  document.querySelectorAll('[data-day-live]').forEach(node => node.dayUpdate());
}
document.addEventListener('onework-time', refresh);
document.addEventListener('onework-mood', refresh);
document.addEventListener('onework-role', refresh);
const interfaceIcons = {pet:'plant',task:'circle-check',code:'code',meet:'video',arrow:'arrow-right'};
function icon(name) {
  return systemIcon(interfaceIcons[name]);
}
export function initDay(ui) {
  document.addEventListener('onework-intro', () => showIntro(ui));
  document.addEventListener('onework-start-selected', () => {
    if (document.querySelector('#surface[open] :is(.day-panel,.day-intro)')) showIntro(ui);
  });
}
export function renderDayTools() {
  return document.createDocumentFragment();
}
function liveEvents() {
  if(!isActualTime())return events;
  const [start,end]=dayBounds();
  return [{start,end,kind:'free',pose:'idle',name:'Свободное окно',note:'Здесь появятся события из подключённого календаря.'}];
}
function dayDate() {
  return new Intl.DateTimeFormat('ru',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})
    .format(new Date(workingDate()+'T12:00:00Z'));
}
function timeline(options = {}) {
  const [start,end]=dayBounds();
  return createTimeline({
    events:liveEvents(),
    start,
    end,
    now: now(),
    ...options
  });
}
function noteKey(event,tab) {
  const offset = tab === 'previous' ? -1 : tab === 'next' ? 1 : 0;
  return ['onework.event-note.v2',relativeDate(offset),event.start ?? 'all',event.name].join('.');
}

function savedNote(key) {
  try { return localStorage.getItem(key) || ''; } catch { return ''; }
}

function commentButton(event,tab,open) {
  const key = noteKey(event,tab);
  const button = action('','event-comment-button',ev=>{ev.stopPropagation();open();});
  const label = 'Мой комментарий · '+event.name;
  button.setAttribute('aria-label',label);
  button.title = label;
  button.dataset.noteKey = key;
  button.dataset.saved = String(Boolean(savedNote(key)));
  return button;
}

function commentField(event,tab) {
  const key = noteKey(event,tab);
  const label = element('label','event-comment-field');
  const input = element('textarea');
  input.rows = 2;
  input.placeholder = 'Добавить заметку для себя';
  input.value = savedNote(key);
  input.setAttribute('aria-label','Мой комментарий · '+event.name);
  const status = element('small','event-comment-status');
  status.setAttribute('role','status');
  input.addEventListener('input',()=>{
    try {
      if (input.value.trim()) localStorage.setItem(key,input.value);
      else localStorage.removeItem(key);
      for (const button of document.querySelectorAll('.event-comment-button')) {
        if (button.dataset.noteKey === key) button.dataset.saved = String(Boolean(input.value.trim()));
      }
      status.textContent = '';
    } catch {status.textContent = 'Сохранение недоступно';}
  });
  label.append(element('span','','Мой комментарий'),input,status);
  return label;
}

function allDayEntry(expanded,ui) {
  const box = element('div','day-all-day');
  const wrapper = element('div','all-day-wrap');
  const openDetails = (edit = false) => {
    if (!expanded) {
      showPanel(ui,'schedule',{event:conference,edit});
      return;
    }
    detail.hidden = !edit && !detail.hidden;
    row.setAttribute('aria-expanded',String(!detail.hidden));
    if (edit) detail.querySelector('textarea').focus();
  };
  const row = action('', 'all-day-label',()=>openDetails());
  const words = element('span','agenda-copy ow-row-copy');
  words.append(element('span','agenda-name ow-row-title',conference.name),element('small','ow-row-meta','Весь день'));
  row.append(activityGlyph(conference,row),words);
  const detail = element('div','entry-detail');
  wrapper.append(row,commentButton(conference,'brief',()=>openDetails(true)));
  box.append(wrapper);
  if (expanded) {
    detail.id = 'conference-details';
    detail.hidden = true;
    detail.append(element('p','',conference.note),commentField(conference,'brief'));
    row.setAttribute('aria-expanded','false');
    row.setAttribute('aria-controls',detail.id);
    box.append(detail);
  }
  return box;
}

function systemIcon(name, label = '') {
  const glyph = element('span','day-system-icon');
  glyph.style.setProperty('--icon','url(assets/tabler/'+name+'.svg)');
  if(label){glyph.title=label;glyph.setAttribute('role','img');glyph.setAttribute('aria-label',label)}
  else glyph.setAttribute('aria-hidden','true');
  return glyph;
}
function activityGlyph(event, row) {
  const {icon,label} = event === conference ? {icon:'calendar',label:'Конференция со свободным посещением'} : activityInfo(event);
  const anchor = element('span','activity-glyph');
  anchor.setAttribute('role','img');
  anchor.setAttribute('aria-label',label);
  const tip = element('span','activity-tooltip',label);
  tip.popover = 'manual';
  tip.setAttribute('aria-hidden','true');
  const glyph = systemIcon(icon);
  if (event === conference) glyph.style.setProperty('--icon','url(assets/io16-calendar.svg)');
  anchor.append(glyph,tip);
  let listeners;
  function hide() {
    listeners?.abort();
    tip.hidePopover();
  }
  function show() {
    if (!anchor.isConnected || tip.matches(':popover-open')) return;
    tip.showPopover();
    const bounds = anchor.getBoundingClientRect();
    const box = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(innerWidth-box.width-8, bounds.right-box.width)) + 'px';
    tip.style.top = (bounds.top >= box.height+14 ? bounds.top-box.height-6 : bounds.bottom+6) + 'px';
    listeners = new AbortController();
    window.addEventListener('scroll',hide,{capture:true,passive:true,signal:listeners.signal});
    window.addEventListener('resize',hide,{signal:listeners.signal});
  }
  anchor.addEventListener('pointerenter',show);
  anchor.addEventListener('pointerleave',hide);
  row.addEventListener('focus',()=>{if(row.matches(':focus-visible')) show();});
  row.addEventListener('blur',hide);
  row.addEventListener('click',hide);
  row.addEventListener('keydown',e=>{
    if(e.key==='Escape' && tip.matches(':popover-open')) {
      e.preventDefault(); e.stopPropagation(); hide();
    }
  });
  tip.addEventListener('toggle',()=>{if(!tip.matches(':popover-open')) listeners?.abort();});
  return anchor;
}
function bindRowPreview(row, track, event) {
  const enter=()=>track.highlightEvent(event);
  const exit=()=>{
    if(!row.matches(':hover, :focus-visible'))track.highlightEvent(null);
  };
  row.addEventListener('pointerenter',enter);
  row.addEventListener('pointerleave',exit);
  row.addEventListener('focus',enter);
  row.addEventListener('blur',exit);
}
export function renderDayCard(size, ui) {
  const card = element('div', 'ow-day-card ow-day-card--' + size + ' day-card-strip');
  const track = timeline();
  const agenda = element('div','ow-day-card-agenda');
  const events = [...liveEvents()];
  const [start] = dayBounds();
  if (events.length && start < events[0].start) {
    events.unshift({start,end:events[0].start,name:'Свободное окно',kind:'free',pose:'idle'});
  }
  const conferenceRow = isActualTime() ? null : allDayEntry(false,ui);
  let signature;
  let rows = [];
  function updateAgenda() {
    const minute = now();
    const remaining = events.filter(event => event.end > minute);
    const active = remaining.filter(event => event.start <= minute);
    const future = remaining.filter(event => event.start > minute);
    const visible = [...active, ...future];
    const key = visible.map(event => [event.start,event.name,active.includes(event)]).join('|');
    if (signature !== key) {
      const focused = document.activeElement;
      const focusIndex = rows.findIndex(row => row.button === focused);
      signature = key;
      track.highlightEvent(null);
      rows = visible.map(event => {
        const current = active.includes(event);
        const state = current ? 'сейчас' : event.start === future[0]?.start ? 'далее' : '';
        const interval = clock(event.start) + '–' + clock(event.end);
        const period = [interval,state].filter(Boolean).join(', ');
        const button = action('', 'ow-day-agenda-row', () => track.openAt(current ? now() : event.start));
        button.dataset.tone = toneOf(event);
        button.dataset.current = String(current);
        button.setAttribute('aria-label',[event.name, period, activityInfo(event).label].filter(Boolean).join(' · '));
        const words = element('span','agenda-copy');
        words.append(element('span','agenda-name',event.name), element('time','',period));
        button.append(activityGlyph(event,button), words);
        bindRowPreview(button,track,event);
        const wrapper = element('div','agenda-row-wrap');
        wrapper.append(button,commentButton(event,'brief',()=>showPanel(ui,'schedule',{event})));
        return {event,button,wrapper};
      });
      agenda.replaceChildren(...(conferenceRow ? [conferenceRow] : []),...rows.map(row => row.wrapper));
      if (!rows.length) agenda.append(element('span','day-card-finished','Рабочий день завершён'));
      if (focusIndex >= 0) rows[Math.min(focusIndex,rows.length-1)]?.button.focus({preventScroll:true});
    }
    updateFade();
  }
  function updateFade() {
    agenda.classList.toggle('has-more', agenda.scrollHeight - agenda.clientHeight - agenda.scrollTop > 2);
  }
  agenda.addEventListener('scroll',updateFade,{passive:true});
  const observer = new ResizeObserver(()=>{
    if (card.isConnected) updateFade();
    else observer.disconnect();
  });
  observer.observe(agenda);
  card.append(track);
  card.append(markLive(agenda,updateAgenda));
  markLive(track, () => track.setNow(now()));
  return card;
}
function showIntro(ui) {
  const evening = periodAt(now()) === 'evening',
    p = evening ? 'evening' : 'morning';
  const content = element('section', 'day-intro');
  content.append(element('small', 'day-kicker', dayDate()), element('h3', '', evening ? 'Как вы к концу дня?' : 'Как вы сегодня?'));
  function continueToDay() {
    startDay(p);
    clearMorningRequest();
    showPanel(ui, 'brief');
  }
  content.append(picker(p,continueToDay),action('Пропустить и открыть сводку','ow-day-link',continueToDay));
  const review = element('section','day-journal-review welcome-journal');
  const reminder = readDailyNote(workingDate());
  if (reminder.trim()) review.append(element('h4','','Из ежедневника на сегодня'),element('p','morning-note',reminder));
  review.append(dayWorklog(evening ? 'сегодня' : 'вчера'));
  content.append(review);
  ui.modal({
    title: 'Мой день',
    content
  });
}
export function openDay(ui, initialMinute = null) {
  if (morningRequested() || !started() || initialMinute === null && periodAt(now()) === 'evening' && eveningPending()) {
    showIntro(ui);
    return;
  }
  showPanel(ui, initialMinute === null ? 'brief' : 'schedule', initialMinute);
}
function showPanel(ui, initialTab, initialMinute = null) {
  const content = element('div', 'ow-day-dialog day-panel');
  const nav = element('div', 'day-views');
  nav.setAttribute('role', 'group');
  nav.setAttribute('aria-label', 'Разделы дня');
  const body = element('section', 'day-tab-content');
  const toolbar = element('div','day-period-bar');
  let tab = initialTab === 'schedule' ? 'brief' : initialTab;
  const display = element('div','pixel-clock');
  toolbar.append(nav,markLive(display,()=>{
    const minute = now();
    const offset = tab === 'previous' ? -1 : tab === 'next' ? 1 : 0;
    updateClock(display,clock(minute),isActualTime()?'idle':stateAt(minute).pose,relativeDate(offset),offset === 0);
  }));
  content.append(toolbar,body);
  function switchTo(next, minute = null) {
    tab = next === 'schedule' ? 'brief' : next;
    display.dayUpdate();
    for (const input of nav.querySelectorAll('input')) input.checked = input.value === tab;
    if (tab === 'brief') {
      const evening = periodAt(now()) === 'evening' && next !== 'schedule';
      const overview = brief(ui,minute);
      const tasks = overview.querySelector('.brief-today');
      if (evening) tasks.after(eveningReview(switchTo));
      body.replaceChildren(overview);
    } else body.replaceChildren(adjacentDay(tab,ui));
    if (content.isConnected) content.closest('.surface-body').scrollTop = 0;
  }
  for (const [id, text] of [['previous','Вчера'],['brief','Сегодня'],['next','Завтра']]) {
    const label = element('label','day-segment');
    const input = element('input');
    input.type = 'radio';
    input.name = 'day-period';
    input.value = id;
    input.addEventListener('change', () => switchTo(id));
    label.append(input, element('span','',text));
    nav.append(label);
  }
  switchTo(tab, initialMinute);
  ui.modal({
    title: 'Мой день',
    content
  });
}
function activity(iconName, title, copy, fn) {
  const b = action('', 'brief-activity ow-unified-row', fn),
    words = element('span', 'brief-words ow-row-copy');
  words.append(element('strong', 'ow-row-title', title), element('small', 'ow-row-meta', copy));
  b.append(icon(iconName), words);
  return b;
}
function brief(ui, initialMinute) {
  const root = element('div','day-brief day-overview');
  const calendar = schedule(ui);
  const today = element('section','brief-today');
  const back = ()=>showPanel(ui,'brief');
  today.append(element('h4','','Мои задачи'));
  root.append(calendar.strip,calendar,today);
  if (isActualTime()) {
    today.append(element('p','overview-empty','В этом режиме задачи из трекера ещё не подключены.'));
  } else {
    const role = currentRole();
    const list = element('div','work-list');
    for (const [symbol,title,source,target,id] of profiles[role].today) {
      list.append(activity(symbol,title,source,()=>{
        if (target === 'meeting') calendar.showMinute(id);
        else if (target === 'evidence' || target === 'builds') openEvidence(target === 'builds' ? 'dev' : role,ui,back);
        else openRecords(target,ui,id,back);
      }));
    }
    today.append(list);
  }
  appendExtras(root,'brief',ui,back);
  if (initialMinute != null) requestAnimationFrame(()=>{
    if (!root.isConnected) return;
    if (initialMinute.event === conference) {
      calendar.querySelector(initialMinute.edit ? '.all-day-wrap .event-comment-button' : '.all-day-label')?.click();
    } else if (initialMinute.event) {
      calendar.showMinute(initialMinute.event,true,true);
    } else calendar.showMinute(initialMinute);
  });
  return root;
}
function schedule(ui, tab = 'brief') {
  const today = tab === 'brief';
  const root = element('section','overview-schedule');
  const all = today ? [...liveEvents()] : isActualTime() ? [] : adjacentCalendars[tab];
  const [start,end] = today ? dayBounds() : [Math.min(540,all[0]?.start ?? 540),Math.max(1080,all.at(-1)?.end ?? 1080)];
  if (today && all.length && start < all[0].start) {
    all.unshift({start,end:all[0].start,name:'Свободное окно',kind:'free',pose:'idle',note:'До первого события календарь свободен.'});
  }
  const agenda = element('div','ow-day-event-list');
  const top = element('div','overview-schedule-head');
  top.append(element('h4','','Расписание'));
  const track = timeline({expanded:true,events:all,start,end,now:today ? now() : start,
    showCurrent:today,onPreview:minute=>highlight(minute),onLeave:()=>highlight(null)});
  let full = false;
  let chosen = null;
  const more = action('','ow-day-link overview-more',()=>{
    full = !full;
    if (!full) chosen = null;
    draw();
  });
  root.strip = element('div','day-time-strip');
  root.strip.append(track);
  root.append(top);
  if (!all.length) root.append(element('p','overview-empty','В календаре пока нет событий.'));
  if (today && !isActualTime()) root.append(allDayEntry(true,ui));
  root.append(agenda,more);
  const entries = all.map((event,index)=>{
    const line = element('div','schedule-entry');
    const button = action('','ow-day-event ow-unified-row',()=>{
      chosen = chosen === event ? null : event;
      draw();
    });
    const words = element('span','entry-copy ow-row-copy');
    const meta = element('span','ow-row-meta');
    const interval = element('time','',clock(event.start)+'–'+clock(event.end));
    meta.append(interval);
    if (event.summary) meta.append(document.createTextNode(' · '+event.summary));
    words.append(element('span','ow-row-title',event.name),meta);
    button.append(activityGlyph(event,button),words);
    const detail = element('div','entry-detail');
    const links = element('div','entry-actions');
    detail.id = 'event-detail-'+tab+'-'+index;
    button.setAttribute('aria-controls',detail.id);
    detail.append(element('p','',event.note),element('p','event-meta',activityInfo(event).label));
    if (event.people) detail.append(element('p','event-meta',event.people));
    if (event.organizer) {
      const conflicts = all.filter(other=>other !== event && other.organizer && other.start < event.end && other.end > event.start);
      for (const other of conflicts) detail.append(element('p','event-meta','Одновременно: '+other.name+' · '+clock(Math.max(event.start,other.start))+'–'+clock(Math.min(event.end,other.end))));
      links.append(materialsLink(event));
    }
    if (!isActualTime() && event.name === 'Дейли команды' && tab !== 'next') {
      const profile = profiles[currentRole()];
      detail.append(element('h5','','Сводка агента'),element('p','',profile.yesterday.join('. ').replace(/\.\./g,'.')));
    }
    if (links.childElementCount) detail.append(links);
    detail.append(commentField(event,tab));
    bindRowPreview(button,track,event);
    const head = element('div','event-row-head');
    const comment = commentButton(event,tab,()=>{
      chosen = event;
      draw();
      detail.querySelector('textarea').focus();
    });
    head.append(button,comment);
    line.append(head,detail);
    agenda.append(line);
    return {event,line,button,detail};
  });
  function highlight(minute) {
    for (const {event,button} of entries) button.classList.toggle('timeline-preview',minute !== null && event.start <= minute && event.end > minute);
  }
  function draw() {
    const remaining = today ? all.filter(event=>event.end>now()) : all;
    const short = remaining.length ? remaining.slice(0,4) : all.slice(-4);
    for (const {event,line,button,detail} of entries) {
      line.hidden = !full && !short.includes(event);
      detail.hidden = chosen !== event;
      button.setAttribute('aria-expanded',String(!detail.hidden));
    }
    more.hidden = all.length <= short.length;
    more.textContent = full ? 'Свернуть расписание' : 'Все события · '+all.length;
    more.setAttribute('aria-expanded',String(full));
    highlight(null);
  }
  function showMinute(minute, expand = true, edit = false) {
    const entry = entries.find(({event})=>event===minute || event.start===minute) || entries.find(({event})=>event.start<=minute && minute<event.end);
    if (!entry) return;
    if (entry.line.hidden) full = true;
    chosen = expand ? entry.event : null;
    draw();
    (edit ? entry.detail.querySelector('textarea') : entry.button).focus({preventScroll:true});
    entry.line.scrollIntoView({block:'nearest'});
  }
  root.showMinute = showMinute;
  if (!today) {
    draw();
    return root;
  }
  let previousMinute;
  return markLive(root,()=>{
    const minute = now();
    if (minute !== previousMinute) {
      previousMinute = minute;
      track.setNow(minute);
      draw();
    }
  });
}
function dayResult(title, detail) {
  const row = element('div','day-result');
  row.append(icon('task'),element('h5','',title),element('p','',detail));
  return row;
}
function adjacentDay(tab,ui) {
  const previous = tab === 'previous';
  const date = relativeDate(previous ? -1 : 1);
  const role = currentRole();
  const profile = profiles[role];
  const actual = isActualTime();
  const root = element('div','day-brief day-overview adjacent-overview');
  const calendar = schedule(ui,tab);
  const summary = element('section','brief-today');
  summary.append(element('h4','',previous ? 'Что завершено вчера' : 'Мои задачи на завтра'));
  const list = element('div','adjacent-items work-list');
  summary.append(list);
  root.append(calendar.strip,calendar,summary);
  const back = ()=>showPanel(ui,tab);
  const saved = recordFor(date);
  if (previous) {
    const completed = Object.entries(saved.results?.[role] || {}).filter(([,done])=>done);
    for (const [title] of completed) list.append(dayResult(title,'Завершено'));
    if (!completed.length) {
      if (actual || saved.closed || saved.results?.[role]) list.append(element('p','overview-empty','Завершённых дел не отмечено.'));
      else list.append(dayResult(...profile.yesterday));
    }
  } else if (actual) {
    list.append(element('p','overview-empty','Планы из трекера пока не подключены.'));
  } else {
    const draft = entryDraft(role);
    list.append(activity('meet','Заморозка релизной ветки','16:00 · Подготовить материалы к выпуску',()=>calendar.showMinute(960)));
    for (const [symbol,title,source,target,id] of profile.today) {
      if (draft.done[title] || target === 'meeting') continue;
      list.append(activity(symbol,title,source+' · Перенесено с сегодняшнего дня',()=>{
        if (target === 'evidence' || target === 'builds') openEvidence(target === 'builds' ? 'dev' : role,ui,back);
        else openRecords(target,ui,id,back);
      }));
    }
  }
  if (previous) {
    const review = element('section','day-journal-review');
    review.append(dayWorklog('вчера'));
    root.append(review);
  }
  appendExtras(root,tab,ui,back);
  return root;
}
function workLogInputs(minutes, onChange, title) {
  const block = element('section','worklog');
  const header = element('header','worklog-header');
  const total = element('output','worklog-total');
  const fields = element('table','worklog-fields');
  fields.setAttribute('aria-label',title);
  const headings = fields.createTHead().insertRow();
  for (const text of ['Задача','Название','Трудозатраты, ч']) {
    const cell = element('th','',text);
    cell.scope = 'col';
    headings.append(cell);
  }
  const rows = fields.createTBody();
  header.append(element('h4','',title));
  const footer = fields.createTFoot().insertRow().insertCell();
  footer.colSpan = 3;
  footer.append(total);
  const hours = new Intl.NumberFormat('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});
  block.append(header,element('p','worklog-source','Укажите время только для задач, над которыми вы работали.'),fields);
  const sum = () => Object.values(minutes).reduce((acc,value)=>acc+value,0);
  function refreshTotal() {
    total.value = 'Всего '+hours.format(sum()/60)+' часов';
  }
  for (const task of openWorkItems()) {
    const row = rows.insertRow();
    const key = element('th','worklog-key',task.key);
    key.scope = 'row';
    const name = element('td','worklog-name');
    name.title = task.name;
    name.append(element('span','worklog-name-text',task.name));
    const duration = element('td','worklog-time');
    const input = element('input','worklog-input');
    input.type = 'text';
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    input.setAttribute('aria-label','Часы и минуты через запятую по задаче '+task.key+' · '+task.name);
    input.placeholder = '0,00';
    input.value = minutes[task.key] ? workDuration(minutes[task.key]) : '';
    input.addEventListener('input',()=>{
      const raw = input.value.trim();
      const parts = /^(\d{1,2})(?:,([0-5]\d))?$/.exec(raw);
      const value = parts ? Number(parts[1]) * 60 + Number(parts[2] || 0) : 0;
      const valid = raw === '' || Boolean(parts) && value <= 1440;
      input.setCustomValidity(valid ? '' : 'Введите часы и минуты через запятую, например 1,30. Максимум — 24,00.');
      input.setAttribute('aria-invalid',String(!valid));
      if (valid) {
        minutes[task.key] = value;
        onChange(minutes);
        refreshTotal();
      }
    });
    input.addEventListener('blur', () => {
      if (input.value.trim() && input.validity.valid) input.value = workDuration(minutes[task.key]);
    });
    duration.append(input);
    row.append(key,name,duration);
  }
  refreshTotal();
  return block;
}
function dayWorklog(period) {
  const date = relativeDate(period === 'сегодня' ? 0 : -1);
  const logs = element('div','yesterday-logs');
  function renderLogs() {
    logs.replaceChildren();
    const saved = Object.entries(recordFor(date).minutes || {}).filter(([,amount])=>amount>0);
    if (saved.length) {
      logs.append(element('h4','','Списано за '+period));
      const items = openWorkItems();
      for (const [key,amount] of saved) {
        const name = items.find(task=>task.key===key)?.name;
        logs.append(element('p','',[key,name,workDuration(amount)+' (ч,мин)'].filter(Boolean).join(' · ')));
      }
      return;
    }
    const form = element('form');
    const minutes = {...recordFor(date).draft?.minutes};
    const submit = element('button','flow-primary','Списать время');
    submit.type = 'submit';
    const update = ()=>{submit.disabled = !Object.values(minutes).some(amount=>amount>0)};
    form.className = 'worklog-form';
    form.append(workLogInputs(minutes,update,'Списание времени за '+period),submit);
    update();
    form.onsubmit = e=>{
      e.preventDefault();
      if (submit.disabled) return;
      saveLoggedMinutes(date,minutes);
      renderLogs();
    };
    logs.append(form);
  }
  renderLogs();
  return logs;
}
function eveningReview(switchTo) {
  const role = currentRole();
  const draft = entryDraft(role);
  const planned = isActualTime() ? [] : profiles[role].today;
  const root = element('form','flow-summary day-journal-review worklog-form');
  root.append(element('h3','','Итоги дня'),element('p','',messageForMood('evening')));
  if (recordFor().closed) {
    const saved = recordFor();
    const completed = planned.filter(([,title])=>saved.results?.[role]?.[title]).length;
    if (planned.length) root.append(element('strong','flow-result','Выполнено '+completed+' из '+planned.length+' дел'));
  }
  if (planned.length) {
    const results = element('fieldset','worklog-plan');
    results.append(element('legend','','Какие дела из «Моих задач» вы завершили?'));
    for (const [,title,source] of planned) {
      const row = element('label','worklog-plan-row');
      const box = element('input');
      box.type = 'checkbox';
      box.checked = Boolean(draft.done[title]);
      box.onchange = ()=>{
        draft.done[title] = box.checked;
        saveDraft(role,{done:draft.done});
      };
      const words = element('span','worklog-task');
      words.append(element('span','ow-row-title',title),element('small','ow-row-meta',source));
      row.append(box,words);
      results.append(row);
    }
    root.append(results);
  }
  const reminder = element('label','worklog-reminder');
  const note = element('textarea');
  note.value = draft.note;
  note.placeholder = 'С чего начать завтра?';
  note.setAttribute('aria-label','Заметка на завтра');
  note.oninput = ()=>{
    draft.note = note.value;
    saveDailyNote(relativeDate(1),note.value);
  };
  reminder.append(element('strong','','Заметка на завтра'),note);
  const submit = element('button','flow-primary','Сохранить итоги дня');
  submit.type = 'submit';
  root.append(reminder,submit);
  root.onsubmit = e=>{
    e.preventDefault();
    closeDay(role,{...draft,score:moodValue('evening')});
    switchTo('next');
  };
  return root;
}
