import {resizeHandle} from './resize.js';
import {renderRail} from './rail.js';
import {roleSelect} from './role-brief.js';
import {clockButton} from './demo-clock.js';
import {initTheme} from './theme.js';
import {bindBrandPeek} from './companion.js';
import {initDemoClock,dayBounds} from './demo-clock.js';
import {initAssistant} from './assistant.js';
import { renderDayCard, openDay, initDay, renderDayTools } from './day.js';
import { renderApprovalsCard, openApprovals } from './approvals.js';
import { action, element, renderRecords, openRecords, renderMetric, openMetric } from './catalog.js';
const byId = id => document.getElementById(id);
const board = byId('board'),
  dialog = byId('surface'),
  editor = byId('configure'),
  dialogBody = byId('dialog-body');
const labels = {
  S: '1×1',
  M: '2×1',
  L: '2×2',
  T: '1×2',
  W: '3×1',
  F: '4×1'
};
const definitions = {
  day: {
    name: 'Мой день',
    render: size => renderDayCard(size.toLowerCase(), ui),
    open: () => openDay(ui)
  },
  approvals: {
    name: 'Подтверждения запусков',
    count: 16,
    render: renderApprovalsCard,
    open: () => openApprovals(ui)
  },
  jira: {
    name: 'Мои задачи',
    count: 16,
    render: () => renderRecords('jira'),
    open: () => openRecords('jira', ui)
  },
  reviews: {
    name: 'BitBucket: ожидает ревью',
    count: 5,
    render: () => renderRecords('reviews'),
    open: () => openRecords('reviews', ui)
  },
  goal: {
    name: 'Цель: улучшить интерфейс',
    render: () => renderMetric('goal'),
    open: () => openMetric('goal', ui)
  },
  lt: {
    name: 'LT по целям',
    render: () => renderMetric('lt'),
    open: () => openMetric('lt', ui)
  },
  product: {
    name: 'Ключевая метрика продукта',
    render: () => renderMetric('product'),
    open: () => openMetric('product', ui)
  }
};
const pages = [['Моё пространство', [['day', 'M'], ['goal', 'S'], ['lt', 'S'], ['jira', 'L'], ['approvals', 'L'], ['reviews', 'M'], ['product', 'M']]], ['Разработка', [['day', 'S'], ['reviews', 'L'], ['lt', 'S'], ['jira', 'L'], ['approvals', 'M']]], ['Запуски', [['approvals', 'T'], ['approvals', 'L'], ['approvals', 'W'], ['approvals', 'F']]], ['Аналитика', [['goal', 'S'], ['lt', 'S'], ['product', 'M'], ['day', 'L'], ['jira', 'M'], ['reviews', 'M']]]].map(([name, items]) => ({
  name,
  items: items.map(([kind, size], i) => ({
    id: kind + '-' + i,
    kind,
    size
  }))
}));
const storageKey = 'onework.dashboard.layouts.v1';
function loadLayouts() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {}
  return pages.map(({
    items
  }, i) => {
    const list = saved[i];
    if (!Array.isArray(list)) return items.map(item => ({
      ...item
    }));
    const ids = new Set();
    const clean = [];
    for (const record of list) {
      const original = items.find(item => item.id === record?.id);
      if (!original || ids.has(original.id)) continue;
      ids.add(original.id);
      const allowed = ['S', 'M', 'L', original.size];
      const alias = typeof record.alias === 'string' ? record.alias.trim().slice(0, 70) : '';
      clean.push({
        ...original,
        alias,
        size: allowed.includes(record.size) ? record.size : original.size
      });
    }
    return [...clean, ...items.filter(item => !ids.has(item.id)).map(item => ({
      ...item
    }))];
  });
}
const routes = ['home', 'development', 'releases', 'metrics'];
const defaultNames = pages.map(page=>page.name);
for (const [i,page] of pages.entries()) {
  try {page.name = localStorage.getItem('onework.page-name.'+routes[i]) || page.name;} catch {}
}
let draftName;
const routedPage = () => Math.max(0, routes.indexOf(location.hash.slice(1)));
let layouts = loadLayouts(),
  pageIndex = routedPage(),
  working = null;
let cleanup = null,
  origin = null,
  toastTimer;
