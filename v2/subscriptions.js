import {currentRole} from './role-brief.js';
import {relativeDate, moodValue} from './mood.js';

export const sources = [
  {id:'feedback',title:'Обратная связь',system:'Исследования',icon:'list-details',role:'design'},
  {id:'pipeline',title:'Сборки и деплой',system:'CI/CD',icon:'code',role:'dev'},
  {id:'releases',title:'Релизный календарь',system:'Релизы',icon:'bookmark',role:'product'},
  {id:'bugs',title:'Ошибки в оплате',system:'Таск-трекер',icon:'circle-check',role:'qa'},
  {id:'rooms',title:'Мои переговорки',system:'Бронирование',icon:'video'},
  {id:'agents',title:'Поручения агентам',system:'AI Hub',icon:'file-text'},
  {id:'lunch',title:'Меню столовой',system:'Даниловский форт',icon:'coffee'},
  {id:'mood',title:'Моё настроение',system:'Личный дневник',icon:'notebook'}
];
const defaults = {design:'feedback',dev:'pipeline',product:'releases',qa:'bugs',analyst:'feedback',lead:'releases'};
const storageKey = ()=>'onework.v2.subscriptions.'+currentRole();

export function subscribedIds() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey()));
    if (Array.isArray(stored)) return stored.filter(id=>sources.some(source=>source.id===id));
  } catch {}
  return [defaults[currentRole()],'rooms','mood'];
}
export function setSubscription(id,enabled) {
  if (!sources.some(source=>source.id===id)) return;
  const ids = new Set(subscribedIds());
  if (enabled) ids.add(id);
  else ids.delete(id);
  localStorage.setItem(storageKey(),JSON.stringify([...ids]));
  document.dispatchEvent(new Event('onework-subscriptions'));
}

export function sourceUpdate(id,date) {
  switch (id) {
    case 'feedback': return '3 из 8 участников сомневаются, можно ли повторить оплату.';
    case 'pipeline': return 'Сборка №842 остановилась на интеграционных тестах. Две проверки требуют внимания.';
    case 'releases': return date <= relativeDate(0) ? 'Оплата 2.8 · демо в 14:00. Следующий этап — заморозка релизной ветки.' : 'Оплата 2.8 · заморозка ветки в 16:00.';
    case 'bugs': return '2 открытые ошибки в сценарии повторного входа и оплаты.';
    case 'agents': return 'Агент исследований собрал 8 откликов по сценарию оплаты.';
    case 'lunch': return '12:00–15:00 · грибной суп, курица с гречкой, овощной салат.';
    case 'mood': {
      const morning = moodValue('morning',date), evening = moodValue('evening',date);
      return [morning===null?'':'Утро · '+morning,evening===null?'':'Вечер · '+evening].filter(Boolean).join(' / ') || 'Отметок за этот день пока нет.';
    }
    case 'rooms': {
      let bookings = [];
      try {bookings = JSON.parse(localStorage.getItem('onework.v2.room-bookings')) || [];} catch {}
      const rows = bookings.filter(row=>row.date===date).sort((a,b)=>a.time.localeCompare(b.time));
      return rows.map(row=>row.time+'–'+row.end+' · '+row.room).join('\n') || 'На этот день у вас нет бронирований.';
    }
  }
}
