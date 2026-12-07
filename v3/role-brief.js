// One team and one demonstration date. The same evidence feeds both the compact
// role insight and its detailed view.
import { action, element } from './catalog.js';
const roleStorage = 'onework.day.role.v1';
export const profiles = {
  design: {
    name: 'Дизайнер',
    subject: 'Обратная связь',
    source: '8 откликов из трёх источников',
    details: 'Отзывы пользователей',
    yesterday: ['Экран ожидания согласован', 'Лена приняла текст. Осталось уточнить с Ильёй, когда можно предложить повтор оплаты.'],
    today: [['task', 'Доработать экран ожидания платежа', 'Таск-трекер · SDSENG-416', 'jira', 'SDSENG-416'], ['code', 'Посмотреть контракт повторного входа', 'Ревью · VCS-7354', 'reviews', 'VCS-7354'], ['meet', 'Показать команде сценарий оплаты', 'Демо · 14:00', 'meeting', 840]]
  },
  dev: {
    name: 'Разработчик',
    subject: 'Сборки checkout-api',
    source: 'CI · release/2.8',
    details: 'Результаты сборок',
    yesterday: ['Исправление попало в ветку релиза', 'Проверки сборки прошли. Утром нужно посмотреть результат интеграционных тестов.'],
    today: [['code', 'Разобрать сбой повторной оплаты', 'Сборка №842 · интеграционные тесты', 'evidence'], ['code', 'Проверить контракт повторного входа', 'Ревью · VCS-7354', 'reviews', 'VCS-7354'], ['meet', 'Согласовать поведение API', 'Встреча с Ильёй · 11:20', 'meeting', 680]]
  },
  analyst: {
    name: 'Аналитик',
    subject: 'Моя задача',
    source: 'SDSENG-416 · экран ожидания',
    details: 'Сводка по задаче',
    yesterday: ['Разобраны ответы банка', 'В спецификацию добавлены подтверждение, отказ и ожидание. Остался порог повторной попытки.'],
    today: [['task', 'Сверить четыре условия приёмки', 'Спецификация повторной оплаты', 'evidence'], ['task', 'Открыть задачу об экране ожидания', 'Таск-трекер · SDSENG-416', 'jira', 'SDSENG-416'], ['meet', 'Принять решение по тайм-ауту', 'Согласование API · 11:20', 'meeting', 680]]
  },
  product: {
    name: 'Владелец продукта',
    subject: 'Релизный календарь',
    source: 'Оплата 2.8 · неделя релиза',
    details: 'Календарь релиза',
    yesterday: ['Зафиксирован объём версии 2.8', 'В выпуск вошли экран ожидания и повторная оплата. Раскатка запланирована на пятницу.'],
    today: [['meet', 'Сверить дату запуска пилота', 'Релизный календарь · пилот', 'evidence'], ['meet', 'Обсудить готовность на обзоре', 'Обзор релиза · 11:00', 'meeting', 660], ['task', 'Проверить сценарий пилота', 'Таск-трекер · SDSENG-438', 'jira', 'SDSENG-438']]
  },
  lead: {
    name: 'Техлид',
    subject: 'Готовность релиза',
    source: 'Оплата 2.8 · допуск к выпуску',
    details: 'Календарь и условия выпуска',
    yesterday: ['Релизная ветка собрана', 'Ревью контракта пройдено. Для допуска нужны проверки повторной оплаты и прогон QA.'],
    today: [['code', 'Разобрать красную сборку с командой', 'Сборка №842 · интеграционные тесты', 'builds'], ['meet', 'Проверить условия допуска', 'Релизный календарь · допуск', 'evidence'], ['meet', 'Синхронизироваться с QA', 'Разбор проверок · 14:35', 'meeting', 875]]
  },
  qa: {
    name: 'Тестировщик',
    subject: 'Последний прогон',
    source: 'Checkout · тесты сборки №842',
    details: 'Проверки сборки №842',
    yesterday: ['Проверены основные способы оплаты', 'Повторный запрос после тайм-аута и возврат из фона оставлены в регрессии.'],
    today: [['task', 'Разобрать две упавшие проверки', 'Интеграционный набор · №842', 'evidence'], ['task', 'Сверить сценарий повторного входа', 'Таск-трекер · SDSENG-423', 'jira', 'SDSENG-423'], ['meet', 'Передать команде итоги прогона', 'Синхронизация QA · 14:35', 'meeting', 875]]
  }
};
let current = 'design';
try {
  const saved = localStorage.getItem(roleStorage);
  if (Object.hasOwn(profiles, saved)) current = saved;
} catch {}
export const currentRole = () => current;
export function roleSelect(onChange) {
  const label = element('label', 'role-select');
  const select = element('select');
  select.setAttribute('aria-label', 'Роль для сводки');
  for (const [id, profile] of Object.entries(profiles)) {
    const option = element('option', '', profile.name);
    option.value = id;
    select.append(option);
  }
  select.value = current;
  select.addEventListener('change', () => {
    current = select.value;
    try {
      localStorage.setItem(roleStorage, current);
    } catch {}
    onChange();
    document.dispatchEvent(new Event('onework-role'));
  });
  label.append(element('span', '', 'Моя роль'), select);
  return label;
}
const feedback = [['Повтор оплаты', 'Поддержка', 'Кажется, ничего не произошло. Нажимаю «Оплатить» ещё раз.'], ['Повтор оплаты', 'Интервью', 'Пока крутится индикатор, я не понимаю, можно ли повторить.'], ['Повтор оплаты', 'Тест прототипа', 'Боюсь, что после второго нажатия деньги спишутся дважды.'], ['Чек', 'Интервью', 'После оплаты пришлось искать чек в истории.'], ['Чек', 'Тест прототипа', 'Хотелось бы сразу отправить чек.'], ['Всё понятно', 'Тест прототипа', 'Сообщение об успехе сразу заметно.'], ['Всё понятно', 'Интервью', 'Вижу сумму и понимаю, кому перевела.'], ['Всё понятно', 'Поддержка', 'Ссылка на заказ открылась сразу.']];
const runs = [['842', '08:42', 'Тесты упали', '4 мин 12 с', 'Интеграционные тесты', 'bad'], ['841', '08:16', 'Успешно', '3 мин 51 с', 'Сборка и проверки пройдены', 'ok'], ['840', '07:48', 'Успешно', '3 мин 46 с', 'Сборка и проверки пройдены', 'ok']];
export {feedback, runs};
const rules = [['Подтверждение от банка', 'Согласовано'], ['Явный отказ в платеже', 'Согласовано'], ['Ожидание ответа банка', 'Согласовано'], ['Когда разрешить повтор оплаты', 'Нужно решение']];
const failedTests = [['Повтор после тайм-аута', 'Ответ об успешной оплате вызвал повторный запрос.'], ['Возврат из фона', 'Экран предложил оплатить заказ, хотя банк уже подтвердил платёж.']];
const checks = 148;
const gates = [['Ревью контракта', 'Готово'], ['Интеграционные тесты', '2 ошибки'], ['Регрессия QA', 'Ожидает прогона']];
function releaseDate(offset, options = {day:'numeric', month:'long'}) {
  const date = new Date();
  date.setDate(date.getDate()+offset);
  return new Intl.DateTimeFormat('ru-RU',options).format(date);
}
const milestones = [
  ['Демо оплаты','14:00','Сегодня'],
  ['Заморозка ветки','16:00','По плану'],
  ['Допуск к пилоту','12:00','На проверке'],
  ['Пилот · 10% пользователей','10:00','Запланирован']
];
function result(role) {
  switch (role) {
    case 'design':
      {
        const n = feedback.filter(row => row[0] === 'Повтор оплаты').length;
        return [n + ' из ' + feedback.length + ' сомневаются, можно ли платить снова', 'На демо стоит показать, что происходит с первым платежом, пока банк отвечает.'];
      }
    case 'dev':
      return ['Сборка №' + runs[0][0] + ' · ' + runs[0][2].toLowerCase(), failedTests.length + ' проверки повторной оплаты требуют внимания. Предыдущие две сборки прошли.'];
    case 'qa':
      return [checks - failedTests.length + ' из ' + checks + ' проверок прошли', 'Обе ошибки связаны с повтором платежа. Их можно воспроизвести на одном заказе.'];
    case 'analyst':
      return [rules.filter(r => r[1] === 'Согласовано').length + ' из ' + rules.length + ' условий согласованы', 'В 11:20 нужен ответ по последнему условию: когда показать кнопку «Повторить».'];
    case 'product':
      return [releaseDate(3)+' · пилот на 10%', 'Решение о допуске — '+releaseDate(2)+' в 12:00. До запуска остаётся 22 часа на исправления.'];
    case 'lead':
      return [gates.filter(r => r[1] !== 'Готово').length + ' открытых условия допуска', 'До заморозки ветки нужно починить интеграционные тесты и передать сборку на прогон QA.'];
  }
}
export function roleHeadline() {
  return result(current)[0];
}
function previewVisual(role) {
  const area = element('div', 'role-preview');
  if (role === 'product' || role === 'lead') {
    area.classList.add('release-strip');
    for (const [offset,[name]] of milestones.entries()) {
      const date = releaseDate(offset,{day:'numeric'});
      const weekday = releaseDate(offset,{weekday:'short'});
      const item = element('div', '');
      item.append(element('small', '', weekday), element('b', '', date), element('span', '', name.split(' · ')[0]));
      area.append(item);
    }
  } else if (role === 'dev') {
    area.classList.add('build-strip');
    for (const [id, time, status,,, tone] of runs) {
      const item = element('span', '');
      item.dataset.tone = tone;
      item.append(element('b', '', '№' + id), element('small', '', status));
      item.title = time;
      area.append(item);
    }
  } else if (role === 'design') {
    area.classList.add('feedback-quote');
    area.append(element('q', '', feedback[2][2]), element('small', '', feedback[2][1]));
  } else if (role === 'analyst') {
    area.classList.add('acceptance-strip');
    for (const [name, status] of rules) {
      const item = element('span', status === 'Согласовано' ? 'done' : 'open');
      item.title = name + ' · ' + status;
      area.append(item);
    }
    area.setAttribute('aria-label', '3 условия согласованы, 1 ожидает решения');
  } else {
    area.classList.add('qa-summary');
    for (const [name] of failedTests) area.append(element('span', '', name));
  }
  return area;
}
export function roleSummary(role, ui, back) {
  const p = profiles[role],
    [title, copy] = result(role);
  const card = element('section', 'role-summary');
  const link = action(p.details, 'ow-day-link evidence-link-away', () => openEvidence(role, ui, back));
  card.append(element('small', 'day-kicker', p.subject + ' · ' + p.source), element('h4', '', title), previewVisual(role), element('p', '', copy), link);
  return card;
}
function evidenceRow(title, meta, description) {
  const row = element('div', 'evidence-row');
  row.append(element('strong', '', title), element('span', '', meta));
  if (description) row.append(element('p', '', description));
  return row;
}
export function openEvidence(role, ui, back) {
  const profile = profiles[role],
    [title, copy] = result(role);
  const root = element('section', 'role-evidence');
  root.dataset.role = role;
  root.append(action('Назад', 'back', back), element('small', 'day-kicker', profile.source + ' · ' + releaseDate(0)), element('h3', '', title), element('p', '', copy));
  const list = element('div', 'evidence-list');
  switch (role) {
    case 'design':
      feedback.forEach(([tag, source, quote]) => list.append(evidenceRow(tag, source, '«' + quote + '»')));
      break;
    case 'dev':
      runs.forEach(([id, time, status, duration, stage]) => list.append(evidenceRow('№' + id + ' · ' + status, time + ' · ' + duration, stage)));
      list.append(action('Посмотреть упавшие проверки →', 'ow-day-link', () => openEvidence('qa', ui, () => openEvidence(role, ui, back))));
      break;
    case 'qa':
      failedTests.forEach(([name, finding]) => list.append(evidenceRow(name, 'Ошибка', finding)));
      break;
    case 'analyst':
      rules.forEach(([name, status]) => list.append(evidenceRow(name, status)));
      break;
    case 'product':
    case 'lead':
      milestones.forEach(([name, time, status],offset) => list.append(evidenceRow(releaseDate(offset) + ' · ' + name, time + ' · ' + status)));
      if (role === 'lead') {
        list.append(element('h4', '', 'Условия допуска'));
        gates.forEach(([name, status]) => list.append(evidenceRow(name, status)));
      }
      break;
  }
  root.append(list);
  ui.modal({
    title: profile.details,
    content: root
  });
}
