import { START, END, DEFAULT_TIME, scenarios, clock } from './schedule.js';
import { element, action } from './catalog.js';
const key = 'onework.demo.minute.v2';
function initialTime() {
  try {
    const raw = sessionStorage.getItem(key);
    const n = raw === null ? NaN : Number(raw);
    if (Number.isInteger(n) && n >= 0 && n <= 1439) return n;
  } catch {}
  return DEFAULT_TIME;
}
const dayKey = 'onework.first-use.';
const deviceTime = () => {
  const date = new Date();
  return {date: [date.getFullYear(), date.getMonth()+1, date.getDate()].map(n=>String(n).padStart(2,'0')).join('-'), minute:date.getHours()*60+date.getMinutes()};
};
let actual = false, firstUse, actualDate, poll;
function recordPresence() {
  if(document.hidden)return;
  const time = deviceTime(), key = dayKey+time.date;
  if(actualDate!==time.date) {
    actualDate=time.date; firstUse=time.minute;
    try {
      const saved=localStorage.getItem(key);
      if(saved!==null && /^\d+$/.test(saved) && Number(saved)<1440) firstUse=Math.min(Number(saved),time.minute);
      localStorage.setItem(key,String(firstUse));
    } catch {}
  }
}
function updateActual() {
  const time=deviceTime();
  if(document.hidden || actualDate!==time.date)return;
  setTime(time.minute);
}
export const isActualTime = () => actual;
export const workingDate = () => deviceTime().date;
const repeatKey = 'onework.v2.morning-request';
export function morningRequested() {
  try {return !actual && sessionStorage.getItem(repeatKey) === workingDate()} catch {return false}
}
export function clearMorningRequest() {
  try {sessionStorage.removeItem(repeatKey)} catch {}
}
function chooseTime(value) {
  useDemo();
  setTime(value);
  clearMorningRequest();
  if (value <= START) {
    try {sessionStorage.setItem(repeatKey,workingDate())} catch {}
    document.dispatchEvent(new Event('onework-start-selected'));
  }
}
export function dayBounds() {
  if(actual) return [firstUse ?? minute, Math.min(1440, Math.max((firstUse ?? minute)+540,minute+1))];
  return [Math.min(START,minute),Math.max(END,minute>END?minute+1:END)];
}
let minute = initialTime(),
  timer,
  panel;
