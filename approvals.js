const title = 'Подтверждения запусков';

// All runs belong to the local example. The relative dates match the day of the demo.
const pipelines = [{
  stage: 'Подготовка',
  tone: 'prepare',
  name: 'Deploy',
  type: 'Валидация',
  app: 'Платежи',
  service: 'API',
  release: 'Оплата 2.8 RC',
  owner: '3 группы',
  detail: 'Сверить состав сборки перед передачей на тестовый стенд.'
}, {
  stage: 'IFT',
  tone: 'ift',
  name: 'Вычисление параметров фазы',
  type: 'Запуск',
  app: 'Финансовые операции',
  service: 'Бэкенд',
  release: '1.2.5',
  owner: '3 группы, 14 пользователей',
  detail: 'Проверить параметры интеграционного стенда перед запуском конвейера.'
}, {
  stage: 'PSI_SIGMA',
  tone: 'psi',
  name: 'Установка на ПРОМ',
  type: 'Валидация',
  app: 'Checkout',
  service: 'Java',
  release: 'Checkout 1.2.5',
  owner: 'Лена Воронова',
  detail: 'Проверить результаты приёмки для рабочего окружения.'
}, {
  stage: 'PROM',
  tone: 'prom',
  name: 'Deploy',
  type: 'Запуск',
  app: 'Платежи',
  service: 'API',
  release: 'Оплата 2.8 RC',
  owner: '3 группы, 14 пользователей',
  detail: 'Сверить согласования на размещение дистрибутива в рабочем окружении.'
}, {
  stage: 'IFT',
  tone: 'ift',
  name: 'Вычисление параметров фазы',
  type: 'Запуск',
  app: 'Финансовые операции',
  service: 'Бэкенд',
  release: '1.2.4',
  owner: '14 пользователей',
  detail: 'Сверить версию контракта и конфигурацию для прогона тестов.'
}, {
  stage: 'PSI_SIGMA',
  tone: 'sigma',
  name: 'Установка на ПРОМ',
  type: 'Запуск',
  app: 'Checkout',
  service: 'Java',
  release: 'Checkout 1.2.4',
  owner: '3 группы',
  detail: 'Проверить зависимости релиз-кандидата и доступность окружения.'
}];
const dayLabels = ['Сегодня', 'Вчера', '22 ноября', '21 ноября', '20 ноября', '19 ноября', '18 ноября', '17 ноября', '16 ноября'];
const runs = Array.from({
  length: 16
}, (_, i) => {
  const pipeline = pipelines[i % pipelines.length];
  const day = Math.floor((i + 1) / 2);
  const time = i === 0 ? '10:17' : i % 2 ? '16:40' : '10:40';
  return {
    ...pipeline,
    id: 'RUN-' + (4816 - i),
    when: dayLabels[day] + ', ' + time
  };
});
const filters = [{
  key: 'type',
  name: 'Тип',
  all: 'Все типы'
}, {
  key: 'stage',
  name: 'Этап',
  all: 'Все этапы'
}, {
  key: 'app',
  name: 'Приложение',
  all: 'Все приложения'
}, {
  key: 'service',
  name: 'Сервис',
  all: 'Все сервисы'
}, {
  key: 'release',
  name: 'Релиз-кандидат',
  all: 'Все версии'
}];
function node(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}
function button(className, label, onClick) {
  const element = node('button', className, label);
  element.type = 'button';
  element.addEventListener('click', onClick);
  return element;
}
function runRow(run, onSelect) {
  const row = onSelect ? button('ow-ap-row', '', () => onSelect(run)) : node('div', 'ow-ap-row');
  if (onSelect) row.setAttribute('aria-label', [run.name, run.stage, run.release, run.when, run.id].join(', '));
  const heading = node('span', 'ow-ap-heading');
  heading.append(node('span', 'ow-ap-tag ow-ap-tag--' + run.tone, run.stage), node('span', 'ow-ap-name', run.name), node('span', 'ow-ap-kind', run.type));
  const meta = node('span', 'ow-ap-meta');
  const version = node('span', 'ow-ap-version');
  version.append(node('span', 'ow-ap-muted', 'РК '), document.createTextNode(run.release));
  meta.append(version, node('span', 'ow-ap-system', run.service + ' / ' + run.app));
  const owner = node('span', 'ow-ap-owner', run.owner);
  if (/групп|пользовател/.test(run.owner)) owner.classList.add('ow-ap-owner--group');
  row.append(heading, meta, owner, node('span', 'ow-ap-time', run.when));
  return row;
}

