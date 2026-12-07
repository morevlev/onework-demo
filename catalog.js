import {logsForTicket, workDuration} from './mood.js';
export function element(tag, cls, label) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (label !== undefined) node.textContent = label;
  return node;
}
export function action(label, cls, handler) {
  const node = element('button', cls, label);
  node.type = 'button';
  node.addEventListener('click', handler);
  return node;
}
const tasks = [['407', 'Получение согласия на участие в исследовании', 'В работе'], ['416', 'Экран ожидания платежа · пустое состояние', 'В работе'], ['423', 'Обработка ошибки повторного входа', 'Ожидает'], ['435', 'Перемещение исследований в корзину', 'В работе'], ['438', 'Сценарий оплаты для демо команды', 'Готово'], ['446', 'Индексация документов в поиске', 'Готово'], ['452', 'Комментарии к прототипу после ревью', 'Готово'], ['463', 'Вариант оплаты по ссылке', 'Ожидает'], ['464', 'Доступность полей формы', 'В работе'], ['469', 'Подготовка спецификации для передачи', 'Готово'], ['470', 'Обновление набора иллюстраций', 'Готово'], ['472', 'Состояние ввода кода подтверждения', 'Ожидает'], ['481', 'Описание сценариев возврата', 'В работе'], ['484', 'Тексты ошибок на экране платежа', 'Готово'], ['486', 'Оповещение об изменении реквизитов', 'В работе'], ['487', 'Сводка первого этапа исследования', 'Готово']].map(([id, name, status], index) => ({
  key: 'SDSENG-' + id,
  name,
  status,
  owner: ['Лев', 'Лена Воронова', 'Илья Крылов'][index % 3]
}));
const reviews = [['7347', 'Проверить доступность репозитория перед удалением', 'Лена Воронова', 'VCS-1132', 5], ['7354', 'Уточнить контракт повторного входа', 'Илья Крылов', 'VCS-13041', 19], ['7359', 'Обновить политику повторных запросов Redis', 'Олег Серов', 'VCS-1137', 22], ['7362', 'Добавить события для экрана оплаты', 'Анна Белова', 'VCS-1140', 2], ['7368', 'Исправить пустое состояние на демо-стенде', 'Лена Воронова', 'VCS-1148', 3]].map(([id, name, owner, branch, comments]) => ({
  key: 'VCS-' + id,
  name,
  owner,
  branch,
  comments,
  status: comments > 10 ? 'Есть вопросы' : 'Ожидает ревью'
}));
const issueArtwork = {task:'circle-check',story:'bookmark',priority:'chevrons-up'};
function issueIcon(key) {
  const span = element('span', 'record-icon day-system-icon ' + key);
  span.style.setProperty('--icon','url(assets/tabler/'+issueArtwork[key]+'.svg)');
  span.setAttribute('aria-hidden','true');
  return span;
}
function statusMarker(status) {
  const tones = {'В работе':'progress','Готово':'done','Ожидает':'wait'};
  return element('span','record-status '+tones[status],status);
}
function recordRow(item, kind, onOpen) {
  const node = onOpen ? action('', 'record', () => onOpen(item)) : element('div', 'record');
  node.title = item.name;
  if (kind === 'jira') {
    node.append(issueIcon(Number(item.key.slice(-1)) % 2 ? 'task' : 'story'), issueIcon('priority'), element('span', 'record-key', item.key), element('span', 'record-name', item.name), statusMarker(item.status));
  } else {
    node.classList.add('review-row');
    const avatar = element('span', 'initial', item.owner.split(' ').map(word => word[0]).join(''));
    const copy = element('span', 'review-copy');
    const meta = element('small');
    meta.append(element('span', 'branch', 'feature/' + item.branch), ' → ', element('span', 'branch', 'develop'), '　·　' + item.comments + ' комм.');
    copy.append(element('strong', '', item.key + ' · ' + item.name), meta);
    node.append(avatar, copy);
  }
  return node;
}
const recordDefs = {
  jira: {
    title: 'Мои задачи',
    items: tasks
  },
  reviews: {
    title: 'BitBucket: ожидает ревью',
    items: reviews
  }
};
export function openWorkItems() {
  return tasks.filter(item => item.status !== 'Готово');
}
export function renderRecords(kind) {
  const list = element('div', 'record-list');
  for (const item of recordDefs[kind].items) list.append(recordRow(item, kind));
  return list;
}
export function openRecords(kind, ui, initialKey, returnToBrief) {
  const {
    items,
    title
  } = recordDefs[kind];
  let selected = 'Все';
  function showList(returnKey) {
    const content = element('div'),
      filters = element('div', 'filters'),
      list = element('div', 'detail-list');
    const values = ['Все', ...new Set(items.map(item => item.status))];
    function refresh() {
      for (const btn of filters.children) btn.setAttribute('aria-pressed', String(btn.textContent === selected));
      list.replaceChildren(...items.filter(item => selected === 'Все' || item.status === selected).map(item => {
        const row = recordRow(item, kind, details);
        row.dataset.key = item.key;
        return row;
      }));
    }
    for (const value of values) filters.append(action(value, 'chip', () => {
      selected = value;
      refresh();
    }));
    content.append(filters, list);
    refresh();
    ui.modal({
      title,
      onBack: returnToBrief,
      content
    });
    if (returnKey) list.querySelector('[data-key="' + returnKey + '"]')?.focus();
  }
  function details(item, returnAction = () => showList(item.key)) {
    const content = element('div', 'record-detail');
    const list = element('dl');
    const info = {
      'Статус': item.status,
      'Ответственный': item.owner
    };
    if (kind === 'reviews') {
      info['Исходная ветка'] = 'feature/' + item.branch;
      info['Целевая ветка'] = 'develop';
      info['Комментарии'] = String(item.comments);
    } else {
      info['Проект'] = 'Платежи · клиентский опыт';
      for (const log of logsForTicket(item.key)) {
        const date = new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(log.date+'T12:00:00Z'));
        info['Списано · '+date] = workDuration(log.minutes)+' (ч,мин)';
      }
    }
    for (const [label, value] of Object.entries(info)) {
      const field = element('dd');
      field.append(kind === 'jira' && label === 'Статус' ? statusMarker(value) : value);
      list.append(element('dt','',label),field);
      if (kind === 'jira' && label === 'Статус') {
        const priority = element('dd','issue-detail-priority');
        priority.append(issueIcon('priority'),'Высокий');
        list.append(element('dt','','Приоритет'),priority);
      }
    }
    content.append(element('h3', '', item.name), list);
    ui.modal({
      title: item.key,
      onBack: returnAction,
      content
    });
  }
  const initial=items.find(item=>item.key===initialKey);
  if(initial)details(initial,returnToBrief || undefined);else showList();
}
const metricData = {
  lt: {
    title: 'LT по целям', name: 'Медианное время от постановки цели до результата',
    unit: 'дн.', ticks: [0, 4, 8],
    weekly: [5.2, 6.8, 5.7, 5.1, 4.1, 6.3, 6.1],
    monthly: [6.9, 6.3, 6.5, 5.7, 5.1, 5.4, 5.2]
  },
  product: {
    title: 'Ключевая метрика продукта', name: 'Доля успешных оплат',
    unit: '%', ticks: [90, 95, 100],
    weekly: [94.2, 94.8, 94.6, 95.1, 95.6, 95.4, 96.2],
    monthly: [92.3, 93.2, 93.7, 94.6, 94.2, 95.3, 96.2]
  },
  goal: {
    title: 'Цель: улучшить интерфейс', name: 'Пользователи обновлённого экрана оплаты',
    unit: 'тыс.', ticks: [0, 150, 300], target: 270,
    weekly: [158, 162, 164, 168, 172, 177.5, 180],
    monthly: [140, 149, 151, 158, 164, 172, 180]
  }
};
const shortNumber = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
const periods = { weekly: 'Неделя', monthly: 'Месяц' };
const chosenPeriod = new Map();

