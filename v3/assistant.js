import { clock, meetings } from './schedule.js';
import { now, isActualTime } from './demo-clock.js';
import { profiles, currentRole } from './role-brief.js';

function reply(question) {
  const profile = profiles[currentRole()];
  if (/вчера|обещ|дейли|стендап/i.test(question)) return profile.yesterday.join('. ');
  if (/работ|задач|план|сегодня/i.test(question)) {
    return profile.today.map(([,name,source]) => name + ' · ' + source).join('\n\n');
  }
  if (/встреч|расписан|календар|ближайш/i.test(question)) {
    if (isActualTime()) return 'В режиме местного времени календарь ещё не подключён.';
    const upcoming = meetings.filter(event => event.end > now()).slice(0,3);
    return upcoming.length ? upcoming.map(event => clock(event.start) + '–' + clock(event.end) + ' · ' + event.name).join('\n\n') : 'Сегодня запланированных встреч больше нет.';
  }
  return 'В этом демо я могу найти встречи, перечислить задачи вашей роли или напомнить, на чём вы остановились вчера.';
}

export function initAssistant() {
  const launcher = document.getElementById('assistant');
  const panel = document.getElementById('assistant-panel');
  const form = document.getElementById('chat-form');
  const field = form.querySelector('textarea');
  const submit = form.querySelector('button');
  const history = document.getElementById('chat-history');
  function setOpen(open) {
    panel.hidden = !open;
    launcher.hidden = open;
    launcher.setAttribute('aria-expanded',String(open));
    document.body.classList.toggle('chat-open', open);
    (open ? field : launcher).focus({preventScroll:true});
  }
  function send(question) {
    const text = question.trim();
    if (!text) return;
    for (const [speaker,message] of [['Вы',text],['Ассистент',reply(text)]]) {
      const item = document.createElement('p');
      item.className = speaker === 'Вы' ? 'chat-user' : 'chat-answer';
      item.setAttribute('aria-label',speaker);
      item.textContent = message;
      history.append(item);
    }
    field.value = '';
    submit.disabled = true;
    history.lastElementChild.scrollIntoView({block:'nearest'});
    field.focus({preventScroll:true});
  }
  launcher.onclick = () => setOpen(true);
  document.getElementById('assistant-close').onclick = () => setOpen(false);
  panel.addEventListener('keydown',event => {
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false); }
  });
  for (const button of panel.querySelectorAll('.chat-prompts button')) {
    button.onclick = () => send(button.textContent);
  }
  form.onsubmit = event => { event.preventDefault(); send(field.value); };
  field.oninput = () => {submit.disabled = !field.value.trim();};
  field.onkeydown = event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  };
}
