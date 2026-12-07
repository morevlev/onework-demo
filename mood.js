import {workingDate, dayBounds, isActualTime} from './demo-clock.js';
import { action, element } from './catalog.js';

const journalKey = 'onework.day.checkins.v1';
const bands = [
  ['low', 'Тяжело', '#ee8282'],
  ['tired', 'Устало', '#f9cccc'],
  ['calm', 'Спокойно', '#ffffff'],
  ['good', 'Хорошо', '#eddf9f'],
  ['great', 'Отлично', '#ffe28c']
];
const tones = bands.map(([, , color]) => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)));
const validScore = n => Number.isInteger(n) && n >= 0 && n <= 100;
const band = value => bands[Math.round(value / 25)];
let cache = {};
function journal() {
  try {
    const value = JSON.parse(localStorage.getItem(journalKey) || '{}');
    if (value && typeof value === 'object' && !Array.isArray(value)) cache = value;
  } catch {}
  return cache;
}
export const recordFor = (date = workingDate()) => journal()[date] || {};
function write(patch, notify = true, date = workingDate()) {
  const values = journal();
  values[date] = { ...values[date], ...patch };
  try { localStorage.setItem(journalKey, JSON.stringify(values)); } catch {}
  if (notify) document.dispatchEvent(new Event('onework-mood'));
}
function score(entry) {
  if (validScore(entry)) return entry;
  const i = bands.findIndex(choice => choice[0] === entry);
  return i < 0 ? null : i * 25;
}
export const moodValue = (period, date = workingDate()) => score(recordFor(date)[period]);
export const started = () => recordFor().started === true;
export const eveningPending = () => !recordFor().closed && !recordFor().eveningSeen;
export const periodAt = minute => minute >= (isActualTime() ? dayBounds()[0]+480 : 1020) ? 'evening' : 'morning';
export function startDay(period) {
  write({ started: true, ...(period === 'evening' ? { eveningSeen: true } : {}) });
}
export function moodFor(period) {
  const n = moodValue(period);
  return n === null ? undefined : band(n);
}
export function saveMark(period, value) {
  if (validScore(value)) write({ [period]: value, started: true });
}
export function entryDraft(role) {
  const entry = recordFor();
  return {
    done: { ...entry.results?.[role], ...entry.draft?.done?.[role] },
    minutes: { ...entry.minutes, ...entry.draft?.minutes },
    note: readDailyNote(relativeDate(1))
  };
}
export function saveDraft(role, values) {
  const previous = recordFor().draft || {};
  const draft = { ...previous };
  if (values.done) draft.done = { ...previous.done, [role]: { ...previous.done?.[role], ...values.done } };
  if (values.minutes) draft.minutes = { ...previous.minutes, ...values.minutes };
  if (values.note !== undefined) draft.note = values.note;
  write({ draft }, false);
}
export function closeDay(role, values) {
  const prior = recordFor();
  const done = { ...prior.results, [role]: { ...values.done } };
  const remaining = { ...prior.draft?.done };
  delete remaining[role];
  write({
    evening: values.score, started: true, closed: true, eveningSeen: true,
    results: done, note: values.note.trim(), draft: { ...prior.draft, done: remaining }
  });
}
export function workDuration(minutes) {
  return Math.floor(minutes / 60) + ',' + String(minutes % 60).padStart(2, '0');
}
export function saveLoggedMinutes(date, minutes) {
  write({minutes:Object.fromEntries(Object.entries(minutes).filter(([,n])=>Number.isInteger(n) && n>0 && n<=1440))},false,date);
}
export function logsForTicket(key) {
  return Object.entries(journal())
    .filter(([,record])=>record.minutes?.[key]>0)
    .sort(([a],[b])=>b.localeCompare(a))
    .map(([date,record])=>({date,minutes:record.minutes[key]}));
}
export function readDailyNote(date) {
  const prior = new Date(date+'T12:00:00Z');
  prior.setUTCDate(prior.getUTCDate()-1);
  const old = recordFor(prior.toISOString().slice(0,10));
  return recordFor(date).dailyNote ?? old.draft?.note ?? old.note ?? '';
}
export function saveDailyNote(date, text) {
  write({dailyNote:text}, false, date);
}

