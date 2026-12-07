// Recognition runs only while the user has explicitly enabled the microphone.
export function bindVoice(button,input,status) {
  const Recognition=window.SpeechRecognition || window.webkitSpeechRecognition;
  let active;
  function reset() {
    active=null;
    button.setAttribute('aria-pressed','false');
    button.title='Голосовое поручение';
  }
  function cancel() {
    const session=active;
    reset();
    if (session) session.abort();
  }
  reset();
  button.addEventListener('click',()=>{
    if (active) {active.stop();return;}
    if (!Recognition) {
      status.textContent='Голосовой ввод недоступен в этом браузере. Введите поручение текстом.';
      input.focus();return;
    }
    const session=new Recognition();
    session.lang='ru-RU';
    active=session;
    button.setAttribute('aria-pressed','true');
    button.title='Остановить запись';
    status.textContent='Слушаю…';
    session.onresult=event=>{
      if (active!==session) return;
      const transcript=event.results[event.resultIndex][0].transcript.trim();
      if (!transcript) return;
      input.value=[input.value.trim(),transcript].filter(Boolean).join(' ');
      input.dispatchEvent(new Event('input',{bubbles:true}));
      status.textContent='Проверьте текст и отправьте поручение.';
      input.focus();
    };
    session.onerror=event=>{
      if (active!==session) return;
      status.textContent=({
        'not-allowed':'Разрешите доступ к микрофону в браузере.',
        'audio-capture':'Микрофон недоступен.',
        'no-speech':'Речь не распознана. Попробуйте ещё раз.'
      })[event.error] || 'Не удалось распознать речь. Попробуйте ещё раз.';
    };
    session.onend=()=>{
      if (active!==session) return;
      reset();
      if (status.textContent==='Слушаю…') status.textContent='';
    };
    try {session.start();} catch {reset();status.textContent='Не удалось включить микрофон.';}
  });
  return cancel;
}