function observations(key, period) {
  const weekly = period === 'weekly';
  const days = weekly ? [16, 17, 18, 19, 20, 21, 22] :
    key === 'goal' ? [1, 6, 11, 16, 18, 20, 22] : [1, 5, 10, 15, 20, 25, 31];
  const month = weekly || key === 'goal' ? 'ноя' : 'окт';
  return metricData[key][period].map((value, i) => ({
    day: days[i], date: days[i] + ' ' + month, value,
    x: 100 * (days[i] - days[0]) / (days.at(-1) - days[0])
  }));
}

function goalProgress() {
  const data = metricData.goal;
  const fact = data.weekly.at(-1);
  const maximum = data.ticks.at(-1);
  const pct = Math.round(100 * fact / data.target);
  const view = element('div', 'ow-metric ow-goal');
  const summary = element('div', 'ow-goal-summary');
  const number = element('strong', 'ow-metric-number');
  number.append(shortNumber.format(fact), element('span', '', 'тыс.'));
  summary.append(number, element('span', 'ow-goal-deadline', 'До 30 ноября'));
  const caption = element('div', 'ow-goal-caption');
  const people = element('span', '', 'Пользователи');
  people.append(element('span', 'ow-goal-screen', ' экрана оплаты'));
  caption.append(people, element('span', 'ow-goal-completion', pct + '% плана'));
  const bullet = element('div', 'ow-bullet');
  bullet.setAttribute('role', 'img');
  bullet.setAttribute('aria-label', 'Факт ' + fact + ' тысяч пользователей, план ' + data.target + ' тысяч, выполнено ' + pct + '%');
  const track = element('div', 'ow-bullet-track');
  const bar = element('span', 'ow-bullet-value');
  bar.style.width = (100 * fact / maximum) + '%';
  const target = element('span', 'ow-bullet-target');
  target.style.left = (100 * data.target / maximum) + '%';
  track.append(bar, target);
  const axis = element('div', 'ow-bullet-axis');
  const targetLabel = element('span', 'ow-bullet-target-label', 'План ' + data.target + ' тыс.');
  targetLabel.style.left = target.style.left;
  axis.append(element('span', '', '0'), targetLabel, element('span', '', String(maximum)));
  bullet.append(track, axis);
  view.append(summary, caption, bullet);
  return view;
}

