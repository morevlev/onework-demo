import {activityInfo, clock} from './schedule.js';
const isMeeting = event => event.kind === 'speak' || event.kind === 'listen';

export function toneOf(event) {
  return isMeeting(event) ? event.kind : 'work';
}

function node(tag, cls, value) {
  const item = document.createElement(tag);
  if (cls) item.className = cls;
  if (value !== undefined) item.textContent = value;
  return item;
}

export function materialsLink(event) {
  const interval = clock(event.start) + '–' + clock(event.end);
  const body = [event.name + ' · ' + interval, event.people, '', event.note].filter(line => line !== undefined).join('\r\n');
  const link = node('a', 'ow-tl-mail', 'Открыть в почте');
  const icon=node('span','day-system-icon');
  icon.style.setProperty('--icon','url(assets/tabler/mail.svg)');
  icon.setAttribute('aria-hidden','true');
  link.prepend(icon);
  link.href = 'mailto:?subject=' + encodeURIComponent('Материалы · ' + event.name) + '&body=' + encodeURIComponent(body);
  link.title = 'Открыть письмо с материалами встречи «' + event.name + '»';
  link.setAttribute('aria-label', link.title);
  return link;
}

function cardFor(event) {
  const panel = node('div', 'ow-tl-pop-event');
  const meta = node('div', 'ow-tl-pop-meta');
  const dot = node('i', 'ow-tl-dot');
  dot.dataset.tone = toneOf(event);
  meta.append(dot, node('time', '', clock(event.start) + '–' + clock(event.end)),
    node('span', '', activityInfo(event).label));
  panel.append(meta, node('strong', 'ow-tl-pop-title', event.name));
  if (event.people) panel.append(node('div', 'ow-tl-pop-people', event.people));
  if (event.note) panel.append(node('p', 'ow-tl-pop-note', event.note));
  if (isMeeting(event)) panel.append(materialsLink(event));
  return panel;
}

export function calendarIntervals(events, start, end) {
  const stops = [...new Set([start, end, ...events.flatMap(e => [e.start, e.end])
    .filter(minute => minute > start && minute < end)])].sort((a,b) => a-b);
  return stops.slice(0,-1).map((left, index) => {
    const active = events.filter(event => event.start <= left && event.end > left);
    const calls = active.filter(isMeeting);
    const event = calls.find(item => !item.concurrent) || calls[0] || active[0];
    return {left, right: stops[index+1], active, calls, event, tone: event ? toneOf(event) : 'work'};
  });
}

