import {openPixAgent} from './pix-agent.js';
import {avatarSvg,family,selectedAvatar} from './pix-family.js';
const scenes = {
  walk:'гуляет', water:'пьёт воду', focus:'в фокусе', listen:'слушает', speak:'выступает',
  lunch:'обедает', break:'отдыхает', book:'читает', prep:'готовится', alarm:'напоминает о встрече'
};
const weekdays = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const months = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
function sceneFor(pose,time) {
  if (pose === 'idle') {
    const [hour,minute] = time.split(':').map(Number);
    return (hour*60+minute)%8 < 5 ? 'walk' : 'water';
  }
  return Object.hasOwn(scenes,pose) ? pose : 'walk';
}

function inviteVisitors(host,lane) {
  const guests=document.createElement('span');
  guests.className='pix-visitors';
  guests.setAttribute('aria-hidden','true');
  lane.append(guests);
  const wait = () => 2 + Math.floor(Math.random()*2);
  let remaining = wait();
  let last;
  host.addEventListener('animationiteration',event=>{
    if (event.target !== host || event.animationName !== 'pix-journey' || --remaining > 0) return;
    remaining = wait();
    if (lane.clientWidth <= 120 || document.hidden) return;
    const count = lane.clientWidth >= 180 && Math.random() < .25 ? 2 : 1;
    const choices = family.filter(visitor=>visitor.shape !== selectedAvatar().shape);
    if (choices[0]===last) choices.reverse();
    for (let index=0; index<count; index++) {
      const [visitor] = choices.splice(Math.floor(Math.random()*choices.length),1);
      const guest = avatarSvg(visitor);
      guest.classList.add('pix-guest','pix-sprite');
      guest.style.setProperty('--guest-stop',count===2 && index===0 ? '110px' : '76px');
      guest.addEventListener('animationend',e=>{if(e.animationName==='guest-visit') guest.remove();});
      guests.append(guest);
      last = visitor;
    }
  });
}

function renderHost(button,state) {
  const avatar=selectedAvatar();
  const label='Поручение агенту '+avatar.name;
  button.replaceChildren(avatarSvg(avatar,state));
  button.setAttribute('aria-label',label);
  button.title=label+' · '+scenes[state];
}

export function updateClock(clock, time, pose, isoDate, showTime = true) {
  const state = sceneFor(pose,time);
  const visibleTime = showTime ? time : '';
  if (clock.dataset.time === visibleTime && clock.dataset.pose === state && clock.dataset.date === isoDate) return;
  let lane = clock.querySelector('.pix-lane');
  if (!lane) {
    lane = document.createElement('span');
    lane.className = 'pix-lane';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pix-host pix-sprite pix-button';
    button.setAttribute('aria-haspopup','dialog');
    button.addEventListener('click',()=>openPixAgent(button,clock.dataset.date,()=>{
      renderHost(button,clock.dataset.pose);
    }));
    lane.append(button);
    inviteVisitors(button,lane);
    clock.append(lane);
  }
  if (clock.dataset.pose !== state) {
    renderHost(lane.firstChild,state);
  }
  clock.dataset.time = visibleTime;
  clock.dataset.pose = state;
  clock.dataset.date = isoDate;
  const date = new Date(isoDate+'T12:00:00Z');
  const label = weekdays[date.getUTCDay()]+', '+date.getUTCDate()+' '+months[date.getUTCMonth()]+(showTime?', '+time:'');
  let stamp = clock.querySelector('.pix-date');
  if (!stamp) {
    stamp = document.createElement('time');
    stamp.className = 'pix-date pix-date-text';
    clock.append(stamp);
  }
  stamp.dateTime = isoDate+(showTime?'T'+time:'');
  stamp.textContent = label;
}
