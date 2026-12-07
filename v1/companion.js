const svgNS = 'http://www.w3.org/2000/svg';
const sprite = new URL('./assets/companion.svg', import.meta.url);
const poses = new Set(['idle', 'focus', 'listen', 'speak', 'book', 'prep', 'break', 'lunch', 'alarm']);

function svgNode(name, attributes = {}) {
  const element = document.createElementNS(svgNS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

// Coordinates are in the figure's viewBox, independent of its size in the widget.
function followPointer(target, graphic, horizontal, vertical) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function reset() {
    graphic.style.removeProperty('--ow-look-x');
    graphic.style.removeProperty('--ow-look-y');
  }
  target.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || reduced.matches || target.closest('button:disabled')) {
      reset();
      return;
    }
    const box = target.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const fraction = (value, start, size) => Math.max(-1, Math.min(1, (value - start) / size * 2 - 1));
    graphic.style.setProperty('--ow-look-x', (horizontal * fraction(event.clientX, box.left, box.width)).toFixed(2) + 'px');
    graphic.style.setProperty('--ow-look-y', (vertical * fraction(event.clientY, box.top, box.height)).toFixed(2) + 'px');
  }, { passive: true });
  target.addEventListener('pointerleave', reset);
  target.addEventListener('pointercancel', reset);
}

function drawClock(figure, minute, meetingMinute) {
  const cx = 30.5;
  const cy = 37.2;
  const value = Number.isFinite(minute) ? Math.floor(minute) : 625;
  const clockMinute = ((value % 720) + 720) % 720;
  const face = svgNode('g', { class: 'ow-clock-hands', fill: 'none', 'stroke-linecap': 'round' });
  const hand = (length, angle, weight) => svgNode('path', {
    d: 'M' + cx + ' ' + cy + 'v-' + length,
    transform: 'rotate(' + angle + ' ' + cx + ' ' + cy + ')',
    stroke: '#293744',
    'stroke-width': weight
  });
  if (Number.isFinite(meetingMinute)) {
    face.append(svgNode('path', {
      d: 'M30.5 26.9v2',
      transform: 'rotate(' + ((meetingMinute % 60) * 6) + ' ' + cx + ' ' + cy + ')',
      stroke: '#AD6530',
      'stroke-width': 1.9
    }));
  }
  face.append(hand(5, clockMinute / 2, 1.9), hand(7.9, (clockMinute % 60) * 6, 1.65));
  face.append(svgNode('circle', { cx, cy, r: 1.1, fill: '#293744' }));
  figure.append(face);
}

export function createCompanion(pose, { urgent = false, minute, meetingMinute } = {}) {
  const state = poses.has(pose) ? pose : 'idle';
  const graphic = svgNode('svg', {
    class: 'ow-day-pet ow-companion',
    viewBox: '0 0 64 64',
    'data-pose': state,
    'aria-hidden': 'true',
    focusable: 'false'
  });
  if (urgent) graphic.dataset.urgent = 'true';

  const ring = svgNode('g', { class: 'ow-companion-ring' });
  const figure = svgNode('g', { class: 'ow-companion-gesture' });
  figure.append(svgNode('use', { href: sprite.href + '#pet-' + state }));
  if (state === 'alarm') {
    graphic.style.setProperty('--ow-default-hands', '0');
    drawClock(figure, minute, meetingMinute);
  }
  if (state === 'book') {
    // A printed leaf lifts from the right and falls onto the left page.
    figure.append(svgNode('path', {
      class: 'ow-companion-page',
      d: 'M28.4 37.2q7.7-3.8 16-3l-.8 10.9q-7.6-.7-15.3 3.7Z',
      fill: '#F4F1FF', stroke: '#807BAA', 'stroke-width': '1.25', 'stroke-linejoin': 'round'
    }));
  }
  ring.append(figure);
  graphic.append(ring);
  followPointer(graphic, graphic, 1.8, 1.15);
  return graphic;
}

// The original bitmap remains the only visible content until hover or keyboard focus.
export function bindBrandPeek(homeButton) {
  const image = homeButton?.querySelector('img');
  if (!image || homeButton.classList.contains('ow-brand-peek')) return;
  const mark = document.createElement('span');
  mark.className = 'ow-brand-mark';
  image.replaceWith(mark);
  mark.append(image);
  const overlay = svgNode('svg', {
    class: 'ow-brand-overlay', viewBox: '0 0 42 40', 'aria-hidden': 'true', focusable: 'false'
  });
  overlay.append(svgNode('path', {
    class: 'ow-brand-fold', d: 'M21.2 8.7q3.3-1.1 6.4 2.8', fill: 'none',
    stroke: '#ECE7FF', 'stroke-linecap': 'round', 'stroke-width': 1.25
  }));
  const eyes = svgNode('g', { class: 'ow-brand-eyes', fill: '#F1EDFF' });
  eyes.append(
    svgNode('ellipse', { cx: '15.7', cy: '21.3', rx: '1.2', ry: '1.75' }),
    svgNode('ellipse', { cx: '19.7', cy: '20.7', rx: '1.18', ry: '1.75' })
  );
  overlay.append(eyes);
  mark.append(overlay);
  homeButton.classList.add('ow-brand-peek');
  followPointer(homeButton, eyes, .65, .5);
}