let popupId = 0;
export function createTimeline({events, start, end, now, expanded = false, showCurrent = true, onPreview, onLeave}) {
  const graph = node('div', 'ow-tl' + (expanded ? ' ow-tl--expanded' : ''));
  const art = node('div','ow-tl-artwork');
  art.setAttribute('aria-hidden','true');
  const colors = node('div', 'ow-tl-periods');
  const overlaps = node('div', 'ow-tl-conflicts');
  const axis = node('div', 'ow-tl-axis');
  const nowLine = node('i', 'ow-tl-marker');
  const previewLine = node('i', 'ow-tl-marker ow-tl-marker--preview');
  const nowLabel = node('b','ow-tl-now-label');
  art.append(colors, overlaps, previewLine, axis);
  if (showCurrent) art.append(nowLine, nowLabel);
  const slider = node('input','ow-tl-slider');
  slider.type = 'range';
  slider.min = start;
  slider.max = end;
  slider.step = '1';
  slider.setAttribute('aria-label','Время просмотра');
  slider.setAttribute('aria-haspopup','dialog');
  if (expanded) slider.id = 'ow-day-time';
  const pop = node('div','ow-tl-readout');
  pop.popover = 'auto';
  pop.id = 'ow-tl-pop-' + (++popupId);
  pop.setAttribute('role','dialog');
  pop.setAttribute('aria-label','Событие на шкале дня');
  slider.setAttribute('aria-controls',pop.id);
  const contents = node('div','ow-tl-pop-contents');
  const dismiss = node('button','ow-tl-pop-close');
  const closeIcon=node('span','day-system-icon');
  closeIcon.style.setProperty('--icon','url(assets/tabler/x.svg)');
  dismiss.append(closeIcon);
  dismiss.type = 'button';
  dismiss.setAttribute('aria-label','Закрыть сведения о событии');
  pop.append(dismiss, contents);
  graph.append(art, slider, pop);

  const slices = calendarIntervals(events, start, end);
  const percent = minute => 100 * (minute - start) / (end - start);
  const clamp = minute => Math.max(start, Math.min(end, Math.round(minute)));
  const find = minute => slices.find(span => span.left <= minute && minute < span.right);
  const section = (tag, cls, left, right) => {
    const part = node(tag, cls);
    part.style.left = percent(left) + '%';
    part.style.width = (percent(right) - percent(left)) + '%';
    return part;
  };
  const highlight = node('i','ow-tl-linked');
  highlight.hidden = true;
  art.append(highlight);
  // Adjacent events with the same meaning form a continuous colour band.
  const runs = [];
  for (const span of slices) {
    const last = runs.at(-1);
    if (last && last.tone === span.tone) last.right = span.right;
    else runs.push({tone:span.tone, left:span.left, right:span.right});
    if (span.calls.length > 1) {
      for (const [lane, event] of span.calls.slice(1).entries()) {
        const part = section('i','ow-tl-conflict',span.left,span.right);
        part.style.setProperty('--lane',lane + 1);
        part.dataset.event = event.start;
        overlaps.append(part);
      }
      const base = section('i','ow-tl-conflict-base',span.left,span.right);
      base.dataset.event = span.calls[0].start;
      overlaps.append(base);
    }
  }
  for (const run of runs) {
    const part = section('span','ow-tl-period',run.left,run.right);
    part.dataset.tone = run.tone;
    colors.append(part);
  }
  const ticks = [];
  for (const minute of [start, ...Array.from({length:24}, (_, hour)=>hour*60).filter(t=>t>start && t<end), end]) {
    const tick = node('span','ow-tl-time-label',clock(minute));
    tick.style.left = percent(minute) + '%';
    if (minute === start || minute === end) tick.dataset.edge = minute === start ? 'start' : 'end';
    tick.dataset.minor = String(!tick.dataset.edge && minute%180 !== 0);
    ticks.push(tick);
    axis.append(tick);
  }

  let current = clamp(now), preview = null, visibleKey, pinned = false, closeTimer, viewportEvents;
  const isOpen = () => pop.matches(':popover-open');
  function fitAxis() {
    const width = art.getBoundingClientRect().width;
    if (!width) return;
    const nowWidth = nowLabel.getBoundingClientRect().width;
    const nx = Math.max(0,Math.min(width-nowWidth,percent(current)*width/100-nowWidth/2));
    nowLabel.style.left = nx + 'px';
    const occupied = showCurrent ? [nowLabel.getBoundingClientRect()] : [];
    // Reserve both boundaries before laying out intermediate hours.
    for (const tick of [ticks[0], ticks.at(-1), ...ticks.slice(1,-1)]) {
      const box = tick.getBoundingClientRect();
      const fits = box.width > 0 && occupied.every(label => box.left >= label.right + 6 || box.right <= label.left - 6);
      tick.style.visibility = fits ? 'visible' : 'hidden';
      if (fits) occupied.push(box);
    }
  }
  function updateMarker() {
    nowLine.style.left = percent(current)+'%';
    nowLabel.textContent = clock(current);
    nowLabel.title = 'Сейчас '+clock(current);
    previewLine.hidden = preview === null || (showCurrent && preview === current);
    previewLine.style.left = percent(preview ?? current)+'%';
    const minute = preview ?? current;
    const span = find(minute);
    const title = span?.calls.length > 1 ? span.calls.map(call=>call.name).join(' и ') :
      span?.event?.name || (minute === end ? 'День завершён' : 'Свободное окно');
    slider.value = minute;
    slider.setAttribute('aria-valuetext',clock(minute)+' · '+title);
    slider.setAttribute('aria-expanded',String(isOpen()));
  }
  function positionPanel(minute) {
    if (!isOpen()) return;
    const bounds = art.getBoundingClientRect();
    const x = bounds.left+percent(minute)*bounds.width/100;
    const w = pop.offsetWidth, h = pop.offsetHeight;
    const left = Math.max(8,Math.min(innerWidth-w-8,x-w/2));
    const below = bounds.top + bounds.height - 2;
    const top = below+h <= innerHeight-8 ? below : Math.max(8,bounds.top-h+2);
    pop.style.left = left+'px';
    pop.style.top = top+'px';
  }
  function openPanel(minute, span) {
    const members = span?.calls.length > 1 ? span.calls : span?.event ? [span.event] : [];
    const key = members.map(event=>event.start+'-'+event.kind).join('/') || (minute === end ? 'end' : 'free');
    if (visibleKey !== key) {
      visibleKey = key;
      contents.replaceChildren();
      if (members.length > 1) contents.append(node('strong','ow-tl-pop-conflict',
        'Наложение · '+clock(span.left)+'–'+clock(span.right)));
      for (const event of members) contents.append(cardFor(event));
      if (!members.length) contents.append(node('strong','ow-tl-pop-title',minute === end ? 'Рабочий день завершён':'Свободное окно'));
    }
    if (!isOpen() && graph.isConnected) {
      pop.showPopover();
      viewportEvents?.abort();
      viewportEvents = new AbortController();
      const reposition = () => {
        if (!graph.isConnected || !isOpen()) { viewportEvents?.abort(); return; }
        positionPanel(preview ?? current);
      };
      window.addEventListener('scroll',reposition,{capture:true,passive:true,signal:viewportEvents.signal});
      window.addEventListener('resize',reposition,{passive:true,signal:viewportEvents.signal});
    }
    slider.setAttribute('aria-expanded',String(isOpen()));
    positionPanel(minute);
  }
  function inspect(value, withPanel = true) {
    const minute = clamp(value);
    const changed = preview !== minute;
    preview = minute;
    const span = find(minute);
    updateMarker();
    if (withPanel) openPanel(minute,span);
    if (changed) onPreview?.(minute, span?.event ?? null, {
      events:span?.active ?? [],
      overlap:span?.calls.length>1 ? {start:span.left,end:span.right,events:span.calls} : null
    });
  }
  function leave() {
    clearTimeout(closeTimer);
    viewportEvents?.abort();
    pinned = false;
    if (isOpen()) pop.hidePopover();
    const hadPreview = preview !== null;
    preview = null;
    updateMarker();
    if (hadPreview) onLeave?.();
  }
  function pointerMinute(event) {
    const box = art.getBoundingClientRect();
    return clamp(start + Math.floor((event.clientX-box.left)/Math.max(1,box.width)*(end-start)));
  }
  slider.addEventListener('pointermove',event=>{
    if (event.pointerType === 'touch' || pinned) return;
    clearTimeout(closeTimer);
    inspect(pointerMinute(event));
  });
  slider.addEventListener('pointerdown',event=>{
    if (event.button !== 0) return;
    event.preventDefault();
    clearTimeout(closeTimer);
    slider.focus({preventScroll:true});
    pinned = true;
    inspect(pointerMinute(event));
  });
  slider.addEventListener('pointerleave',event=>{
    if (pinned || event.pointerType === 'touch' || pop.contains(event.relatedTarget)) return;
    const rect = pop.getBoundingClientRect();
    const near = event.clientX >= rect.left-6 && event.clientX <= rect.right+6 && event.clientY >= rect.top-12 && event.clientY <= rect.bottom+12;
    if (near) closeTimer = setTimeout(leave,180);
    else leave();
  });
  pop.addEventListener('pointerenter',()=>clearTimeout(closeTimer));
  pop.addEventListener('pointerleave',event=>{
    if (!pinned && event.relatedTarget !== slider && !pop.contains(document.activeElement)) leave();
  });
  slider.addEventListener('input',()=>inspect(Number(slider.value)));
  slider.addEventListener('keydown',event=>{
    const minute = preview ?? current;
    const keys = {ArrowRight:minute+5, ArrowUp:minute+5, ArrowLeft:minute-5, ArrowDown:minute-5,
      Home:start, End:end, PageUp:minute+60, PageDown:minute-60};
    if (event.key in keys) {
      event.preventDefault();
      pinned = true;
      inspect(keys[event.key]);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      pinned = true;
      inspect(minute);
      (contents.querySelector('a') || dismiss).focus({preventScroll:true});
    }
  });
  slider.addEventListener('focus',()=>{ if (slider.matches(':focus-visible')) inspect(preview ?? current); });
  graph.addEventListener('keydown',event=>{
    if (event.key === 'Escape' && isOpen()) {
      event.preventDefault();
      event.stopPropagation();
      slider.focus({preventScroll:true});
      leave();
    }
  });
  graph.addEventListener('focusout',event=>{
    if (!graph.contains(event.relatedTarget)) leave();
  });
  pop.addEventListener('toggle',event=>{
    if (event.newState === 'closed' && !isOpen()) leave();
  });
  dismiss.addEventListener('click',()=>{ slider.focus({preventScroll:true}); leave(); });
  graph.addEventListener('click',event=>event.stopPropagation());

  graph.highlightEvent = event => {
    highlight.hidden = !event;
    for (const part of overlaps.children) part.classList.toggle('linked', Boolean(event && Number(part.dataset.event) === event.start));
    graph.classList.toggle('has-linked-event', Boolean(event));
    if (event) {
      highlight.style.left = percent(clamp(event.start)) + '%';
      highlight.style.width = (percent(clamp(event.end)) - percent(clamp(event.start))) + '%';
      highlight.dataset.tone = toneOf(event);
    }
  };
  graph.setNow = minute => { current = clamp(minute); updateMarker(); fitAxis(); };
  graph.setPreview = minute => { preview = minute == null ? null : clamp(minute); updateMarker(); };
  graph.openAt = minute => { slider.focus({preventScroll:true}); pinned=true; inspect(minute); };
  const resize = new ResizeObserver(()=>{ fitAxis(); if (preview !== null) positionPanel(preview); });
  resize.observe(art);
  if (showCurrent) resize.observe(nowLabel);
  updateMarker();
  return graph;
}
