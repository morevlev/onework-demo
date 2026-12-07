import {updateClock} from './pixel-clock.js';
import {relativeDate, recordFor, entryDraft, saveDraft, closeDay, moodValue, historyChart} from './mood.js';
import {openWorkItems} from './catalog.js';
import {profiles,currentRole,roleHeadline,roleSummary,openEvidence} from './role-brief.js';
import { action, element, openRecords } from './catalog.js';
import { activityInfo, clock, events, stateAt, conference, adjacentCalendars } from './schedule.js';
import { now, dayBounds, isActualTime, workingDate } from './demo-clock.js';
import { started, startDay, eveningPending, periodAt, picker, messageForMood } from './mood.js';
import { createTimeline, toneOf, materialsLink } from './timeline.js';
import { createCompanion } from './companion.js';
const DRAFT_KEY = 'onework.my-day.standup-draft.v1';
const PET_KEY = 'onework.day.companion.v2';
let enabled = false,
  dock;
try {
  enabled = localStorage.getItem(PET_KEY) === 'on';
} catch {}
function markup(tag, cls, html = '') {
  const n = element(tag, cls);
  n.innerHTML = html;
  return n;
}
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
function setCharacter(node, s) {
  const signature = [s.pose, s.urgent || false, s.pose === 'alarm' ? now() : '', s.pose === 'alarm' ? s.event?.start : ''].join(',');
  if (node.dataset.poseKey === signature) return;
  node.dataset.poseKey = signature;
  node.replaceChildren(createCompanion(s.pose, {
    urgent: s.urgent === true,
    minute: now(),
    meetingMinute: s.event?.start
  }));
}
function togglePet(ui) {
  enabled = !enabled;
  try {
    localStorage.setItem(PET_KEY, enabled ? 'on' : 'off');
  } catch {}
  syncCompanion(ui);
  refresh();
}
export function petControl(ui, compact = false) {
  const b = action('', 'day-pet-toggle' + (compact ? ' is-compact' : ''), ev => {
    ev.stopPropagation();
    togglePet(ui);
  });
  b.append(icon('pet'), element('span', 'pet-control-label'));
  return markLive(b, () => {
    const label = enabled ? 'Скрыть Полю' : 'Позвать Полю';
    b.title = label;
    b.setAttribute('aria-label', label);
    b.setAttribute('aria-pressed', String(enabled));
    b.lastElementChild.textContent = label;
  });
}
function syncCompanion(ui) {
  document.documentElement.dataset.companion = enabled ? 'on' : 'off';
  if (!enabled) {
    dock?.remove();
    dock = null;
    return;
  }
  if (dock?.isConnected) return;
  dock = element('aside', 'ow-day-dock');
  dock.setAttribute('aria-label', 'Поля · помощник');
  const caption = element('div', 'ow-day-dock-caption'),
    name = element('small', '', 'Поля'),
    line = element('strong');
  caption.append(name, line);
  const hide = action('×', 'dock-hide', () => {
    togglePet(ui);
    document.querySelector('.day-pet-toggle')?.focus();
  });
  hide.setAttribute('aria-label', 'Скрыть Полю');
  hide.title = 'Скрыть Полю';
  const pet = action('', 'ow-day-dock-face', () => {
    if (stateAt(now()).type === 'alarm' && stateAt(now()).event.start === 630) openNotebook(ui, () => {ui.close(); dock?.querySelector('.ow-day-dock-face')?.focus({preventScroll:true});});else openDay(ui, now());
  });
  dock.append(pet, caption, hide);
  document.body.append(dock);
  markLive(dock, () => {
    const s = (isActualTime() ? {pose:'idle', title:'Свободное окно'} : stateAt(now()));
    setCharacter(pet, s);
    line.textContent = s.type === 'alarm' ? s.event.name + ' через ' + s.value + ' мин' : s.title;
    pet.setAttribute('aria-label', s.type === 'alarm' && s.event.start === 630 ? 'Открыть блокнот к дейли' : 'Открыть расписание');
    pet.title = pet.getAttribute('aria-label');
  });
}
export function initDay(ui) {
  syncCompanion(ui);
  document.addEventListener('onework-intro', () => showIntro(ui));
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
    .format(new Date((workingDate() || '2026-11-24')+'T12:00:00Z'));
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
function allDayEntry(expanded) {
  const box = element(expanded ? 'details' : 'div','day-all-day');
  const label = element(expanded ? 'summary' : 'span','all-day-label');
  label.append(element('strong','',conference.name),element('small','','Весь день'));
  box.append(label);
  if (expanded) box.append(element('p','',conference.note));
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
  const {icon,label} = activityInfo(event);
  const anchor = element('span','activity-glyph');
  anchor.setAttribute('role','img');
  anchor.setAttribute('aria-label',label);
  const tip = element('span','activity-tooltip',label);
  tip.popover = 'manual';
  tip.setAttribute('aria-hidden','true');
  anchor.append(systemIcon(icon),tip);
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
        const state = current ? 'Сейчас' : event.start === future[0]?.start ? 'Далее' : '';
        const interval = clock(event.start) + '–' + clock(event.end);
        const button = action('', 'ow-day-agenda-row', () => track.openAt(current ? now() : event.start));
        button.dataset.tone = toneOf(event);
        button.dataset.current = String(current);
        button.setAttribute('aria-label',[state, interval, event.name, activityInfo(event).label].filter(Boolean).join(' · '));
        const words = element('span','agenda-copy');
        words.append(element('span','agenda-name',event.name), element('time','',interval));
        button.append(activityGlyph(event,button), words, element('small','agenda-state',state));
        bindRowPreview(button,track,event);
        return {event,button};
      });
      agenda.replaceChildren(...rows.map(row => row.button));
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
  if (!isActualTime()) card.append(allDayEntry(false));
  card.append(markLive(agenda,updateAgenda));
  markLive(track, () => track.setNow(now()));
  if (size === 'l') {
    const footer = action('','ow-day-inline-notebook',()=>openNotebook(ui,()=>ui.close()));
    footer.append(element('span','','Подготовиться к дейли'),systemIcon('notebook'));
    card.append(footer);
  }
  return card;
}
function showIntro(ui) {
  const evening = periodAt(now()) === 'evening',
    p = evening ? 'evening' : 'morning';
  const content = element('section', 'day-intro');
  content.append(element('small', 'day-kicker', dayDate()), element('h3', '', evening ? 'Как вы к концу дня?' : 'Как вы сегодня?'));
  content.append(picker(p, () => {startDay(p);showPanel(ui, 'brief')}), action('Пропустить и открыть сводку', 'ow-day-link', () => {
    startDay(p);
    showPanel(ui, 'brief');
  }));
  ui.modal({
    title: 'Мой день',
    content
  });
}
export function openDay(ui, initialMinute = null) {
  if (!started() || initialMinute === null && periodAt(now()) === 'evening' && eveningPending()) {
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
  const display = element('time','pixel-clock');
  toolbar.append(nav,markLive(display,()=>{
    const minute = now();
    updateClock(display,clock(minute),isActualTime()?'idle':stateAt(minute).pose,workingDate() || '2026-11-24');
  }));
  content.append(toolbar,body);
  let tab = initialTab;
  function switchTo(next, minute = null) {
    tab = next === 'schedule' ? 'brief' : next;
    for (const input of nav.querySelectorAll('input')) input.checked = input.value === tab;
    if (tab === 'brief') {
      const evening = periodAt(now()) === 'evening' && next !== 'schedule';
      body.replaceChildren(evening ? eveningReview(switchTo) : brief(ui, minute));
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
// Demo estimates in the same order as each role’s three work items.
const workEstimates = {
  design:[[false,60],[true,20],[false,45]],
  dev:[[true,60],[false,30],[true,15]],
  analyst:[[true,45],[false,60],[false,15]],
  product:[[true,15],[false,45],[false,30]],
  lead:[[true,30],[true,45],[false,25]],
  qa:[[true,45],[false,60],[false,25]]
};
function brief(ui, initialMinute) {
  const root = element('div','day-brief day-overview');
  const calendar = schedule(ui);
  const today = element('section','brief-today');
  today.append(element('h4','','Сегодня в работе'));
  root.append(calendar, today);
  if (isActualTime()) {
    today.append(element('p','overview-empty','В этом режиме задачи из трекера ещё не подключены.'));
  } else {
    const role = currentRole();
    const profile = profiles[role];
    const back = () => showPanel(ui,'brief');
    const items = profile.today.map(([symbol,title,source,target,id],index)=>{
      const [urgent,minutes] = workEstimates[role][index];
      return {symbol,title,source,target,id,urgent,minutes};
    });
    const list = element('div','work-list');
    const metrics = element('div','work-sort');
    metrics.setAttribute('role','group');
    metrics.setAttribute('aria-label','Сортировка дел');
    const orders = [
      ['Срочные',items.filter(item=>item.urgent).length,(a,b)=>b.urgent-a.urgent,'Сначала срочные'],
      ['Объём',items.reduce((sum,item)=>sum+item.minutes,0)+' мин',(a,b)=>b.minutes-a.minutes,'Сначала самые объёмные'],
      ['По времени',items.filter(item=>item.target==='meeting').length,(a,b)=>(a.target==='meeting'?a.id:Infinity)-(b.target==='meeting'?b.id:Infinity),'Сначала дела с назначенным временем']
    ];
    function sortWork(order) {
      for (const [index,button] of Array.from(metrics.children).entries()) {
        button.setAttribute('aria-pressed',String(index===order));
      }
      list.replaceChildren(...[...items].sort(orders[order][2]).map(item=>{
        const {symbol,title,source,target,id,urgent,minutes} = item;
        return activity(symbol,title,[source,minutes+' мин',urgent?'Срочно':''].filter(Boolean).join(' · '),()=>{
          if (target === 'meeting') calendar.showMinute(id);
          else if (target === 'evidence' || target === 'builds') openEvidence(target === 'builds' ? 'dev' : role,ui,back);
          else openRecords(target,ui,id,back);
        });
      }));
    }
    orders.forEach(([label,value,,description],index)=>{
      const button = action('', 'ow-day-link',()=>sortWork(index));
      button.title = description;
      button.append(element('strong','',String(value)),element('span','',label));
      metrics.append(button);
    });
    today.append(metrics,list);
    sortWork(0);
    const useful = element('section','brief-useful');
    const previous = element('section','brief-previous');
    previous.append(element('small','day-kicker','Блокнот · вчерашнее дейли'),
      element('h4','',profile.yesterday[0]),element('p','',profile.yesterday[1]),
      action('Открыть блокнот к дейли','ow-day-link',()=>openNotebook(ui,back)));
    useful.append(element('h4','overview-heading','Может быть полезно'),roleSummary(role,ui,back),previous);
    root.append(useful);
  }
  if (initialMinute !== null) requestAnimationFrame(()=>{
    if (root.isConnected) calendar.showMinute(initialMinute);
  });
  return root;
}
function schedule(ui, tab = 'brief') {
  const today = tab === 'brief';
  const root = element('section','overview-schedule');
  const all = today ? [...liveEvents()] : isActualTime() ? [] : adjacentCalendars[tab];
  if (!all.length) {
    root.append(element('h4','','Расписание'),element('p','event-meta','В календаре пока нет событий.'));
    return root;
  }
  const [start,end] = today ? dayBounds() : [all[0].start,all.at(-1).end];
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
  root.append(top,track);
  if (today && !isActualTime()) root.append(allDayEntry(true));
  root.append(agenda,more);
  const entries = all.map(event=>{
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
    detail.id = 'event-detail-'+tab+'-'+event.start;
    button.setAttribute('aria-controls',detail.id);
    detail.append(element('p','',event.note),element('p','event-meta',activityInfo(event).label));
    if (event.people) detail.append(element('p','event-meta',event.people));
    if (event.organizer) {
      const conflicts = all.filter(other=>other !== event && other.organizer && other.start < event.end && other.end > event.start);
      for (const other of conflicts) detail.append(element('p','event-meta','Одновременно: '+other.name+' · '+clock(Math.max(event.start,other.start))+'–'+clock(Math.min(event.end,other.end))));
      links.append(materialsLink(event));
    }
    if (today && !isActualTime() && event.start === 630) links.append(action('Блокнот к дейли','ow-day-link',()=>openNotebook(ui,()=>showPanel(ui,'schedule',event.start))));
    if (links.childElementCount) detail.append(links);
    bindRowPreview(button,track,event);
    line.append(button,detail);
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
  function showMinute(minute, expand = true) {
    const entry = entries.find(({event})=>event.start===minute) || entries.find(({event})=>event.start<=minute && minute<event.end);
    if (!entry) return;
    if (entry.line.hidden) full = true;
    chosen = expand ? entry.event : null;
    draw();
    entry.button.focus({preventScroll:true});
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
function adjacentDay(tab,ui) {
  const previous = tab === 'previous';
  const date = relativeDate(previous ? -1 : 1);
  const role = currentRole();
  const profile = profiles[role];
  const actual = isActualTime();
  const root = element('div','day-brief day-overview adjacent-overview');
  const calendar = schedule(ui,tab);
  const stamp = element('time','adjacent-date',new Intl.DateTimeFormat('ru-RU',{
    weekday:'short',day:'numeric',month:'long',timeZone:'UTC'
  }).format(new Date(date+'T12:00:00Z')));
  stamp.dateTime = date;
  const heading = calendar.querySelector('h4');
  heading.append(stamp);
  const summary = element('section','brief-today');
  summary.append(element('h4','',previous ? 'Итоги рабочего дня' : 'Подготовка к завтрашнему дню'));
  const list = element('div','adjacent-items');
  summary.append(list);
  const extra = element('section','brief-useful');
  root.append(calendar,summary,extra);
  if (previous) {
    if (actual) {
      const completed = Object.values(recordFor(date).results || {}).flatMap(Object.values).filter(Boolean).length;
      list.append(element('p','overview-empty',completed ? 'Выполнено дел · '+completed : 'Итогов за предыдущий день пока нет.'));
    } else {
      list.append(element('h5','',profile.yesterday[0]),element('p','',profile.yesterday[1]),
        action('Открыть блокнот к дейли','ow-day-link',()=>openNotebook(ui,()=>showPanel(ui,'previous'))));
    }
    extra.append(historyChart());
  } else {
    const draft = entryDraft(role);
    if (actual) list.append(element('p','overview-empty','Планы из трекера пока не подключены.'));
    else {
      list.append(activity('meet','Заморозка релизной ветки','16:00 · Проверить готовность материалов к выпуску «Оплата 2.8»',()=>calendar.showMinute(960)));
      for (const [symbol,title,source] of profile.today) {
        if (draft.done[title]) continue;
        const row = element('div','adjacent-task');
        const copy = element('span','adjacent-task-copy');
        copy.append(element('span','',title),element('small','',source.split(' · ')[0]+' · Осталось с сегодняшнего дня'));
        row.append(icon(symbol),copy);
        list.append(row);
      }
    }
    const note = element('div','brief-previous');
    note.append(element('p','',draft.note || 'Вечером здесь появится ваша заметка.'));
    extra.append(element('h4','overview-heading','Напоминание себе'),note);
  }
  return root;
}
function eveningReview(switchTo) {
  const role=currentRole(), draft=entryDraft(role), root=element('form','flow-summary');
  root.append(element('small','day-kicker',dayDate()),element('h3','','Как прошёл день'),element('p','',messageForMood('evening')),element('h4','','Что удалось из запланированного?'));
  if(recordFor().closed){
    const saved=recordFor();
    const completed=Object.values(saved.results?.[role]||{}).filter(Boolean).length;
    const minutes=Object.values(saved.minutes||{}).reduce((sum,n)=>sum+n,0);
    if(!isActualTime()) root.prepend(element('strong','flow-result','Выполнено '+completed+' из '+profiles[role].today.length+' дел · списано '+minutes+' мин'));
  }
  for(const [,title] of isActualTime() ? [] : profiles[role].today){
    const label=element('label','flow-line'), box=element('input');box.type='checkbox';box.checked=Boolean(draft.done[title]);
    box.onchange=()=>{draft.done[title]=box.checked;saveDraft(role,{done:draft.done})};label.append(box,title);root.append(label);
  }
  const details=element('details','flow-logs');details.append(element('summary','','Списать время на открытые задачи'));
  for(const task of isActualTime() ? [] : openWorkItems()){
    const row=element('label','flow-line'), input=element('input');
    input.type='number';input.min='0';input.max='1440';input.step='1';input.placeholder='0';input.value=draft.minutes[task.key]||'';
    input.oninput=()=>{if(input.validity.valid){draft.minutes[task.key]=Number(input.value);saveDraft(role,{minutes:draft.minutes})}};
    row.append(element('span','',task.key+' · '+task.name),input,'мин');details.append(row);
  }
  const note=element('textarea');note.value=draft.note;note.placeholder='С чего начать завтра?';note.setAttribute('aria-label','Заметка на завтра');
  note.oninput=()=>{draft.note=note.value;saveDraft(role,{note:draft.note})};
  const submit=element('button','flow-primary','Сохранить итоги дня');submit.type='submit';
  if(!isActualTime()) root.append(details);
  root.append(element('h4','','Заметка на завтра'),note,submit,historyChart());
  root.onsubmit=e=>{e.preventDefault();closeDay(role,{...draft,score:moodValue('evening')});switchTo('next')};
  return root;
}
const INITIAL_DRAFT = 'Вчера мы с Леной согласовали текст экрана ожидания оплаты. Остался вопрос к разработке — через сколько секунд предлагать повтор. Сегодня уточню это у Ильи и внесу в спецификацию.';
function savedDraft(key,initial) {
  try {
    return localStorage.getItem(key) ?? initial;
  } catch {
    return initial;
  }
}
export function openNotebook(ui, onBack = () => openDay(ui)) {
  const content = markup('div', 'ow-day-dialog ow-day-book');
  const context = markup('div', 'ow-day-toolbar', '<span>Сегодня в 10:30 · Дейли команды</span>');
  const items = [['Вчера обещал', 'Сверить с Леной, что увидит покупатель, пока банк обрабатывает платёж.', 'Итог вчерашнего дейли · 10:30'], ['Что получилось', 'Вы обновили экран ожидания. Лена согласовала текст на ревью.', 'Макет оплаты · версия 12, 14:10 · Комментарий Лены, 15:40'], ['Открытый вопрос', 'Через сколько секунд предлагать повтор платежа?', 'PAY-241 · комментарий разработчика, 16:05']];
  const role=currentRole(),profile=profiles[role];
  const entries=role==='design'?items:[
    ['Вчерашний итог',profile.yesterday[0],profile.yesterday[1]],
    ['Что известно сейчас',roleHeadline(),profile.source],
    ['Ближайший шаг',profile.today[0][1],profile.today[0][2]]
  ];
  const key=role==='design'?DRAFT_KEY:DRAFT_KEY+'.'+role;
  const initial=role==='design'?INITIAL_DRAFT:profile.yesterday[0]+'. '+roleHeadline()+'. Сегодня — '+profile.today[0][1].toLocaleLowerCase('ru')+'.';
  const notes = markup('div', 'ow-day-notes');
  entries.forEach(([title, body, source]) => {
    notes.append(markup('section', 'ow-day-note', '<h3>' + title + '</h3><p>' + body + '</p><small>' + source + '</small>'));
  });
  const label = markup('label', 'ow-day-draft-label');
  label.htmlFor = 'ow-day-draft';
  label.textContent = 'Что скажу на дейли';
  const draft = document.createElement('textarea');
  draft.id = label.htmlFor;
  draft.className = 'ow-day-draft';
  draft.rows = 2;
  draft.placeholder = 'Добавьте тезис для команды';
  draft.value = savedDraft(key,initial);
  const status = markup('small', 'ow-day-save-status');
  status.setAttribute('role', 'status');
  status.textContent = '';
  draft.addEventListener('input', () => {
    try {
      localStorage.setItem(key, draft.value);
      status.textContent = 'Изменения сохранены';
    } catch {
      status.textContent = 'Не удалось сохранить. Скопируйте текст перед закрытием.';
    }
  });
  const back = action('Назад', 'back', onBack);
  context.prepend(back);
  const field = element('div', 'ow-day-draft-field');
  field.append(label, draft, status);
  content.append(context, notes, field);
  ui.modal({
    title: 'Блокнот к дейли',
    content
  });
}