function changeMetricPeriod(key, period) {
  chosenPeriod.set(key, period);
  document.querySelectorAll('[data-metric-view="' + key + '"]').forEach(view =>
    view.dispatchEvent(new Event('metric-period'))
  );
}

function metricPeriodControl(key, detailed) {
  if (detailed) {
    const group = element('div', 'ow-period-group');
    group.setAttribute('aria-label', 'Период графика');
    group.setAttribute('role', 'group');
    for (const [value, label] of Object.entries(periods)) {
      const item = action(label, 'chip', () => changeMetricPeriod(key, value));
      item.dataset.period = value;
      group.append(item);
    }
    return group;
  }
  const select = element('select', 'ow-period-select');
  select.setAttribute('aria-label', 'Период графика «' + metricData[key].title + '»');
  for (const [value, label] of Object.entries(periods)) select.add(new Option(label, value));
  select.addEventListener('change', () => changeMetricPeriod(key, select.value));
  return select;
}

function linePlot(data, series, setReading, detailed) {
  const wrapper = element('div', 'ow-plot');
  const yAxis = element('div', 'ow-plot-y');
  const canvas = element('div', 'ow-plot-canvas');
  const xAxis = element('div', 'ow-plot-x');
  const low = data.ticks[0], high = data.ticks.at(-1);
  const percentY = value => 100 * (high - value) / (high - low);
  for (const tick of data.ticks) {
    const label = element('span', '', shortNumber.format(tick));
    const rule = element('i', 'ow-plot-rule');
    label.style.top = rule.style.top = percentY(tick) + '%';
    yAxis.append(label);
    canvas.append(rule);
  }

  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  const line = document.createElementNS(ns, 'polyline');
  line.setAttribute('points', series.map(point => point.x + ',' + percentY(point.value)).join(' '));
  line.setAttribute('vector-effect', 'non-scaling-stroke');
  svg.append(line);
  canvas.append(svg);
  const guide = element('i', 'ow-plot-guide');
  canvas.append(guide);
  const markers = [];
  for (const [i, point] of series.entries()) {
    const marker = element('i', 'ow-plot-point');
    marker.style.left = point.x + '%';
    marker.style.top = percentY(point.value) + '%';
    markers.push(marker);
    canvas.append(marker);
    const middle = Math.floor(series.length / 2);
    if (i === 0 || i === middle || i === series.length - 1 || detailed) {
      const tick = element('span', '', point.date);
      tick.style.left = point.x + '%';
      tick.className = i === 0 ? 'first' : i === series.length - 1 ? 'last' : i === middle ? 'middle' : 'extra';
      xAxis.append(tick);
    }
  }
  let active = series.length - 1;
  function inspect(i, interacting) {
    markers[active].classList.remove('selected');
    active = i;
    const point = series[i];
    markers[i].classList.add('selected');
    guide.hidden = !interacting;
    guide.style.left = point.x + '%';
    canvas.setAttribute('aria-valuenow', String(i + 1));
    canvas.setAttribute('aria-valuetext', point.date + ' · ' + shortNumber.format(point.value) + ' ' + data.unit);
    setReading(point);
  }
  function pick(event) {
    const box = canvas.getBoundingClientRect();
    const x = 100 * (event.clientX - box.left) / box.width;
    let nearest = 0;
    for (let i = 1; i < series.length; i++) {
      if (Math.abs(series[i].x - x) < Math.abs(series[nearest].x - x)) nearest = i;
    }
    inspect(nearest, true);
  }
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'slider');
  canvas.setAttribute('aria-label', data.name + ', значения по датам');
  canvas.setAttribute('aria-valuemin', '1');
  canvas.setAttribute('aria-valuemax', String(series.length));
  canvas.addEventListener('pointermove', pick);
  canvas.addEventListener('pointerdown', event => { canvas.focus({ preventScroll: true }); pick(event); });
  canvas.addEventListener('click', event => event.stopPropagation());
  canvas.addEventListener('pointerleave', () => {
    if (document.activeElement !== canvas) inspect(series.length - 1, false);
  });
  canvas.addEventListener('focus', () => inspect(active, true));
  canvas.addEventListener('blur', () => inspect(series.length - 1, false));
  canvas.addEventListener('keydown', event => {
    const indices = { ArrowLeft: active - 1, ArrowDown: active - 1, ArrowRight: active + 1,
      ArrowUp: active + 1, Home: 0, End: series.length - 1 };
    if (!(event.key in indices)) return;
    event.preventDefault();
    inspect(Math.max(0, Math.min(indices[event.key], series.length - 1)), true);
  });
  inspect(active, false);
  wrapper.append(yAxis, canvas, xAxis);
  return wrapper;
}

