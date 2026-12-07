// Snap the pointer's horizontal and vertical displacement to supported grid spans.
const spans = {S:[1,1], M:[2,1], L:[2,2], T:[1,2], W:[3,1], F:[4,1]};
export function resizeHandle(card, item, original, commit) {
  const handle = document.createElement('button');
  handle.type = 'button';
  handle.className = 'resize-handle';
  handle.setAttribute('aria-label', 'Изменить размер виджета');
  handle.title = 'Потяните за угол или используйте стрелки';
  const sizes = [...new Set(['S','M','L',original])];
  let drag;
  function preview(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const col = drag.col + (event.clientX-drag.x)/drag.unitX;
    const row = drag.row + (event.clientY-drag.y)/drag.unitY;
    const score = size => (spans[size][0]-col)**2 + (spans[size][1]-row)**2;
    drag.size = sizes.reduce((a,b)=>score(a)<=score(b)?a:b,item.size);
    card.dataset.size = drag.size;
  }
  handle.onpointerdown = e => {
    if(e.button!==0)return;
    const rect=card.getBoundingClientRect(), [col,row]=spans[item.size];
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,col,row,unitX:Math.max(64,rect.width/col),unitY:rect.height/row,size:item.size};
    handle.setPointerCapture(e.pointerId);
    card.classList.add('resizing');
    e.preventDefault();
  };
  handle.onpointermove=preview;
  handle.onpointercancel=()=>{drag=null;card.dataset.size=item.size;card.classList.remove('resizing')};
  handle.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    preview(e);
    const next=drag.size;
    drag=null;card.classList.remove('resizing');
    if(next!==item.size)commit(next);
  };
  handle.onkeydown=e=>{
    const dir={ArrowLeft:-1,ArrowDown:1,ArrowUp:-1,ArrowRight:1}[e.key];
    if(!dir)return;
    e.preventDefault();const index=sizes.indexOf(item.size)+dir;
    if(sizes[index])commit(sizes[index]);
  };
  return handle;
}
