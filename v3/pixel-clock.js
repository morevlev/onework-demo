import {openPixAgent} from './pix-agent.js';
// One paper character, drawn on the same square grid in every pose.
// # outlines the sheet and its shoes, + is paper, * marks its folded corner.
const sheet = [
  '.##########.....',
  '#+++++++++*#....',
  '#+++++++++**#...',
  '#+++++++++***#..',
  '#+++++++++****#.',
  '#+++++++++#####.',
  '#+++++++++++++#.',
  '#+++++++++++++#.',
  '#+++++++++++++#.',
  '#+++++++++++++#.',
  '#+++++++++++++#.',
  '#+++++++++++++#.',
  '.#############..'
];
const expressions = {
  idle:  ['##...##','.#...#.','.......','.#...#.','..###..'],
  focus: ['.......','##...##','.......','..#..#.','...##..'],
  speak: ['##...##','.#...#.','.......','..###..','...#...'],
  break: ['.#..#.','#....#','......','..##..']
};
// These small props follow the workbook character in assets/companion.svg.
const poses = {
  walk:   {name:'прогуливается', prop:['....#','...##','###..'], x:16, y:9},
  water:  {name:'пьёт воду', prop:['#####','#+++#','#***#','#***#','.###.'], x:14,y:9},
  focus:  {name:'работает за ноутбуком', prop:['..######','..#****#','..#****#','.######.','#######.'], x:12,y:12},
  listen: {name:'слушает встречу', prop:['....#######','...#.......#','..#.........#','.#...........#','.#...........#','###.........###','#*#.........#*#','###.........###'],x:2,y:1},
  speak:  {name:'ведёт встречу', prop:['.#...','#####','##+##','#####','..#..'], x:16,y:7},
  lunch:  {name:'обедает', prop:['.....#','....#','......','#######','#*****#','.#####.'],x:12,y:10},
  break:  {name:'разминается', prop:['#.................#','##...............##','.##.............##','..##...........##'],x:0,y:6},
  book:   {name:'читает', prop:['###...###','#++#.#++#','#++###++#','#+++#+++#','#########'],x:7,y:12},
  prep:   {name:'готовит материалы', prop:['......##','.....#*#','###.#*#.','#++###..','#####...'],x:11,y:11},
  alarm:  {name:'напоминает о встрече',prop:['..##........##','.####......####','...#........#..'],x:2,y:0}
};
const numbers = {
  '0':['01110','10001','10001','10001','10001','10001','01110'],
  '1':['00100','01100','00100','00100','00100','00100','01110'],
  '2':['01110','10001','00001','00010','00100','01000','11111'],
  '3':['11110','00001','00001','01110','00001','00001','11110'],
  '4':['00010','00110','01010','10010','11111','00010','00010'],
  '5':['11111','10000','10000','11110','00001','00001','11110'],
  '6':['01110','10000','10000','11110','10001','10001','01110'],
  '7':['11111','00001','00010','00100','01000','01000','01000'],
  '8':['01110','10001','10001','01110','10001','10001','01110'],
  '9':['01110','10001','10001','01111','00001','00001','01110'],
  ':':['0','0','1','0','1','0','0']
};
Object.assign(numbers,{
  'П':['11111','10001','10001','10001','10001','10001','10001'],
  'Н':['10001','10001','10001','11111','10001','10001','10001'],
  'В':['11110','10001','10001','11110','10001','10001','11110'],
  'Т':['11111','00100','00100','00100','00100','00100','00100'],
  'С':['01111','10000','10000','10000','10000','10000','01111'],
  'Р':['11110','10001','10001','11110','10000','10000','10000'],
  'Ч':['10001','10001','10001','01111','00001','00001','00001'],
  'Б':['11111','10000','10000','11110','10001','10001','11110'],
  'А':['01110','10001','10001','11111','10001','10001','10001'],
  'Г':['11111','10000','10000','10000','10000','10000','10000'],
  'Д':['00110','01010','01010','01010','01010','11111','10001'],
  'Е':['11111','10000','10000','11110','10000','10000','11111'],
  'И':['10001','10011','10011','10101','11001','11001','10001'],
  'Й':['01010','00100','10001','10011','10101','11001','10001'],
  'К':['10001','10010','10100','11000','10100','10010','10001'],
  'Л':['00111','01001','01001','01001','01001','01001','10001'],
  'М':['10001','11011','10101','10101','10001','10001','10001'],
  'О':['01110','10001','10001','10001','10001','10001','01110'],
  'У':['10001','10001','10001','01111','00001','00010','11100'],
  'Ф':['00100','01110','10101','10101','01110','00100','00100'],
  'Ю':['10110','10101','10101','11101','10101','10101','10110'],
  'Я':['01111','10001','10001','01111','00101','01001','10001'],
  ',':['00','00','00','00','00','01','01','10'],
  '.':['0','0','0','0','0','0','1'],
  ' ':['00']
});
Object.assign(numbers,{
  'Ж':['10101','10101','01110','00100','01110','10101','10101'],
  'Х':['10001','10001','01010','00100','01010','10001','10001'],
  'Ц':['10010','10010','10010','10010','10010','11111','00001'],
  'Ш':['10101','10101','10101','10101','10101','10101','11111'],
  'Ы':['10001','10001','10001','11101','10101','10101','11101'],
  'Ь':['10000','10000','10000','11110','10001','10001','11110']
});
const ns = 'http://www.w3.org/2000/svg';
function svg(name, attributes) {
  const node = document.createElementNS(ns,name);
  for (const [key,value] of Object.entries(attributes)) node.setAttribute(key,value);
  return node;
}
function pixels(rows, symbol, size = 1) {
  const cells = [];
  rows.forEach((row,y) => [...row].forEach((cell,x) => {
    if (cell === symbol) cells.push(`M${x} ${y}h${size}v${size}h-${size}z`);
  }));
  return cells.join('');
}
function sprite(parent, rows, x, y) {
  const group = svg('g',{transform:`translate(${x} ${y})`});
  for (const [symbol,shade] of [['#','ink'],['+','paper'],['*','fold']]) {
    const d = pixels(rows,symbol);
    if (d) group.append(svg('path',{d,class:'clock-'+shade}));
  }
  parent.append(group);
}
const weekdays = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const months = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
// Small letterforms sit on the same baseline as the clock digits.
Object.assign(numbers,{
  а:['0000','0000','0110','0001','0111','1001','0111'],
  б:['0011','0100','1000','1110','1001','1001','0110'],
  в:['0000','0000','1110','1001','1110','1001','1110'],
  г:['0000','0000','1111','1000','1000','1000','1000'],
  д:['00000','00000','00110','01010','01010','10010','11111','10001'],
  е:['0000','0000','0110','1001','1111','1000','0111'],
  и:['0000','0000','1001','1011','1101','1001','1001'],
  й:['0110','0000','1001','1011','1101','1001','1001'],
  к:['0000','0000','1001','1010','1100','1010','1001'],
  л:['0000','0000','0011','0101','0101','0101','1001'],
  м:['00000','00000','10001','11011','10101','10001','10001'],
  н:['0000','0000','1001','1001','1111','1001','1001'],
  о:['0000','0000','0110','1001','1001','1001','0110'],
  п:['0000','0000','1111','1001','1001','1001','1001'],
  р:['0000','0000','1110','1001','1001','1110','1000','1000'],
  с:['0000','0000','0111','1000','1000','1000','0111'],
  т:['00000','00000','11111','00100','00100','00100','00100'],
  ф:['00100','00100','01110','10101','10101','01110','00100','00100'],
  ю:['00000','00000','10010','10101','11101','10101','10010'],
  я:['0000','0000','0111','1001','0111','0101','1001']
});