function paintFace(host, value) {
  const fraction = Math.min(value, 99.9999) / 25;
  const i = Math.floor(fraction), blend = fraction - i;
  const rgb = tones[i].map((c, channel) => Math.round(c + (tones[i + 1][channel] - c) * blend));
  const skew = (value - 50) / 50;
  const y = 29 - 3 * skew, curve = 29 + 11 * skew;
  host.innerHTML = '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="rgb(' +
    rgb.join(',') + ')" stroke="#332f37" stroke-width="1.25"/><path d="M14 22q-5 6-1 7 4 0 1-7Z" fill="#466a90" opacity="' +
    Math.max(0, -skew) + '"/><g stroke="#332f37" stroke-linecap="round"><path d="M16.8 18.5v1.5M31.2 18.5v1.5" stroke-width="3.4"/><path d="M15 ' +
    y + ' Q24 ' + curve + ' 33 ' + y + '" stroke-width="2.9"/></g></svg>';
}
export function face(choice) {
  const value = typeof choice === 'number' ? choice : Math.max(0, bands.findIndex(b => b[0] === choice?.[0])) * 25;
  const host = element('span', 'mood-face');
  host.setAttribute('aria-hidden', 'true');
  paintFace(host, value);
  return host;
}
export function moodSlider(period) {
  const wrap = element('div', 'flow-mood-scale');
  const value = moodValue(period) ?? 50;
  const visual = element('span','mood-face');
  visual.setAttribute('aria-hidden','true');
  visual.innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round">' +
    '<path d="M7 18 Q11 11 15 17 M33 17 Q37 11 41 18" stroke-width="2.7"/>' +
    '<path class="mood-mouth" stroke-width="3"/></svg>';
  const mouth = visual.querySelector('.mood-mouth');
  const reply = element('p', 'flow-mood-reply');
  const responses = phrases[period].map(text => element('span','',text));
  reply.append(...responses);
  const input = element('input', 'flow-mood-slider');
  input.type = 'range'; input.min = '0'; input.max = '100'; input.step = '1'; input.value = value;
  input.setAttribute('aria-label', period === 'morning' ? 'Настроение утром' : 'Настроение вечером');
  function preview() {
    const n = input.valueAsNumber;
    const expression = (n - 50) / 50;
    const corner = 32 - 4 * expression;
    mouth.setAttribute('d', 'M10 '+corner+' Q24 '+(32 + 13 * expression)+' 38 '+corner);
    responses.forEach((response,index) => {
      response.style.visibility = index === Math.round(n / 25) ? 'visible' : 'hidden';
    });
    input.setAttribute('aria-valuetext', band(n)[1] + ', ' + n + ' из 100');
  }
  input.addEventListener('input', preview);
  wrap.append(reply, visual, input); preview();
  return { node: wrap, value: () => input.valueAsNumber };
}
// Kept for callers that open the standalone morning check-in.
export function picker(period, select) {
  const slider = moodSlider(period);
  slider.node.append(action('Сохранить отметку', 'flow-primary', () => {
    saveMark(period, slider.value()); select();
  }));
  return slider.node;
}
const phrases = {
  morning: ['Если сегодня тяжело, начните с одного небольшого дела.', 'Можно начать с уже знакомой задачи.', 'Давайте посмотрим, какое дело поместится до первой встречи.', 'Есть силы? Выберите одно дело, которое давно хотелось закончить.', 'Горы подождут. Для начала — один открытый тикет.'],
  evening: ['Можно оставить себе одну заметку и закрыть ноутбук.', 'На сегодня достаточно. Запишите, с чего будет легче начать завтра.', 'Можно на минуту задержаться на том, что получилось.', 'Что сегодня порадовало? Оставьте пару слов себе на завтра.', 'Хочется запомнить такой день. Запишите, что особенно удалось.']
};
export function messageForMood(period) {
  const value = moodValue(period);
  return value === null ? '' : phrases[period][Math.round(value / 25)];
}

export function relativeDate(delta, base = workingDate()) {
  const day = new Date((base) + 'T12:00:00Z');
  day.setUTCDate(day.getUTCDate() + delta);
  return day.toISOString().slice(0, 10);
}
export function weeklyMood(endDate = workingDate()) {
  const card = element('section', 'mood-week');
  card.append(element('h5', '', 'Моё настроение'));
  const stored = journal();
  const marks = [];
  const daily = [];
  for (let offset = -6; offset <= 0; offset++) {
    const entry = stored[relativeDate(offset, endDate)] || {};
    const values = [score(entry.morning), score(entry.evening)].filter(value => value !== null);
    marks.push(...values);
    daily.push(values.length ? values.reduce((a,b) => a+b, 0) / values.length : null);
  }
  const demo = daily.every(value => value === null);
  const series = demo ? [42, 59, 81, 64, 38, 53, 72] : daily;
  const samples = demo ? series : marks;
  const average = samples.reduce((sum,value) => sum + value, 0) / samples.length;
  const summary = element('div','mood-week-summary');
  const visual = face(average);
  summary.append(visual,element('strong','',band(average)[1]));
  const chart = element('div','mood-week-chart');
  const graph = document.createElementNS('http://www.w3.org/2000/svg','svg');
  graph.setAttribute('class','mood-trend');
  graph.setAttribute('viewBox','0 0 210 66');
  graph.setAttribute('preserveAspectRatio','none');
  graph.setAttribute('role','img');
  graph.setAttribute('aria-label',(demo ? 'Пример. ' : '') + series.map((value,i) =>
    relativeDate(i-6,endDate) + ': ' + (value === null ? 'нет отметки' : Math.round(value) + ' из 100')).join('. '));
  function path(d,cls) {
    const node = document.createElementNS(graph.namespaceURI,'path');
    node.setAttribute('class',cls);
    node.setAttribute('d',d);
    graph.append(node);
  }
  path('M4 33 H206','mood-midline');
  let run = [];
  function drawRun() {
    if (!run.length) return;
    let d = 'M'+run[0].join(' ');
    for (let i=1;i<run.length;i++) {
      const [x,y] = run[i];
      const [prevX,prevY] = run[i-1];
      const mid = (x+prevX)/2;
      d += ' C'+mid+' '+prevY+' '+mid+' '+y+' '+x+' '+y;
    }
    const [lastX,lastY] = run[run.length-1];
    if (run.length>1) {
      path(d+' V64 H'+run[0][0]+' Z','mood-area');
      path(d,'mood-curve');
    }
    const dot = document.createElementNS(graph.namespaceURI,'circle');
    dot.setAttribute('cx',lastX);
    dot.setAttribute('cy',lastY);
    dot.setAttribute('r',3);
    graph.append(dot);
    run = [];
  }
  series.forEach((value,i) => {
    if (value === null) drawRun();
    else run.push([4+i*202/6,61-value*.56]);
  });
  drawRun();
  const axis = element('div','mood-week-dates');
  const dateFormat = new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',timeZone:'UTC'});
  for (const offset of [-6,0]) axis.append(element('small','',dateFormat.format(new Date(relativeDate(offset,endDate)))));
  chart.append(graph,axis);
  const body = element('div','mood-week-body');
  body.append(summary,chart);
  card.append(element('small','',demo ? 'Пример недели · своих отметок пока нет' : 'Среднее за 7 дней'),body);
  return card;
}
