const storageKey = 'onework.theme';
const sun = '<circle cx="12" cy="12" r="3.6"/><path d="M12 2.8v1.8m0 14.8v1.8M2.8 12h1.8m14.8 0h1.8M5.5 5.5l1.3 1.3m10.4 10.4 1.3 1.3M5.5 18.5l1.3-1.3M17.2 6.8l1.3-1.3"/>';
const moon = '<path d="M19.8 14.3A8.25 8.25 0 0 1 9.7 4.2 8.25 8.25 0 1 0 19.8 14.3Z"/>';

export function initTheme(button) {
  const root = document.documentElement;
  const chromeColor = document.querySelector('meta[name="theme-color"]');

  function apply(theme) {
    const dark = theme === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    chromeColor?.setAttribute('content', dark ? '#171717' : '#f7f9fb');
    button.setAttribute('aria-label', 'Тёмная тема');
    button.setAttribute('aria-pressed', String(dark));
    button.title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      (dark ? sun : moon) + '</svg>';
  }

  let initial = root.dataset.theme;
  try {
    initial = localStorage.getItem(storageKey) ?? initial;
  } catch {
    // The control also works when the browser restricts local storage.
  }
  apply(initial);

  button.addEventListener('click', () => {
    apply(root.dataset.theme === 'dark' ? 'light' : 'dark');
    try {
      localStorage.setItem(storageKey, root.dataset.theme);
    } catch {
      // Keep the selected scheme for this tab.
    }
  });

  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) apply(event.newValue);
  });
}
