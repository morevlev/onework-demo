import {action,element} from './catalog.js';
import {family,avatarSvg,generateAvatar,saveAvatar} from './pix-family.js';

export function openAvatarPicker(trigger,current,onSave) {
  const panel=trigger.closest('[popover]');
  const conversation=[...panel.children];
  const editor=element('form','kin-picker');
  editor.setAttribute('aria-label','Настройки агента');
  const field=element('label','kin-field','Имя');
  const name=element('input');
  name.required=true;
  name.maxLength=24;
  name.value=current.name;
  field.append(name);

  const looks=element('fieldset','kin-looks');
  const grid=element('div','kin-grid');
  looks.append(element('legend','','Облик'),grid);
  const description=element('label','kin-field','Описание облика');
  const prompt=element('input');
  prompt.placeholder='Например, тихая мятная капля';
  prompt.maxLength=160;
  description.append(prompt);
  const footer=element('div','kin-actions');
  const status=element('span');
  status.setAttribute('role','status');
  function close() {
    panel.removeEventListener('keydown',escape,true);
    panel.replaceChildren(...conversation);
    trigger.focus();
  }
  function escape(event) {
    if (event.key==='Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }
  const cancel=action('Отменить','kin-cancel',close);
  const apply=element('button','kin-save','Сохранить');
  apply.type='submit';
  footer.append(apply,cancel);
  let index=family.findIndex(a=>a.shape===current.shape && a.tone===current.tone && a.tempo===current.tempo);
  if (index<0) index=3;
  let custom=index===3?current:null;
  function refresh() {
    [...grid.children].forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    description.hidden=index!==3;
    apply.disabled=!name.value.trim() || (index===3 && !custom);
  }
  family.forEach((avatar,i)=>{
    const button=action('','kin-option',()=>{index=i;refresh();});
    button.append(avatarSvg(avatar),element('span','',avatar.name));
    grid.append(button);
  });
  const create=action('','kin-option kin-create',()=>{index=3;refresh();prompt.focus();});
  const plus=()=>element('span','kin-plus');
  create.append(custom?avatarSvg(custom):plus(),element('span','','Создать'));
  grid.append(create);
  prompt.oninput=()=>{
    custom=prompt.value.trim()?generateAvatar(prompt.value):null;
    create.firstChild.replaceWith(custom?avatarSvg(custom):plus());
    refresh();
  };
  name.oninput=refresh;
  editor.onsubmit=event=>{
    event.preventDefault();
    if (apply.disabled) return;
    const avatar={...(index===3?custom:family[index]),name:name.value.trim()};
    try { saveAvatar(avatar); } catch { status.textContent='Не удалось сохранить облик.'; return; }
    close();
    onSave(avatar);
  };
  editor.append(field,looks,description,footer,status);
  panel.replaceChildren(editor);
  panel.addEventListener('keydown',escape,true);
  refresh();
  name.focus();
}
