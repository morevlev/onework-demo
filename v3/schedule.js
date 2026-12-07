export const START = 540;
export const END = 1080;
export const DEFAULT_TIME = 625;
export const DATE = '2026-11-24';
// This calendar entry has a date but no reserved time interval.
export const conference = {
  name: 'Инженерная конференция',
  note: 'Доклады идут весь день. Можно подключиться к отдельной сессии между встречами команды.'
};
export const roles = {
  focus: 'Фокус',
  listen: 'Слушаю',
  speak: 'Выступаю',
  prep: 'Подготовка',
  free: 'Окно'
};
export function activityInfo(event) {
  if (event.kind === 'speak' || event.kind === 'listen') {
    const host = event.organizer === 'self';
    const organizer = host ? 'Вы организуете встречу' : 'Вас пригласили' + (event.organizer ? ' · организатор: ' + event.organizer : '');
    const participation = event.kind === 'speak' ? 'вы выступаете' : 'вы слушаете';
    return {icon: host ? 'video' : event.kind === 'speak' ? 'microphone' : 'headphones', label: organizer + ' · ' + participation};
  }
  if (event.pose === 'lunch') return {icon:'coffee', label:'Перерыв на обед'};
  if (event.pose === 'break') return {icon:'clock', label:'Перерыв для разминки'};
  if (event.kind === 'prep') return {icon:'file-text', label:'Подготовка материалов к встрече'};
  if (event.kind === 'focus') return {icon:'device-laptop', label:'Время для сосредоточенной работы'};
  return {icon:'clock', label:'Свободное окно между делами'};
}
export function clock(minute) {
  return [Math.floor(minute / 60), minute % 60].map(n => String(n).padStart(2, '0')).join(':');
}
const primary = [{
  start: 540,
  kind: 'free',
  name: 'Начало дня',
  pose: 'idle',
  summary: 'До первой задачи',
  note: 'Первое дело в расписании — в 09:30.'
}, {
  start: 570,
  kind: 'focus',
  name: 'Сценарии оплаты',
  pose: 'focus',
  summary: 'Макет сценария оплаты',
  note: 'Вы запланировали час на макет. Следующая встреча начнётся в 10:30.'
}, {
  start: 630,
  kind: 'speak',
  name: 'Дейли команды',
  organizer: 'self',
  pose: 'speak',
  people: 'Лена, Илья, Олег',
  summary: 'Сверить экран ожидания с Леной',
  note: 'Обсуждаем результаты вчерашней работы, планы и открытые вопросы.'
}, {
  start: 645,
  kind: 'free',
  name: 'До обзора релиза',
  pose: 'idle',
  summary: '15 минут до обзора релиза',
  note: 'Следующая встреча в 11:00.'
}, {
  start: 660,
  kind: 'listen',
  name: 'Обзор релиза',
  organizer: 'Олег',
  pose: 'listen',
  people: 'Олег ведёт встречу',
  summary: 'Платежи обсудят в конце встречи',
  note: 'Платежи обсудят в конце обзора. Вы сами решаете, удобно ли до этого заняться параллельной задачей.'
}, {
  start: 705,
  kind: 'free',
  name: 'Между встречами',
  pose: 'idle',
  summary: 'Пауза перед обедом',
  note: 'Встреча закончилась. До обеденного окна есть четверть часа.'
}, {
  start: 720,
  kind: 'free',
  name: 'Обед',
  pose: 'lunch',
  summary: 'Час до следующего дела',
  note: 'Перерыв с 12:00 до 13:00.'
}, {
  start: 780,
  kind: 'focus',
  name: 'Итоговые экраны',
  pose: 'focus',
  summary: 'Правки после ревью команды',
  note: 'Полчаса на изменения в макете по комментариям команды.'
}, {
  start: 810,
  kind: 'prep',
  name: 'Подготовка к демо',
  pose: 'prep',
  people: 'Лена оставила вопрос после ревью',
  summary: 'Проверить пустое состояние оплаты',
  note: 'Лена просила показать пустое состояние оплаты. Есть полчаса, чтобы проверить этот экран и собрать материалы.'
}, {
  start: 840,
  end: 885,
  kind: 'speak',
  name: 'Демо оплаты',
  organizer: 'self',
  pose: 'speak',
  people: 'Лена и Илья',
  summary: 'Показать оплату и повторный вход',
  note: 'Вы показываете команде сценарий оплаты. В повестке — пустое состояние и повторный вход.'
}, {
  start: 900,
  kind: 'focus',
  name: 'Итоги демо',
  pose: 'focus',
  summary: 'Обновить спецификацию и макет',
  note: 'Час на изменения в спецификации и макете по итогам показа.'
}, {
  start: 960,
  kind: 'listen',
  name: 'Технический разбор',
  organizer: 'Илья',
  pose: 'listen',
  people: 'Илья ведёт встречу',
  summary: 'Повторный вход в оплату',
  note: 'Вы приглашены на обсуждение поведения экрана при повторном входе.'
}, {
  start: 990,
  kind: 'free',
  name: 'Свободное время',
  pose: 'idle',
  summary: 'Встреч на сегодня больше нет',
  note: 'До конца рабочего дня новых встреч в календаре нет.'
}];
const parallel = [{
  start: 680,
  end: 695,
  kind: 'speak',
  name: 'Согласование API',
  organizer: 'Илья',
  pose: 'speak',
  people: 'Илья и команда API',
  summary: 'Определить паузу до повторной оплаты',
  note: 'Команде API нужен ваш ответ о времени повторной оплаты. В это же время продолжается обзор релиза.'
}, {
  start: 685,
  end: 710,
  kind: 'listen',
  name: 'Планирование спринта',
  organizer: 'Лена',
  pose: 'listen',
  people: 'Лена и команда продукта',
  summary: 'Приоритеты следующего спринта',
  note: 'Вы приглашены на обсуждение задач команды.'
}, {
  start: 875,
  end: 900,
  kind: 'listen',
  name: 'Синхронизация QA',
  organizer: 'Анна',
  pose: 'listen',
  people: 'Анна и команда тестирования',
  summary: 'Результаты проверок сборки',
  note: 'Анна разбирает проверки для нового сценария оплаты. После окончания демо остаются ещё 15 минут обсуждения.'
}];
export const events = [...primary.map((event, i) => ({
  ...event,
  end: event.end ?? primary[i + 1]?.start ?? END
})), ...parallel.map(event => ({
  ...event,
  concurrent: true
}))].sort((a, b) => a.start - b.start);
export const meetings = events.filter(e => ['speak', 'listen'].includes(e.kind));
export const scenarios = [[540, 'Начало дня'], [570, 'Фокус'], [625, 'За 5 минут'], [629, 'За минуту'], [630, 'Дейли'], [665, 'Слушаю'], [680, 'Две встречи'], [685, 'Три встречи'], [720, 'Обед'], [810, 'Подготовка'], [840, 'Демо'], [875, 'Демо и QA'], [885, 'После демо'], [900, 'Итоги демо'], [990, 'Свободное окно'], [1035, 'Конец дня'], [1080, 'День завершён']];
export const duration = minutes => {
  const h = Math.floor(minutes / 60),
    m = minutes % 60;
  return [h ? h + ' ч' : '', m ? m + ' мин' : ''].filter(Boolean).join(' ') || '0 мин';
};
export function stateAt(minute, alerts = true) {
  const active = events.filter(e => e.start <= minute && minute < e.end);
  const calls = active.filter(e => meetings.includes(e));
  const next = meetings.find(e => e.start > minute);
  if (calls.length > 1) {
    const start = Math.max(...calls.map(e => e.start)),
      end = Math.min(...calls.map(e => e.end));
    return {
      type: 'conflict',
      pose: 'listen',
      title: calls.length+' встречи одновременно',
      detailTitle: calls.length+' встречи одновременно',
      value: String(calls.length),
      unit: 'встречи',
      meta: clock(start) + '–' + clock(end) + ' · ' + duration(end - start) + ' пересечения',
      note: calls.map(e => e.name + ' · ' + roles[e.kind].toLowerCase()).join(' / '),
      calls,
      event: calls[0],
      start,
      end
    };
  }
  if (alerts && next && next.start - minute <= 5) {
    const left = next.start - minute,
      standup = next.start === 630;
    return {
      type: 'alarm',
      pose: 'alarm',
      urgent: left === 1,
      event: next,
      value: String(left),
      unit: 'мин',
      title: standup ? 'До дейли команды' : 'До встречи',
      detailTitle: standup ? 'Подготовиться к дейли' : next.name,
      meta: (standup ? '' : next.name + ' · ') + clock(next.start) + ' · ' + roles[next.kind].toLowerCase(),
      note: next.note,
      calls
    };
  }
  if (minute >= END) return {
    type: 'end',
    pose: 'idle',
    value: '18:00',
    unit: '',
    title: 'Рабочий день завершён',
    detailTitle: 'Рабочий день завершён',
    meta: 'Можно подвести итоги',
    note: 'Вечерняя отметка поможет вспомнить, каким получился день.',
    calls
  };
  const event = calls[0] ?? active[0] ?? {
    start:0,end:START,name:'Свободное окно',kind:'free',pose:'idle',note:'В календаре пока нет событий.'
  };
  return {
    type: 'event',
    event,
    pose: event.pose,
    value: String(event.end - minute),
    unit: 'мин',
    title: event.name,
    detailTitle: event.name,
    meta: roles[event.kind] + ' до ' + clock(event.end),
    note: event.note,
    calls
  };
}
const boundaries = [...new Set(events.flatMap(e => [e.start, e.end]))].sort((a, b) => a - b);
export const totals = {
  focus: 0,
  meeting: 0,
  overlap: 0,
  prep: 0
};
for (let i = 0; i < boundaries.length - 1; i++) {
  const a = boundaries[i],
    span = boundaries[i + 1] - a;
  const active = events.filter(e => e.start <= a && a < e.end),
    count = active.filter(e => meetings.includes(e)).length;
  if (count) totals.meeting += span;
  if (count > 1) totals.overlap += span;
  if (active.some(e => e.kind === 'focus')) totals.focus += span;
  if (active.some(e => e.kind === 'prep')) totals.prep += span;
}

