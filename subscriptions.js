import {currentRole} from './role-brief.js';
import {relativeDate, moodValue} from './mood.js';

export const lunchMenu = {
  hours:'12:00–15:00',
  dishes:['Грибной суп','Курица с гречкой','Овощной салат']
};

export const sources = [
  {id:'feedback',title:'Обратная связь',system:'Исследования',icon:'list-details',role:'design'},
  {id:'pipeline',title:'Сборки и деплой',system:'CI/CD',icon:'code',role:'dev'},
  {id:'releases',title:'Релизный календарь',system:'Релизы',icon:'bookmark',role:'product'},
  {id:'bugs',title:'Ошибки в оплате',system:'Таск-трекер',icon:'circle-check',role:'qa'},
  {id:'rooms',title:'Мои переговорки',system:'Бронирование',icon:'video'},
  {id:'agents',title:'Поручения агентам',system:'AI Hub',icon:'file-text'},
  {id:'lunch',title:'Меню столовой',system:'Даниловский форт',icon:'coffee'},
  {id:'tokens',title:'Расход токенов',system:'AI Hub · демоданные',icon:'code'},
  {id:'quote',title:'Цитата дня',system:'Юмор',icon:'notebook'},
  {id:'mood',title:'Моё настроение',system:'Личный дневник',icon:'notebook'}
];
const defaults = {design:'feedback',dev:'pipeline',product:'releases',qa:'bugs',analyst:'feedback',lead:'releases'};
const storageKey = ()=>'onework.v2.subscriptions.'+currentRole();

export function subscribedIds() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey()));
    if (Array.isArray(stored)) return stored.filter(id=>sources.some(source=>source.id===id));
  } catch {}
  return [defaults[currentRole()],'rooms','mood','tokens','quote'];
}
export function setSubscription(id,enabled) {
  if (!sources.some(source=>source.id===id)) return;
  const ids = new Set(subscribedIds());
  if (enabled) ids.add(id);
  else ids.delete(id);
  localStorage.setItem(storageKey(),JSON.stringify([...ids]));
  document.dispatchEvent(new Event('onework-subscriptions'));
}

function bookingsOn(date) {
  let bookings;
  try { bookings = JSON.parse(localStorage.getItem('onework.v2.room-bookings')); } catch {}
  return Array.isArray(bookings) ? bookings.filter(row=>row?.date===date).sort((a,b)=>a.time.localeCompare(b.time)) : [];
}

export function relevantOn(id,date) {
  const today = relativeDate(0);
  if (date === today) return true;
  if (id === 'tokens' || id === 'quote') return date === relativeDate(-1);
  if (date < today && id === 'mood') {
    return moodValue('morning',date) !== null || moodValue('evening',date) !== null;
  }
  if (id === 'rooms') return bookingsOn(date).length > 0;
  return id === 'releases' && date === relativeDate(1);
}

export function sourceUpdate(id,date) {
  switch (id) {
    case 'tokens':
    case 'quote': {
      if (!relevantOn(id,date)) return '';
      const day = Math.floor(Date.parse(date+'T00:00:00Z') / 86400000);
      if (id === 'quote') {
        const quotes = [
          'На встречу я пришёл с вопросом. Вышел с тремя. День уже в плюсе.',
          'У меня железное правило. Если задача на пять минут, сначала выясни, чьих.',
          'Перед сложным разговором я собираюсь с мыслями. Обычно приходят две. Зато свои.',
          'Я всегда оставляю окно в календаре. Кто-то же должен смотреть, как идёт дождь.'
        ];
        return '«'+quotes[day % quotes.length]+'»';
      }
      const used = [18400, 25600, 31200, 14800][day % 4];
      const format = new Intl.NumberFormat('ru-RU');
      return 'Потрачено: '+format.format(used)+' токенов\nСтоимость: '+format.format(used * 0.0015)+' ₽\nДневной лимит: '+format.format(50000)+' токенов';
    }
    case 'feedback': return '3 из 8 участников сомневаются, можно ли повторить оплату.';
    case 'pipeline': return 'Сборка №842 остановилась на интеграционных тестах. Две проверки требуют внимания.';
    case 'releases': return date <= relativeDate(0) ? 'Оплата 2.8 · демо в 14:00. Следующий этап — заморозка релизной ветки.' : 'Оплата 2.8 · заморозка ветки в 16:00.';
    case 'bugs': return '2 открытые ошибки в сценарии повторного входа и оплаты.';
    case 'agents': return 'Агент исследований собрал 8 откликов по сценарию оплаты.';
    case 'lunch': return [lunchMenu.hours,...lunchMenu.dishes.map(dish=>'• '+dish)].join('\n');
    case 'mood': {
      const morning = moodValue('morning',date), evening = moodValue('evening',date);
      return [morning===null?'':'Утро · '+morning,evening===null?'':'Вечер · '+evening].filter(Boolean).join(' / ') || 'Отметок за этот день пока нет.';
    }
    case 'rooms': {
      const rows = bookingsOn(date);
      return rows.map(row=>row.time+'–'+row.end+' · '+row.room).join('\n') || 'На этот день у вас нет бронирований.';
    }
  }
}
