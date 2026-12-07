import {element,action} from './catalog.js';
import {relativeDate,readDailyNote,saveDailyNote,historyChart} from './mood.js';
import {openEvidence} from './role-brief.js';
import {sources,subscribedIds,setSubscription,sourceUpdate} from './subscriptions.js';

function dayNote(date) {
  const box = element('section','day-note');
  const stamp = element('time','note-stamp');
  const value = new Date(date+'T12:00:00Z');
  stamp.dateTime = date;
  stamp.append(element('strong','',String(value.getUTCDate())),
    element('small','',new Intl.DateTimeFormat('ru',{month:'short',timeZone:'UTC'}).format(value)));
  const field = element('label','note-field');
  const input = element('textarea');
  input.rows = 2;
  input.placeholder = 'Что важно вспомнить в этот день?';
  input.value = readDailyNote(date);
  input.addEventListener('input',()=>saveDailyNote(date,input.value));
  field.append(element('strong','','Напоминание себе'),input);
  box.append(stamp,field);
  return box;
}

export function appendExtras(root,tab,ui,back) {
  const date = relativeDate(tab==='previous'?-1:tab==='next'?1:0);
  root.append(dayNote(date));
  const section = element('section','day-feeds');
  const head = element('header','feed-head');
  const picker = element('details','feed-picker');
  picker.append(element('summary','','Подписки'));
  const options = element('div','feed-options');
  picker.append(options);
  head.append(element('h4','','Может быть полезно'),picker);
  const grid = element('div','feed-grid');
  function render() {
    const selected = subscribedIds();
    for (const input of options.querySelectorAll('input')) input.checked = selected.includes(input.value);
    grid.replaceChildren();
    for (const source of sources.filter(source=>selected.includes(source.id))) {
      const card = element('article','feed-card');
      const icon = element('span','day-system-icon');
      icon.style.setProperty('--icon','url(assets/tabler/'+source.icon+'.svg)');
      const caption = element('small','feed-system');
      caption.append(icon,source.system);
      card.append(caption);
      if (source.id === 'mood') card.append(historyChart(date));
      else {
        card.append(element('h5','',source.title),element('p','',sourceUpdate(source.id,date)));
        if (source.role) card.append(action('Подробнее','ow-day-link evidence-link-away',()=>openEvidence(source.role,ui,back)));
      }
      grid.append(card);
    }
    if (!selected.length) grid.append(element('p','overview-empty','Выберите источники в подписках.'));
  }
  for (const source of sources) {
    const label = element('label');
    const input = element('input');
    input.type = 'checkbox'; input.value = source.id;
    input.onchange = ()=>setSubscription(source.id,input.checked);
    label.append(input,source.title);
    options.append(label);
  }
  section.refreshCards = render;
  render();
  section.append(head,grid);
  root.append(section);
}
function refreshCards() {
  document.querySelectorAll('.day-feeds').forEach(section=>section.refreshCards());
}
document.addEventListener('onework-subscriptions',refreshCards);
document.addEventListener('onework-room-booked',refreshCards);