const activeLayout = () => working || layouts[pageIndex];
function notify(message) {
  const toast = byId('toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 2200);
}
function saveLayouts() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(layouts));
    return true;
  } catch {
    return false;
  }
}
function finishClose() {
  cleanup?.();
  cleanup = null;
  document.body.classList.remove('modal-open');
  dialogBody.replaceChildren();
  if (origin?.isConnected) origin.focus({
    preventScroll: true
  });
  origin = null;
}
function close() {
  if (dialog.open) {
    dialog.close();
    finishClose();
  }
}
function editHeading(heading, rename, label, current, commit) {
    const input = element('input', 'rename-input');
    input.setAttribute('aria-label', label);
    input.maxLength = 70;
    input.value = current();
    const save = action('', 'rename-confirm', () => {
      const value = input.value.trim();
      const message = commit(value);
      finish();
      notify(message);
    });
    save.setAttribute('aria-label','Сохранить название');
    save.title = 'Сохранить название';
    function finish() {
      heading.textContent = current();
      rename.hidden = false;
      rename.focus();
    }
    input.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        finish();
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        save.click();
      }
    });
    const field = element('span','rename-field');
    field.append(input, save);
    heading.replaceChildren(field);
    rename.hidden = true;
    input.focus();
    input.select();
  }