function metricHistory(key, detailed) {
  const data = metricData[key];
  const view = element('div', 'ow-metric ow-history' + (detailed ? ' ow-history--detail' : ''));
  view.dataset.metricView = key;
  const head = element('div', 'ow-history-head');
  const readout = element('div', 'ow-history-readout');
  const number = element('strong', 'ow-metric-number');
  const date = element('span', 'ow-metric-date');
  const control = metricPeriodControl(key, detailed);
  readout.append(number, date);
  head.append(readout, control);
  const plotSlot = element('div', 'ow-history-plot');
  view.append(head, plotSlot);
  if (detailed) view.prepend(element('p', 'ow-metric-caption', data.name));
  else if (key === 'product') readout.append(element('span', 'ow-metric-unit-label', 'успешных оплат'));

  function refresh() {
    const period = chosenPeriod.get(key) || 'weekly';
    if (detailed) {
      for (const item of control.children) item.setAttribute('aria-pressed', String(item.dataset.period === period));
    } else control.value = period;
    const points = observations(key, period);
    const plot = linePlot(data, points, point => {
      number.replaceChildren(shortNumber.format(point.value), element('span', '', data.unit));
      date.textContent = point.date;
    }, detailed);
    plotSlot.replaceChildren(plot);
  }
  view.addEventListener('metric-period', refresh);
  refresh();
  return view;
}

export function renderMetric(key) {
  return key === 'goal' ? goalProgress() : metricHistory(key, false);
}
export function openMetric(key, ui) {
  const content = element('div', 'ow-metric-dialog');
  if (key === 'goal') content.append(goalProgress());
  content.append(metricHistory(key, true));
  ui.modal({ title: metricData[key].title, content });
}
