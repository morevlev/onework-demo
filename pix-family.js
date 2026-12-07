// The aperture in Loop and the saddle in Pebble are visible even in silhouette.
const bodies = {
  drop:'M13 44C12 35 17 30 23 25C32 18 34 8 44 7C48 6 50 9 48 13C44 20 50 23 54 30C63 45 53 55 38 55C25 56 15 54 13 44Z',
  pebble:'M4 42C4 33 11 18 19 17C26 16 26 26 33 26C41 26 42 13 50 16C58 19 62 35 60 43C57 54 47 54 32 54C17 55 5 54 4 42Z',
  loop:'M9 43C7 33 11 19 21 12C31 4 45 5 51 12C58 20 56 29 51 29C47 29 47 23 44 20C40 16 33 18 29 24C24 31 27 35 33 35C39 35 45 30 51 32C59 34 60 42 55 48C46 59 13 59 9 43Z'
};
const palettes = {
  honey:['#ffc77b','#ffd9ca'], mint:['#9edfc6','#f8c5b6'],
  lilac:['#cbbbf3','#f6c6d6'], sky:['#adcff0','#f4caba']
};
const tempos = ['soft','bright','quiet'];
const storageKey = 'onework.avatar.v1';
export const family = [
  {v:1,shape:'drop',tone:'honey',tempo:'soft',name:'Лумо'},
  {v:1,shape:'pebble',tone:'mint',tempo:'quiet',name:'Мори'},
  {v:1,shape:'loop',tone:'lilac',tempo:'bright',name:'Уна'}
];
export const descriptions = {
  drop:'Перекатывается навстречу',
  pebble:'Привстаёт, чтобы услышать',
  loop:'Качает мягкой петелькой'
};
export function validAvatar(a) {
  return a?.v===1 && Object.hasOwn(bodies,a.shape) && Object.hasOwn(palettes,a.tone)
    && tempos.includes(a.tempo) && typeof a.name==='string' && a.name.trim().length>0 && a.name.length<=24;
}
export function selectedAvatar() {
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey));
    if (validAvatar(saved)) return saved;
  } catch {}
  return family[0];
}
export function saveAvatar(a) {
  if (!validAvatar(a)) throw new Error('Invalid avatar');
  localStorage.setItem(storageKey,JSON.stringify(a));
}
// Explicit matches win. Other words choose a reproducible combination.
export function generateAvatar(description) {
  const words=description.trim().toLowerCase();
  let hash=2166136261;
  for (const char of words) hash=Math.imul(hash^char.charCodeAt(0),16777619)>>>0;
  const shape=/петл|кольц|уна/.test(words)?'loop':/кам|широк|мори/.test(words)?'pebble':/капл|лумо/.test(words)?'drop':family[hash%3].shape;
  const tone=/мят|зел/.test(words)?'mint':/медов|мёд|янтар|ж[её]лт/.test(words)?'honey':/сирен|лилов|фиолет/.test(words)?'lilac':/голуб|небес|син/.test(words)?'sky':Object.keys(palettes)[(hash>>>8)%4];
  const tempo=/тих|спокой|медлен/.test(words)?'quiet':/бодр|шуст|быстр/.test(words)?'bright':/мягк|плав/.test(words)?'soft':tempos[(hash>>>16)%3];
  return {...family.find(a=>a.shape===shape),tone,tempo};
}
function node(tag,attrs) {
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
  return el;
}
export function avatarSvg(a,state='walk') {
  const svg=node('svg',{viewBox:'0 0 64 64',class:'pix-avatar','aria-hidden':'true','data-shape':a.shape,'data-tempo':a.tempo,'data-scene':state});
  const body=node('g',{class:'kin-body'});
  const [fill,blush]=palettes[a.tone];
  svg.append(node('ellipse',{cx:32,cy:56,rx:19,ry:2.5,fill:'#716576',opacity:.18}),body);
  body.append(node('path',{d:bodies[a.shape],fill,stroke:'#38313e','stroke-width':1.8,'stroke-linejoin':'round'}));
  const y=a.shape==='loop'?43:39;
  const face=node('g',{class:'kin-face',transform:'translate(0 '+y+')'});
  const gaze=['listen','prep','focus','book'].includes(state)?1.6:0;
  for (const x of [25,39]) {
    face.append(node('ellipse',{cx:x+gaze,cy:0,rx:2.3,ry:state==='focus'?2.1:3.3,fill:'#362e3a'}));
    face.append(node('ellipse',{cx:x+(x<32?-5:5),cy:4,rx:3.5,ry:1.9,fill:blush}));
  }
  face.append(state==='speak'||state==='alarm'?node('ellipse',{cx:32,cy:5,rx:2,ry:2.4,fill:'#493d4b'}):node('path',{d:'M29 4Q32 8 35 4',fill:'none',stroke:'#493d4b','stroke-width':1.6,'stroke-linecap':'round'}));
  body.append(face);
  return svg;
}