// Scenario calendars for the days either side of the November 24 demo.
export const adjacentCalendars = {
  previous: [
    {start:570,end:630,kind:'focus',pose:'focus',name:'Экран ожидания платежа',summary:'Первый вариант текста',note:'В макете появился текст для состояния, пока банк обрабатывает платёж.'},
    {start:630,end:645,kind:'speak',pose:'speak',name:'Дейли команды',summary:'Договорённости по сценарию оплаты',organizer:'self',people:'Лена, Илья, Олег',note:'Договорились с Леной сверить текст экрана и уточнить условия повторного платежа.'},
    {start:720,end:780,kind:'free',pose:'lunch',name:'Обед',summary:'Перерыв',note:'Час между утренними и дневными делами.'},
    {start:840,end:880,kind:'listen',pose:'listen',name:'Ревью макета',summary:'Версия 12',organizer:'Лена',people:'Лена, Илья',note:'Команда посмотрела версию 12. Лена согласовала текст, Илья взял вопрос про повторный платёж.'},
    {start:940,end:990,kind:'focus',pose:'focus',name:'Правки после ревью',summary:'Комментарии команды',note:'В спецификацию вошли согласованные формулировки.'}
  ],
  next: [
    {start:570,end:630,kind:'focus',pose:'focus',name:'Материалы к выпуску',summary:'Оплата 2.8',note:'Проверить изменения сценария оплаты и приложить финальную спецификацию.'},
    {start:630,end:645,kind:'speak',pose:'speak',name:'Дейли команды',summary:'Готовность к выпуску',organizer:'self',people:'Лена, Илья, Олег',note:'Сверить, что ещё предстоит завершить до заморозки ветки.'},
    {start:720,end:765,kind:'free',pose:'lunch',name:'Обед',summary:'Свободное окно',note:'Перерыв с 12:00 до 12:45.'},
    {start:840,end:870,kind:'listen',pose:'listen',name:'Разбор проверок QA',summary:'Результаты регрессии',organizer:'Олег',people:'Олег, Илья',note:'Уточнить статус проверок перед заморозкой ветки.'},
    {start:960,end:990,kind:'listen',pose:'listen',name:'Заморозка релизной ветки',summary:'Релиз Оплата 2.8',organizer:'Илья',people:'Илья, Олег',note:'Команда проверит готовность материалов и зафиксирует состав релиза.'}
  ]
};
