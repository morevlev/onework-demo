// Artwork positions inside the 20 px Figma icon slot.
const artwork = {
  "Notification": [
    "imgIoNotification",
    "5.47% 10%"
  ],
  "Support": [
    "imgIoSupport1",
    "8.77% 9.06% 9.32% 9%"
  ],
  "Migration": [
    "imgIoMigration",
    "17.32% 1.97% 22.15% 1.97%"
  ],
  "More": [
    "imgIoMore",
    "39% 5% 38.5% 5%"
  ],
  "DevOps": [
    "imgIoDevOps",
    "16.14% 5% 16.15% 5%"
  ],
  "Resource": [
    "imgIoResources",
    "8.35% 8.34%"
  ],
  "InSourceHub": [
    "imgIoInsource",
    "8.5% 5% 5.25% 5%"
  ],
  "Jenkins": [
    "imgIoJenkins",
    "18.5% 5.15% 15.33% 5.37%"
  ],
  "MApp": [
    "imgIoMapp",
    "5%"
  ],
  "Tyz": [
    "imgIoTyz",
    "5% 8%"
  ],
  "People": [
    "imgIoPeople",
    "11.5% 5% 13.5% 5%"
  ],
  "Template": [
    "imgIoTemplate",
    "10%"
  ],
  "Artifact": [
    "imgIoArtifact",
    "5% 8.5%"
  ],
  "Test": [
    "imgIoTest",
    "5% 10.75%"
  ],
  "Stand": [
    "imgIoStand",
    "15% 5% 16.25% 5%"
  ],
  "Conveyor": [
    "imgIoConveyor",
    "12.5% 5% 13.55% 5%"
  ],
  "Repository": [
    "imgIoRepository",
    "5%"
  ],
  "Wiki": [
    "imgIoWiki",
    "7% 6.5% 7.2% 6%"
  ],
  "Task": [
    "imgIoTask",
    "5% 17.5%"
  ],
  "Releases": [
    "imgIoReleases",
    "8% 8% 7.5% 8%"
  ]
};
const modules = ['Releases','Task','Wiki','Repository','Conveyor','Stand','Test','Artifact','Template','People','Tyz','MApp','Jenkins','Resource','DevOps','More','Migration'];
const optional = ['People','Tyz','Jenkins','DevOps','Migration'];

export function renderRail({services, actions, utility, visible = [], avatarSrc, showTools = true, showAvatar = true}) {
  const nav = document.querySelector('#services'), footer = document.querySelector('#rail-bottom');
  const tip = document.createElement('span');
  tip.className = 'rail-tip'; tip.hidden = true;
  document.body.append(tip);
  let timer;
  function hide(){clearTimeout(timer);tip.hidden=true}
  function item(id, label, handler) {
    const link = typeof handler === 'string';
    const b = document.createElement(link ? 'a' : 'button');
    b.className = 'rail-button'; b.setAttribute('aria-label',label); b.dataset.module=id;
    if(link) b.href=handler;
    else {b.type='button';b.disabled=!handler;b.dataset.unavailable=String(!handler);if(handler)b.addEventListener('click',()=>handler(b));}
    if(id==='More') {b.id='settings-trigger';b.setAttribute('aria-controls','workspace-settings');b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false')}
    const slot=document.createElement('span'), art=document.createElement('i');
    slot.className='rail-vector';slot.setAttribute('aria-hidden','true');
    const [file,inset]=artwork[id];art.style.inset=inset;
    art.style.backgroundImage='url(./assets/menu/'+file+'.svg)';
    slot.append(art);b.append(slot);
    const show=()=>{tip.textContent=label;tip.hidden=false;tip.style.top=b.getBoundingClientRect().top+22+'px'};
    b.addEventListener('mouseenter',()=>{hide();timer=setTimeout(show,400)});
    b.addEventListener('mouseleave',hide);b.addEventListener('focus',show);b.addEventListener('blur',hide);b.addEventListener('click',hide);
    return b;
  }
  nav.replaceChildren();footer.replaceChildren();
  for(const id of modules) {
    if(id!=='More' && actions[id] && (!optional.includes(id)||visible.includes(id)))nav.append(item(id,services[id]||id,actions[id]));
  }
  if(actions.More)footer.append(item('More',services.More,actions.More));
  if(showTools)footer.append(item('Support','Справка',utility.support),item('Notification','Уведомления',utility.notifications));
  if(showAvatar){const avatar=document.createElement('button');avatar.type='button';avatar.className='avatar';avatar.setAttribute('aria-label','Личное пространство');const img=new Image();img.src=avatarSrc;img.alt='';avatar.append(img);avatar.onclick=utility.profile;footer.append(avatar)}
  nav.addEventListener('scroll',hide);document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
}