// The shared widget shell provides the clickable/focusable surface and the title.
export function renderApprovalsCard(size) {
  const content = node('div', 'ow-ap-card');
  const preview = size === 'T' ? runs.slice(0, 3) : runs;
  preview.forEach(run => content.append(runRow(run)));
  return content;
}
export function openApprovals(ui) {
  const selection = Object.fromEntries(filters.map(({
    key
  }) => [key, new Set()]));
  let oldestFirst = false;
  let lastUpdate = 'Обновлено только что';
  function openList(focusRun) {
    const content = node('div', 'ow-ap-dialog');
    const toolbar = node('div', 'ow-ap-toolbar');
    const chips = node('div', 'ow-ap-filters');
    const freshness = node('span', 'ow-ap-refresh');
    const updateLabel = node('span', 'ow-ap-muted', lastUpdate);
    const reset = button('ow-ap-link', 'Сбросить', () => {
      Object.values(selection).forEach(values => values.clear());
      closeMenu();
      draw();
      controls.get('type').focus();
    });
    reset.setAttribute('aria-label', 'Сбросить фильтры');
    const refresh = button('ow-ap-link', 'Обновить', () => {
      lastUpdate = 'Обновлено только что';
      updateLabel.textContent = lastUpdate;
      announcement.textContent = 'Список обновлён. ' + filteredRows().length + ' запусков.';
      draw();
    });
    freshness.append(updateLabel, refresh);
    const list = node('div', 'ow-ap-list');
    const announcement = node('span', 'ow-ap-sr');
    announcement.setAttribute('role', 'status');
    const controls = new Map();
    let menu, trigger;
    const listeners = new AbortController();
    function closeMenu(restoreFocus = false) {
      if (!menu) return;
      menu.remove();
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus) trigger.focus();
      menu = trigger = null;
    }
    function positionMenu() {
      if (!menu) return;
      const bounds = content.getBoundingClientRect();
      const anchor = trigger.parentElement.getBoundingClientRect();
      const width = menu.getBoundingClientRect().width;
      const preferredLeft = trigger.classList.contains('ow-ap-sort') ? anchor.right - width : anchor.left;
      const left = Math.max(bounds.left, Math.min(preferredLeft, bounds.right - width));
      menu.style.left = left - anchor.left + 'px';
    }
    function openMenu(anchor, label) {
      const same = anchor === trigger;
      closeMenu();
      if (same) return null;
      menu = node('div', 'ow-ap-menu');
      menu.role = 'group';
      menu.setAttribute('aria-label', label);
      anchor.parentElement.append(menu);
      trigger = anchor;
      trigger.setAttribute('aria-expanded', 'true');
      return menu;
    }
    function filteredRows() {
      const matches = runs.filter(run => filters.every(({
        key
      }) => selection[key].size === 0 || selection[key].has(run[key])));
      return oldestFirst ? matches.reverse() : matches;
    }
    function draw() {
      const matches = filteredRows();
      list.replaceChildren();
      for (const {
        name,
        key
      } of filters) {
        const values = [...selection[key]];
        const control = controls.get(key);
        control.textContent = values.length ? values.length === 1 ? values[0] : name + ' (' + values.length + ')' : name;
        control.classList.toggle('ow-ap-selected', values.length > 0);
        control.setAttribute('aria-label', values.length ? name + '. Выбрано: ' + values.join(', ') : name);
      }
      reset.hidden = !filters.some(({
        key
      }) => selection[key].size);
      sort.textContent = oldestFirst ? 'Сначала старые' : 'Сначала новые';
      if (!matches.length) {
        const empty = node('div', 'ow-ap-empty');
        empty.append(node('strong', '', 'Запуски не найдены'), node('span', '', 'Измените условия или очистите фильтры.'), button('ow-ap-link', 'Очистить фильтры', () => reset.click()));
        list.append(empty);
      } else {
        matches.forEach(run => {
          const row = runRow(run, openDetail);
          row.dataset.run = run.id;
          list.append(row);
        });
      }
      positionMenu();
    }
    function showFilter(filter, anchor) {
      const box = openMenu(anchor, filter.name);
      if (!box) return;
      const {
        key
      } = filter;
      const multiple = key === 'release';
      const values = [...new Set(runs.map(run => run[key]))];
      const search = multiple ? node('input', 'ow-ap-search') : null;
      const options = node('div', 'ow-ap-options');
      if (search) {
        search.type = 'search';
        search.placeholder = 'Номер версии';
        search.setAttribute('aria-label', 'Номер версии');
        box.append(search);
      }
      box.append(options);
      const populate = () => {
        options.replaceChildren();
        const query = search?.value.toLowerCase().trim() || '';
        if (!query) {
          const all = button('ow-ap-option', filter.all, () => {
            selection[key].clear();
            closeMenu(true);
            draw();
          });
          all.setAttribute('aria-pressed', String(selection[key].size === 0));
          options.append(all);
        }
        const filtered = values.filter(value => value.toLowerCase().includes(query));
        if (!filtered.length) options.append(node('span', 'ow-ap-none', 'Версия не найдена'));
        for (const value of filtered) {
          if (multiple) {
            const item = node('label', 'ow-ap-option ow-ap-check');
            const checkbox = node('input');
            checkbox.type = 'checkbox';
            checkbox.checked = selection[key].has(value);
            checkbox.addEventListener('change', () => {
              if (checkbox.checked) selection[key].add(value);else selection[key].delete(value);
              draw();
              announcement.textContent = 'Запусков: ' + filteredRows().length;
              options.querySelector('button')?.setAttribute('aria-pressed', String(!selection[key].size));
            });
            item.append(checkbox, document.createTextNode(value));
            options.append(item);
          } else {
            const item = button('ow-ap-option', value, () => {
              selection[key].clear();
              selection[key].add(value);
              closeMenu(true);
              draw();
              announcement.textContent = 'Запусков: ' + filteredRows().length;
            });
            item.setAttribute('aria-pressed', String(selection[key].has(value)));
            options.append(item);
          }
        }
        positionMenu();
      };
      populate();
      if (search) {
        search.addEventListener('input', populate);
        search.focus();
      } else options.firstElementChild?.focus();
    }
    function menuButton(className, label, onOpen) {
      const wrap = node('span', 'ow-ap-menu-wrap');
      const control = button(className, label, () => onOpen(control));
      control.setAttribute('aria-expanded', 'false');
      wrap.append(control);
      return {
        wrap,
        control
      };
    }
    for (const filter of filters) {
      const {
        wrap,
        control
      } = menuButton('ow-ap-chip', filter.name, anchor => showFilter(filter, anchor));
      controls.set(filter.key, control);
      chips.append(wrap);
    }
    const {
      wrap: sortWrap,
      control: sort
    } = menuButton('ow-ap-sort', 'Сначала новые', anchor => {
      const box = openMenu(anchor, 'Сортировка запусков');
      if (!box) return;
      box.append(node('span', 'ow-ap-menu-title', 'Сортировать'));
      for (const [label, value] of [['Сначала новые', false], ['Сначала старые', true]]) {
        const item = button('ow-ap-option', label, () => {
          oldestFirst = value;
          closeMenu(true);
          draw();
        });
        item.setAttribute('aria-pressed', String(value === oldestFirst));
        box.append(item);
      }
      positionMenu();
      box.querySelector('[aria-pressed=true]').focus();
    });
    sortWrap.classList.add('ow-ap-sort-wrap');
    chips.append(reset);
    toolbar.append(chips, freshness, sortWrap);
    content.append(toolbar, list, announcement);
    draw();
    window.addEventListener('resize', positionMenu, {
      signal: listeners.signal
    });
    document.addEventListener('pointerdown', event => {
      if (menu && !trigger.parentElement.contains(event.target)) closeMenu();
    }, {
      signal: listeners.signal
    });
    content.addEventListener('keydown', event => {
      if (menu && event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeMenu(true);
      }
    }, true);

    // A detail view replaces this dialog. Remove document listeners before either exit.
    function openDetail(run) {
      closeMenu();
      listeners.abort();
      const detail = node('div', 'ow-ap-detail');
      detail.append(node('p', 'ow-ap-id', run.id), node('h2', '', run.name), node('p', 'ow-ap-description', run.detail));
      const values = node('dl', 'ow-ap-values');
      for (const [name, value] of [['Тип', run.type], ['Этап', run.stage], ['Релиз-кандидат', run.release], ['Приложение', run.app], ['Сервис', run.service], ['Участники', run.owner], ['Обновлено', run.when]]) {
        values.append(node('dt', '', name), node('dd', '', value));
      }
      const back = button('back', 'Назад', () => openList(run.id));
      detail.prepend(back);
      detail.append(values);
      ui.modal({
        title: 'Подтверждение запуска',
        content: detail
      });
    }
    ui.modal({
      title,
      content,
      onClose: () => listeners.abort()
    });
    if (focusRun) list.querySelector('[data-run="' + focusRun + '"]')?.focus();
  }
  openList();
}