function sceneFor(pose,time) {
  if (pose === 'idle') {
    const [hour,minute] = time.split(':').map(Number);
    return (hour*60+minute)%8 < 5 ? 'walk' : 'water';
  }
  return Object.hasOwn(poses,pose) ? pose : 'walk';
}

function character(state, guest) {
  const info = poses[state];
  const figure = svg('g',{transform:'translate(0 1) scale(1.55)'});
  const body = svg('g',{class:'clock-polya'});
  figure.append(body);
  sprite(body,sheet,2,2);
  for (const [part,x] of [['rear',5],['front',12]]) {
    const foot = svg('g',{class:'clock-foot foot-'+part});
    sprite(foot,['##.','###'],x,15);
    body.append(foot);
  }
  if (guest) {
    const restingFeet = svg('g',{class:'guest-resting-feet'});
    sprite(restingFeet,['##.....##.','###....###'],5,15);
    body.append(restingFeet);
  }
  const face = svg('g',{class:'clock-face'});
  sprite(face,expressions[state] || expressions.idle,5,8);
  body.append(face);
  if (!guest) {
    const smile = svg('g',{class:'pix-smile'});
    sprite(smile,['.#...#.','#.#.#.#','.......','#.....#','.#####.'],5,8);
    body.append(smile);
  }
  const gesture = svg('g',{class:'clock-gesture'});
  sprite(gesture,info.prop,info.x,info.y);
  body.append(gesture);
  if (state === 'alarm') sprite(body,['.###.','#.+.#','#.###','#...#','.###.'],6,11);
  return figure;
}

function pixSprite(state, guest = false) {
  const figure = svg('svg',{viewBox:'0 0 35 30','aria-hidden':'true',
    class:guest ? 'pix-sprite pix-guest' : 'pix-avatar'});
  figure.append(character(state,guest));
  return figure;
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
    button.setAttribute('aria-label','Попросить Пикса');
    button.title = 'Попросить Пикса';
    button.addEventListener('click',()=>openPixAgent(button,clock.dataset.date));
    lane.append(button);
    clock.append(lane);
  }
  if (clock.dataset.pose !== state) {
    lane.firstChild.replaceChildren(pixSprite(state));
    lane.querySelector('.pix-guest')?.remove();
    if (state === 'listen' || state === 'speak') lane.append(pixSprite('walk',true));
  }
  clock.dataset.time = visibleTime;
  clock.dataset.pose = state;
  clock.dataset.date = isoDate;
  const date = new Date(isoDate+'T12:00:00Z');
  const label = weekdays[date.getUTCDay()]+', '+date.getUTCDate()+' '+months[date.getUTCMonth()]+(showTime?', '+time:'');
  let stamp = clock.querySelector('.pix-date');
  if (!stamp) {
    stamp = document.createElement('time');
    stamp.className = 'pix-date';
    clock.append(stamp);
  }
  stamp.dateTime = isoDate+(showTime?'T'+time:'');
  const display = svg('svg',{'aria-hidden':'true',class:'clock-readout'});
  let x = 0;
  for (const symbol of label) {
    const rows = numbers[symbol] || numbers[' '];
    display.append(svg('path',{class:'clock-digit',transform:'translate('+x+' 0)',d:pixels(rows,'1',.84)}));
    x += rows[0].length+1;
  }
  display.setAttribute('viewBox','0 0 '+(x-1)+' 8');
  display.style.width = (x*2)+'px';
  const accessible = document.createElement('span');
  accessible.className = 'pix-date-text';
  accessible.textContent = label;
  stamp.replaceChildren(display,accessible);
}
