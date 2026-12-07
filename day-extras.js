import {element,action} from './catalog.js';
import {relativeDate,readDailyNote,saveDailyNote,weeklyMood} from './mood.js';
import {feedback,runs,openEvidence} from './role-brief.js';
import {lunchMenu,relevantOn,sources,subscribedIds,setSubscription,sourceUpdate} from './subscriptions.js';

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

function feedbackChart() {
  const chart = element('ul','feedback-counts');
  chart.setAttribute('aria-label','Отзывы по теме');
  const counts = new Map();
  for (const [topic] of feedback) counts.set(topic,(counts.get(topic) || 0)+1);
  for (const [topic,count] of counts) {
    const row = element('li');
    const rail = element('span','feed-count-rail');
    rail.setAttribute('aria-hidden','true');
    const fill = element('i');
    fill.style.width = (100*count/feedback.length)+'%';
    rail.append(fill);
    row.append(element('span','',topic),rail,element('span','',String(count)));
    chart.append(row);
  }
  return chart;
}

function buildHistory() {
  const strip = element('ol','feed-builds');
  strip.setAttribute('aria-label','Последние три сборки');
  for (const [id,,status,,,tone] of [...runs].reverse()) {
    const run = element('li');
    run.dataset.tone = tone;
    run.append(element('strong','','№'+id),element('small','',status));
    strip.append(run);
  }
  return strip;
}

export function appendExtras(root,tab,ui,back) {
  const date = relativeDate(tab==='previous'?-1:tab==='next'?1:0);
  root.append(dayNote(date));
  const section = element('section','day-feeds');
  const head = element('header','feed-head');
  const settings = element('button','icon-button feed-settings');
  settings.type = 'button';
  settings.title = 'Настроить подписки';
  settings.setAttribute('aria-label',settings.title);
  const gear = element('span','day-system-icon');
  gear.setAttribute('aria-hidden','true');
  gear.style.setProperty('--icon','url(assets/io16-settings.svg)');
  settings.append(gear);
  const options = element('fieldset','feed-picker feed-options');
  options.popover = 'auto';
  options.append(element('legend','','Источники'));
  settings.popoverTargetElement = options;
  options.addEventListener('beforetoggle',event=>{
    if (event.newState !== 'open') return;
    const rect = settings.getBoundingClientRect();
    options.style.right = Math.max(8,innerWidth-rect.right)+'px';
    const below = innerHeight-rect.bottom-12;
    const above = rect.top-12;
    const downward = below >= 336 || below >= above;
    options.style.top = downward ? rect.bottom+4+'px' : 'auto';
    options.style.bottom = downward ? 'auto' : innerHeight-rect.top+4+'px';
    options.style.maxHeight = Math.max(40,downward?below:above)+'px';
  });
  head.append(element('h4','','Мои подписки'),settings,options);
  const grid = element('div','feed-grid');
  function render() {
    const selected = subscribedIds();
    for (const input of options.querySelectorAll('input')) input.checked = selected.includes(input.value);
    grid.replaceChildren();
    for (const source of sources.filter(source=>selected.includes(source.id) && relevantOn(source.id,date))) {
      const card = element('article','feed-card');
      const icon = element('span','day-system-icon');
      icon.style.setProperty('--icon','url(assets/tabler/'+source.icon+'.svg)');
      const caption = element('small','feed-system');
      caption.append(icon,source.system);
      card.append(caption);
      if (source.id === 'mood') card.append(weeklyMood(date));
      else {
        card.append(element('h5','',source.title));
        if (source.id === 'lunch') {
          const dishes = element('ul','lunch-dishes');
          for (const dish of lunchMenu.dishes) dishes.append(element('li','',dish));
          card.append(element('p','',lunchMenu.hours),dishes);
        } else {
          card.append(element('p','',sourceUpdate(source.id,date)));
        }
        if (source.id === 'feedback') card.append(feedbackChart());
        if (source.id === 'pipeline') card.append(buildHistory());
        if (source.role) card.append(action('Подробнее','ow-day-link evidence-link-away',()=>openEvidence(source.role,ui,back)));
      }
      grid.append(card);
    }
    if (selected.length && !grid.childElementCount) grid.append(element('p','overview-empty',tab === 'previous' ? 'За вчера в ваших подписках нет записей.' : 'В ваших подписках пока нет событий на этот день.'));
    if (!selected.length) grid.append(element('p','overview-empty','Выберите источники в настройках подписок.'));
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