function modal({
  title,
  content,
  onBack,
  onClose
}) {
  const wasOpen = dialog.open;
  if (wasOpen) cleanup?.();else origin = document.activeElement;
  cleanup = onClose || null;
  const back = byId('dialog-back');
  back.parentElement.hidden = !onBack;
  back.onclick = onBack || null;
  const heading = byId('dialog-title');
  const card = origin?.closest('.widget');
  const item = card && layouts[pageIndex].find(value => value.id === card.dataset.id);
  heading.textContent = item && title === definitions[item.kind].name ? item.alias || title : title;
  const rename = byId('rename');
  rename.hidden = !item || title !== definitions[item.kind].name;
  rename.onclick = () => editHeading(heading,rename,'Название виджета',()=>item.alias || title,value=>{
    item.alias = value === title ? '' : value;
    card.querySelector('.card-open').textContent = item.alias || title;
    return saveLayouts() ? 'Название сохранено' : 'Название изменено на время сеанса';
  });
  dialogBody.replaceChildren(content);
  dialogBody.scrollTop = 0;
  if (!wasOpen) {
    dialog.showModal();
    document.body.classList.add('modal-open');
  }
  const field = content.querySelector('[data-initial-focus]');
  (field || (onBack ? back : byId('dismiss'))).focus({
    preventScroll: true
  });
}
const ui = {
  modal,
  close,
  notify,
  editing: () => Boolean(working)
};
byId('dismiss').addEventListener('click', close);
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  close();
});
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close();
});
function enableReorder(card, item, layout) {
  card.tabIndex = 0;
  card.setAttribute('aria-description', 'Перетащите карточку. Стрелки меняют порядок, Escape отменяет перенос.');
  card.setAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown ArrowLeft ArrowRight Escape');
  const workspace = board.closest('.workspace');
  let drag;

  function moveTo(index) {
    const from = layout.indexOf(item);
    if (index < 0 || index >= layout.length || index === from) return;
    layout.splice(from, 1);
    layout.splice(index, 0, item);
    paint();
    board.querySelector('[data-id="' + item.id + '"]').focus({preventScroll:true});
  }

  function beginPreview() {
    const slot = element('div', 'widget reorder-slot');
    slot.dataset.size = item.size;
    slot.setAttribute('aria-hidden', 'true');
    card.before(slot);
    const siblings = [...board.children].filter(node => node !== card && node !== slot);
    siblings.forEach((node,index) => node.style.order = index * 2 + 1);
    drag.slot = slot;
    drag.siblings = siblings;
    card.style.width = drag.rect.width + 'px';
    card.style.height = drag.rect.height + 'px';
    card.classList.add('dragging');
    // Let the actual dense grid measure every valid placement, including L/T/W tiles.
    // These positions stay stable while the visible neighbours reflow under the pointer.
    const bounds = board.getBoundingClientRect();
    drag.slots = layout.map((_,index) => {
      slot.style.order = index * 2;
      const rect = slot.getBoundingClientRect();
      return {x:rect.left-bounds.left, y:rect.top-bounds.top};
    });
    slot.style.order = drag.index * 2;
  }

  function draw() {
    const bounds = board.getBoundingClientRect();
    const left = drag.x - drag.offsetX;
    const top = drag.y - drag.offsetY;
    card.style.left = left + 'px';
    card.style.top = top + 'px';
    // Compare tile origins so grabbing an edge preserves its offset from the pointer.
    let best = drag.index;
    const distance = slot => (bounds.left + slot.x - left)**2 + (bounds.top + slot.y - top)**2;
    drag.slots.forEach((slot,index) => {
      if (distance(slot) < distance(drag.slots[best])) best = index;
    });
    drag.index = best;
    drag.slot.style.order = best * 2;
  }

  function scrollNearEdge() {
    if (!drag?.slot) return;
    if (!card.isConnected) {finish(false); return;}
    const viewport = workspace.getBoundingClientRect();
    const y = drag.y;
    const edge = 48;
    let step = 0;
    if (y >= viewport.top && y < viewport.top + edge) step = -Math.ceil((viewport.top + edge-y)/4);
    if (y <= viewport.bottom && y > viewport.bottom-edge) step = Math.ceil((y-viewport.bottom+edge)/4);
    if (step && drag.x >= viewport.left && drag.x <= viewport.right) {
      workspace.scrollBy(0,step);
      draw();
    }
    drag.frame = requestAnimationFrame(scrollNearEdge);
  }

  function finish(commit) {
    if (!drag) return;
    const session = drag;
    drag = null;
    cancelAnimationFrame(session.frame);
    if (card.hasPointerCapture(session.pointer)) card.releasePointerCapture(session.pointer);
    if (!session.slot) return;
    session.slot.remove();
    session.siblings.forEach(node => node.style.removeProperty('order'));
    card.classList.remove('dragging');
    for (const prop of ['left','top','width','height']) card.style.removeProperty(prop);
    if (commit) moveTo(session.index);
  }

  card.onkeydown = event => {
    if (event.target !== card) return;
    if (drag && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      finish(false);
      return;
    }
    const delta = {ArrowLeft:-1, ArrowUp:-1, ArrowRight:1, ArrowDown:1}[event.key];
    if (delta && !drag) {
      event.preventDefault();
      moveTo(layout.indexOf(item) + delta);
    }
  };
  card.onpointerdown = event => {
    if (drag || !event.isPrimary || event.button !== 0 || event.target.closest('.resize-handle')) return;
    const rect = card.getBoundingClientRect();
    drag = {pointer:event.pointerId, rect, index:layout.indexOf(item),
      x:event.clientX, y:event.clientY, offsetX:event.clientX-rect.left, offsetY:event.clientY-rect.top};
    card.focus({preventScroll:true});
    card.setPointerCapture(event.pointerId);
  };
  card.onpointermove = event => {
    if (drag?.pointer !== event.pointerId) return;
    if (!drag.slot) {
      if (Math.hypot(event.clientX-drag.x,event.clientY-drag.y) < 5) return;
      beginPreview();
      drag.frame = requestAnimationFrame(scrollNearEdge);
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
    draw();
  };
  card.onpointerup = event => {
    if (drag?.pointer !== event.pointerId) return;
    if (drag.slot) {
      drag.x = event.clientX;
      drag.y = event.clientY;
      draw();
    }
    const area = workspace.getBoundingClientRect();
    finish(event.clientX >= area.left && event.clientX <= area.right &&
      event.clientY >= area.top && event.clientY <= area.bottom);
  };
  card.onpointercancel = card.onlostpointercapture = () => finish(false);
}
function paint() {
  const layout = activeLayout();
  board.classList.toggle('editing', Boolean(working));
  const cards = layout.map(item => {
    const def = definitions[item.kind];
    const card = element('article', 'widget');
    card.dataset.id = item.id;
    card.dataset.kind = item.kind;
    card.dataset.size = item.size;
    const header = element('h2', 'card-head');
    const name = action(item.alias || def.name, 'card-open', () => {
      if (!working) def.open();
    });
    header.id = 'title-' + item.id;
    card.setAttribute('aria-labelledby', header.id);
    name.disabled = Boolean(working);
    header.append(name);

    if (def.count) header.append(element('span', 'card-count', String(def.count)));
    const body = element('div', 'card-body');
    body.inert = Boolean(working);
    body.append(def.render(item.size));
    card.append(header);
    if (working) enableReorder(card, item, layout);
    card.append(body);
    const original = pages[pageIndex].items.find(record=>record.id===item.id);
    if (working) card.append(resizeHandle(card,item,original.size,next=>{
      item.size=next;
      paint();
      board.querySelector('[data-id="'+item.id+'"] .resize-handle').focus({preventScroll:true});
    }));
    card.addEventListener('click', event => {
      if (working || event.target.closest('button,a,input,select,textarea,label')) return;
      name.focus({
        preventScroll: true
      });
      def.open();
    });
    return card;
  });
  board.replaceChildren(...cards);
  const heading = byId('page-title');
  heading.textContent = working ? draftName : pages[pageIndex].name;
  const rename = byId('rename-page');
  rename.hidden = !working;
  rename.onclick = () => editHeading(heading,rename,'Название пространства',()=>draftName,value=>{
    draftName = value || defaultNames[pageIndex];
    return 'Название применится при сохранении настроек';
  });
  const dot = byId('pages').children[pageIndex];
  dot.title = pages[pageIndex].name;
  dot.setAttribute('aria-label',dot.title);
  document.title = pages[pageIndex].name + ' · OneWork';
  editor.textContent = working ? 'Готово' : 'Настроить';
  editor.setAttribute('aria-pressed', String(Boolean(working)));
  byId('cancel').hidden = !working;
  for (const button of document.querySelectorAll('.rail button,#find,#assistant')) button.disabled = Boolean(working) || button.dataset.unavailable==='true';
  const releases=document.querySelector('[data-module=Releases]');
  if(releases){if(pageIndex===2)releases.setAttribute('aria-current','page');else releases.removeAttribute('aria-current')}
  [...byId('pages').children].forEach((button, i) => {
    if (i === pageIndex) button.setAttribute('aria-current', 'page');else button.removeAttribute('aria-current');
    button.disabled = Boolean(working);
  });
}
function switchPage(i) {
  if (working) return;
  pageIndex = i;
  history.replaceState(null, '', i ? '#' + routes[i] : location.pathname + location.search);
  paint();
  document.querySelector('.workspace').scrollTo(0, 0);
}
window.addEventListener('hashchange', () => {
  working = null;
  if (dialog.open) close();
  switchPage(routedPage());
});
pages.forEach(({
  name
}, i) => {
  const dot = action('', '', () => switchPage(i));
  dot.title = name;
  dot.setAttribute('aria-label', name);
  byId('pages').append(dot);
});
editor.addEventListener('click', () => {
  if (working) {
    const input = byId('page-title').querySelector('input');
    if (input) draftName = input.value.trim() || defaultNames[pageIndex];
    pages[pageIndex].name = draftName;
    let nameSaved = true;
    try {localStorage.setItem('onework.page-name.'+routes[pageIndex],draftName);} catch {nameSaved = false;}
    layouts[pageIndex] = working;
    working = null;
    notify(saveLayouts() && nameSaved ? 'Настройки страницы сохранены' : 'Настройки применены на время сеанса');
  } else {
    draftName = pages[pageIndex].name;
    working = layouts[pageIndex].map(item => ({...item}));
  }
  paint();
  editor.focus({
    preventScroll: true
  });
});
function cancelEdits() {
  working = null;
  paint();
  editor.focus({
    preventScroll: true
  });
}
byId('cancel').addEventListener('click', cancelEdits);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !dialog.open && working) {
    event.preventDefault();
    cancelEdits();
  }
});
const entries = Object.entries(definitions).map(([key,v])=>({
  name:v.name, hint:'Виджет', open:v.open, key
}));
const searchBox = byId('workspace-search');
const search = byId('search-field');
const results = byId('search-results');
const find = byId('find');
function setSearchOpen(open, restoreFocus = true) {
  searchBox.classList.toggle('is-open', open);
  find.setAttribute('aria-expanded', String(open));
  find.hidden = open;
  search.hidden = results.hidden = byId('close-search').hidden = !open;
  if (open) {
    drawSearch();
    search.focus();
  } else {
    search.value = '';
    if (restoreFocus) find.focus();
  }
}
function drawSearch() {
  const aliases = layouts.flatMap((layout, i) => layout.filter(item => item.alias).map(item => ({
    name: item.alias,
    hint: pages[i].name,
    open: () => {
      close();
      switchPage(i);
      const header = board.querySelector('[data-id="' + item.id + '"] .card-open');
      header.focus();
      header.click();
    }
  })));
  const all = [...aliases, ...entries, ...pages.map(({
    name
  }, i) => ({
    name,
    hint: 'Страница',
    open: () => {
      close();
      switchPage(i);
    }
  }))];
  const selected = all.filter(record => record.name.toLocaleLowerCase('ru').includes(search.value.trim().toLocaleLowerCase('ru')));
  results.replaceChildren(...selected.map(record => choice({
    ...record,
    open: () => {
      setSearchOpen(false);
      record.open();
    }
  })));
  if (!selected.length) results.append(element('p', 'empty', 'Ничего не найдено'));
}
search.addEventListener('input', drawSearch);
search.addEventListener('keydown', event => {
  const first = results.querySelector('button');
  if (!first) return;
  if (event.key === 'ArrowDown') { event.preventDefault(); first.focus(); }
  if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); first.click(); }
});
searchBox.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !search.hidden) {
    event.preventDefault();
    setSearchOpen(false);
  }
});
document.addEventListener('pointerdown', event => {
  if (!search.hidden && !searchBox.contains(event.target)) setSearchOpen(false, false);
});
searchBox.addEventListener('focusout', event => {
  if (!search.hidden && event.relatedTarget && !searchBox.contains(event.relatedTarget)) setSearchOpen(false, false);
});
byId('close-search').addEventListener('click', () => setSearchOpen(false));
function choice({
  name,
  hint,
  open
}) {
  const btn = action('', '', open);
  btn.append(element('span', '', name), element('span', '', hint));
  return btn;
}
function menu(title, items, note) {
  const wrap = element('div', 'small-dialog');
  if (note) wrap.append(element('p', 'subtle', note));
  const list = element('div', 'switch-list');
  list.append(...items.map(choice));
  wrap.append(list);
  modal({
    title,
    content: wrap
  });
}
const pick = (...keys) => keys.map(key => entries.find(item => item.key === key));
const section = (title, keys) => () => menu(title, pick(...keys));
const settings=byId('workspace-settings');
const theme=byId('theme');
initTheme(theme);
settings.querySelector('.clock-slot').append(clockButton());
settings.append(roleSelect(()=>paint()));
let settingsOrigin;
function openSettings(origin){
  if(settings.matches(':popover-open')){settings.hidePopover();return}
  settingsOrigin=origin;settings.showPopover();
  const r=origin.getBoundingClientRect();
  settings.style.left=Math.max(4,Math.min(innerWidth-settings.offsetWidth-8, r.right+8))+'px';
  settings.style.top=Math.max(8,Math.min(innerHeight-settings.offsetHeight-8,r.top))+'px';
  settings.querySelector('button').focus();
}
settings.addEventListener('toggle',()=>{
  settingsOrigin?.setAttribute('aria-expanded',String(settings.matches(':popover-open')));
});
settings.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();settings.hidePopover();settingsOrigin?.focus()}});
renderRail({
  services:{Releases:'Релизы',Task:'Задачи',Wiki:'База знаний',Repository:'Репозитории',Conveyor:'Конвейер',Stand:'Стенды',Test:'Тесты',Artifact:'Артефакты',Template:'Шаблоны',More:'Ещё',Resource:'Ресурсы',MApp:'M-App'},
  actions:{Releases:'#releases',Task:definitions.jira.open,Repository:definitions.reviews.open,Wiki:section('База знаний',['day']),More:openSettings},
  avatarSrc:'assets/menu/imgAvatar1.png',
  utility:{support:()=>menu('Справка',pick('day','approvals'),'Размер виджета меняется перетягиванием правого нижнего угла.'),notifications:()=>menu('Уведомления',pick('approvals','day')),profile:()=>menu('Личное пространство',pick('day','jira'))}
});
initDemoClock();
let renderedBounds=dayBounds().join(':');
function refreshBounds() {
  const next=dayBounds().join(':');
  if(next===renderedBounds)return;
  renderedBounds=next;
  paint();
}
document.addEventListener('onework-time',refreshBounds);
document.addEventListener('onework-clock-mode',()=>{renderedBounds='';refreshBounds()});
initDay(ui);
bindBrandPeek(byId('home'));
byId('home').addEventListener('click', () => switchPage(0));
byId('find').addEventListener('click', () => setSearchOpen(true));
initAssistant();
paint();