export const now = () => minute;
export function setTime(next) {
  if (!Number.isFinite(next)) return;
  const previous = minute;
  minute = Math.max(0, Math.min(1439, Math.round(next)));
  if (minute >= END && timer) pause();
  if (previous === minute) return;
  try {
    if (!actual) sessionStorage.setItem(key, String(minute));
  } catch {}
  document.querySelectorAll('.demo-clock time').forEach(t => t.textContent = clock(minute));
  document.dispatchEvent(new CustomEvent('onework-time', {
    detail: minute
  }));
}
function jump(direction) {
  const times = scenarios.map(([value]) => value);
  setTime(direction > 0 ? times.find(n => n > minute) ?? END : times.findLast(n => n < minute) ?? START);
}
function pause() {
  clearInterval(timer);
  timer = undefined;
}
export function clockButton() {
  const b = action('', 'demo-clock', event => {
    event.stopPropagation();
    openClock(b);
  });
  b.setAttribute('aria-label', 'Время показа');
  b.title = 'Время показа · Alt + Shift + T';
  const glyph=element('span','day-system-icon');
  glyph.style.setProperty('--icon','url(assets/tabler/clock.svg)');
  glyph.setAttribute('aria-hidden','true');
  b.append(glyph);
  b.append(element('time', '', clock(minute)));
  return b;
}
function openClock(origin) {
  if (panel?.open) return;
  const layer = document.createElement('dialog');
  panel = layer;
  layer.className = 'demo-panel';
  layer.setAttribute('aria-label', 'Время показа');
  const head = element('div', 'demo-panel-head');
  head.append(element('strong', '', 'Время показа'), action('×', 'demo-x', () => layer.close()));
  head.lastChild.setAttribute('aria-label', 'Закрыть время показа');
  const exact = element('input', 'demo-exact');
  exact.type = 'time';

  exact.setAttribute('aria-label', 'Точное время');
  const set = action('Применить', 'chip', () => {
    if (!exact.value || !exact.reportValidity()) return;
    const [h, m] = exact.value.split(':').map(Number);
    chooseTime(h * 60 + m);
    layer.close();
  });
  exact.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      set.click();
    }
  });
  const row = element('div', 'demo-clock-row');
  row.append(exact, set);
  const choices = element('div', 'demo-scenarios');
  for (const [t, label] of scenarios) {
    const b = action('', '', () => {
      chooseTime(t);
      layer.close();
    });
    b.append(element('time', '', clock(t)), element('span', '', label));
    b.dataset.minute = t;
    choices.append(b);
  }
  const play = action('', 'demo-play', () => {
    if(actual)useDemo();
    if (timer) pause();else {
      if (minute >= END) setTime(START);
      timer = setInterval(() => setTime(minute + 1), 3500);
    }
    layer.close();
  });
  const restart = action('Повторить знакомство', 'demo-restart', () => {
    useDemo();
    setTime(START);
    layer.close();
    document.dispatchEvent(new Event('onework-intro'));
  });
  const desc = element('small', 'demo-keys', 'Alt + Shift + ← / →  ·  предыдущая / следующая сцена');
  const update = () => {
    if (document.activeElement !== exact) exact.value = clock(minute);
    play.textContent = timer ? 'Приостановить ход времени' : '▶  Автоход · 1 мин за 3,5 с';
    choices.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.minute) === minute)));
  };
  const live = action(actual ? 'Вернуться к демонстрации' : 'Использовать местное время', 'chip', () => {
    if(actual) {useDemo();setTime(initialTime())}
    else {
      pause();
      actual=true;
      try{sessionStorage.setItem('onework.clock.actual','on')}catch{}
      recordPresence();
      updateActual();
      poll=setInterval(updateActual,1000);
    }
    document.dispatchEvent(new Event('onework-clock-mode'));
    layer.close();
  });
  layer.append(head, live, row, choices, play, restart, desc);
  document.body.append(layer);
  document.addEventListener('onework-time', update);
  update();
  layer.showModal();
  layer.querySelector('.demo-x').focus({
    preventScroll: true
  });
  layer.addEventListener('close', () => {
    document.removeEventListener('onework-time', update);
    layer.remove();
    if (panel !== layer) return;
    panel = null;
    if (origin?.isConnected && !document.querySelector('dialog[open] [data-initial-focus]:focus')) origin.focus({
      preventScroll: true
    });
  }, {
    once: true
  });
  layer.addEventListener('click', e => {
    if (e.target !== layer) return;
    const r = layer.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) layer.close();
  });
}
function useDemo() {
  const wasActual=actual;
  actual=false;
  clearInterval(poll);
  pause();
  if(wasActual) {
    try{sessionStorage.removeItem('onework.clock.actual')}catch{}
    document.dispatchEvent(new Event('onework-clock-mode'));
  }
}
export function initDemoClock() {
  function onPresence() {
    recordPresence();
    if(actual)updateActual();
  }
  recordPresence();
  for(const type of ['pointerdown','keydown','visibilitychange'])document.addEventListener(type,onPresence);
  window.addEventListener('focus',onPresence);
  try{actual=sessionStorage.getItem('onework.clock.actual')==='on'}catch{}
  if(actual){updateActual();poll=setInterval(updateActual,1000)}
  document.addEventListener('keydown', e => {
    if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey) return;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyT'].includes(e.code)) return;
    e.preventDefault();
    if (e.code === 'KeyT') {
      if (panel?.open) panel.close();else openClock(document.activeElement);
      return;
    }
    useDemo();
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') jump(e.code === 'ArrowRight' ? 1 : -1);else setTime(minute + (e.code === 'ArrowUp' ? 1 : -1));
  });
}
