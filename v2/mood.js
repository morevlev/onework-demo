import {workingDate, dayBounds, isActualTime} from './demo-clock.js';
import { action, element } from './catalog.js';

const journalKey = 'onework.day.checkins.v1';
const bands = [
  ['low', 'Тяжело', '#b6c5db'],
  ['tired', 'Устало', '#c3d0dc'],
  ['calm', 'Спокойно', '#d7dbc9'],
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
  const minutes = Object.fromEntries(Object.entries(values.minutes).filter(([, n]) => Number.isInteger(n) && n >= 0 && n <= 1440));
  const remaining = { ...prior.draft?.done };
  delete remaining[role];
  write({
    evening: values.score, started: true, closed: true, eveningSeen: true,
    results: done, minutes, note: values.note.trim(), draft: { done: remaining }
  });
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
    rgb.join(',') + ')"/><g stroke="#332f37" stroke-linecap="round"><path d="M16.8 18.5v1.5M31.2 18.5v1.5" stroke-width="3.4"/><path d="M15 ' +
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
  const visual = face(value);
  const name = element('strong', 'flow-mood-value', band(value)[1]);
  const reply = element('p', 'flow-mood-reply');
  const input = element('input', 'flow-mood-slider');
  input.type = 'range'; input.min = '0'; input.max = '100'; input.step = '1'; input.value = value;
  input.setAttribute('aria-label', period === 'morning' ? 'Настроение утром' : 'Настроение вечером');
  function preview() {
    const n = input.valueAsNumber;
    paintFace(visual, n);
    name.textContent = band(n)[1];
    reply.textContent = phrases[period][Math.round(n / 25)];
    input.setAttribute('aria-valuetext', name.textContent + ', ' + n + ' из 100');
  }
  input.addEventListener('input', preview);
  const ends = element('div', 'flow-scale-ends');
  ends.append(element('span', '', 'Тяжело'), element('span', '', 'Отлично'));
  wrap.append(reply, visual, name, input, ends); preview();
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
const dayLabel = date => new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'));
const series = [
  ['morning', 'Утро'], ['evening', 'Вечер'], ['median', 'Медиана пары']
];
// Synthetic readings are drawn only after choosing the demonstration source.
function exampleScore(index, phase) {
  return Math.round(53 + 18 * Math.sin((index + phase) / 3.3) + 12 * Math.cos((index - phase) / 5.4) + phase);
}
const svgNS = 'http://www.w3.org/2000/svg';
function shape(tag, attrs) {
  const node = document.createElementNS(svgNS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}
export function historyChart(endDate=relativeDate(0)) {
  const root = element('section', 'flow-history');
  const title = element('div', 'flow-history-head');
  const titleText = element('div');
  titleText.append(element('h4', '', 'Моё настроение'));
  const period = element('select', 'flow-select');
  period.setAttribute('aria-label', 'Период графика');
  for (const [count, text] of [[7, 'Неделя'], [30, 'Месяц'], [90, 'Три месяца']]) {
    const opt = element('option', '', text); opt.value = count; period.append(opt);
  }
  const settings = element('details', 'history-options');
  const summary = element('summary', '', 'Настройки графика');
  const options = element('div', 'history-options-content');
  settings.append(summary, options);
  title.append(titleText);
  const sources = element('div', 'flow-source');
  const legend = element('div', 'flow-chart-legend');
  const body = element('div', 'flow-chart-body');
  const chosen = new Set(series.map(([key]) => key));
  let demo = false;
  let readout;
  function draw() {
    const count = Number(period.value);
    const rows = [];
    const stored = journal();
    for (let i = 0; i < count; i++) {
      const date = relativeDate(i - count + 1,endDate);
      const entry = stored[date] || {};
      const morning = demo ? exampleScore(i - count, 1) : score(entry.morning);
      const evening = demo ? exampleScore(i - count, 7) : score(entry.evening);
      rows.push({ date, morning, evening, median: morning === null || evening === null ? null : (morning + evening) / 2 });
    }
    for (const btn of sources.children) btn.setAttribute('aria-pressed', String(btn.dataset.source === (demo ? 'demo' : 'personal')));
    for (const btn of legend.children) btn.setAttribute('aria-pressed', String(chosen.has(btn.dataset.series)));
    body.replaceChildren();
    const range = period.selectedOptions[0].textContent;
    titleText.setAttribute('data-range', (demo ? 'Демоданные · ' : '') + range);
    if (!rows.some(row => series.some(([s]) => row[s] !== null))) {
      body.append(element('p', 'flow-empty', 'Здесь появится ваша первая отметка.')); return;
    }
    const chart = element('div', 'flow-chart');
    const plot = shape('svg', { viewBox: '0 0 640 112', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    const x = index => 8 + 624 * index / (count - 1), y = n => 102 - n * .92;
    for (const level of [0, 50, 100]) plot.append(shape('line', { x1: 8, x2: 632, y1: y(level), y2: y(level), class: 'flow-grid-line' }));
    for (const [key] of series) {
      if (!chosen.has(key)) continue;
      let path = '', connected = false;
      rows.forEach((row, i) => {
        if (row[key] === null) { connected = false; return; }
        path += (connected ? 'L' : 'M') + x(i) + ' ' + y(row[key]) + ' ';
        connected = true;
      });
      plot.append(shape('path', { d: path, class: 'flow-series ' + key }));
      rows.forEach((row, i) => {
        if (row[key] !== null && (!demo || count <= 7)) plot.append(shape('circle', { cx: x(i), cy: y(row[key]), r: key === 'median' ? 3 : 4, class: 'flow-dot ' + key }));
      });
    }
    const yLabels = element('div','flow-y-labels');
    yLabels.append(element('span','','100'),element('span','','50'),element('span','','0'));
    chart.append(yLabels,plot);
    const axis = element('div','flow-chart-axis');
    axis.append(element('span','',dayLabel(rows[0].date)),element('span','',dayLabel(rows.at(-1).date)));
    readout = element('p','flow-chart-readout');
    const cursor = element('input','flow-chart-cursor');
    cursor.type='range';cursor.min='0';cursor.max=String(count-1);cursor.value=String(count-1);cursor.setAttribute('aria-label','Дата на графике настроения');
    function inspect(index) {
      const row=rows[index];
      const summary=series.filter(([key])=>chosen.has(key)&&row[key]!==null).map(([key,label])=>label.toLowerCase()+' '+row[key]).join(' · ');
      readout.textContent=dayLabel(row.date)+' · '+(summary||'Отметок нет');
      cursor.value=String(index);cursor.setAttribute('aria-valuetext',readout.textContent);
    }
    cursor.addEventListener('input',()=>inspect(Number(cursor.value)));
    cursor.addEventListener('pointermove',e=>{
      if(e.pointerType==='touch')return;
      const r=cursor.getBoundingClientRect();
      inspect(Math.max(0,Math.min(count-1,Math.round((e.clientX-r.left)/r.width*(count-1)))));
    });
    chart.append(cursor); inspect(count-1);body.append(chart,axis,readout);
  }
  for(const [source,text] of [['personal','Мои отметки'],['demo','Демоданные']]){
    const btn=action(text,'flow-choice',()=>{demo=source==='demo';draw()});
    btn.dataset.source=source;sources.append(btn);
  }
  for(const [key,label] of series){
    const btn=action(label,'flow-series-toggle',()=>{
      if(chosen.has(key)){if(chosen.size===1)return;chosen.delete(key)}else chosen.add(key);
      draw();
    });btn.dataset.series=key;legend.append(btn);
  }
  period.addEventListener('change',draw);
  options.append(period, sources);
  root.append(title, body, legend, settings);
  draw();
  return root;
}
