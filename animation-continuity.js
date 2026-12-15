'use strict';
(() => {
 const board=document.querySelector('#board'), active=new Map(), pending=[];
 let scheduled=false,advertising=false;
 const animations=n=>n&&n.getAnimations().some(a=>a.playState==='running'||a.playState==='pending');
 function refresh(){
  for(const [id,clones] of active){
   const tray=board.querySelector('[data-tray="'+id+'"]');
   if(!clones.some(n=>n.isConnected)&&![...(tray?.querySelectorAll('.coin')||[])].some(animations))active.delete(id);
  }
 }
 function selection(){board.querySelectorAll('[data-tray]').forEach(t=>{const id=+t.dataset.tray,chosen=id===selected,values=state.trays[id];t.classList.toggle('selected',chosen);t.querySelectorAll('.coin:not(.merging)').forEach((c,i)=>c.classList.toggle('lifted',chosen&&values.slice(i).every(v=>v===values.at(-1))));});}
 window.setBoardMarkup=markup=>{
  refresh();const template=document.createElement('template');template.innerHTML=markup;
  const old=new Map([...board.children].map(t=>[+t.dataset.tray,t]));
  const retained=[];
  for(const node of [...template.content.children]){const id=+node.dataset.tray;retained.push(active.has(id)&&old.has(id)?old.get(id):node);}
  const keep=new Set(retained);
  for(const node of [...board.children])if(!keep.has(node))node.remove();
  for(const node of retained)board.append(node);
  selection();
 };
 // Rendering another tray must never cancel existing visual jobs.
 window.clearFlights=()=>{};
 const originalRender=window.render;
 window.render=function(){
  const locked=[...board.querySelectorAll('.locked')].map(t=>({id:t.dataset.tray,lock:t.querySelector('.lock')?.cloneNode(true)}));
  originalRender();selection();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(const {id,lock} of locked){const t=board.querySelector('[data-tray="'+id+'"]');if(!t||t.classList.contains('locked'))continue;
   t.animate([{filter:'brightness(1)'},{filter:'brightness(1.7)',offset:.35},{filter:'brightness(1)'}],{duration:750});
   if(lock){const r=t.getBoundingClientRect();Object.assign(lock.style,{position:'fixed',left:(r.left+r.width/2-19)+'px',top:(r.top+r.height/2-22)+'px',zIndex:150,pointerEvents:'none'});document.body.append(lock);lock.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'translateY(-40px) scale(.6) rotate(15deg)'}],{duration:650,fill:'forwards'}).finished.catch(()=>{}).then(()=>lock.remove());}
  }
 };
 function run(job){const before=new Set(flightClones);job.action();const clones=flightClones.filter(c=>!before.has(c));for(const id of job.ids)active.set(id,clones);schedule();}
 function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(function tick(){refresh();if(!advertising){for(let i=0;i<pending.length;){const j=pending[i];if(j.ids.some(id=>active.has(id))){i++;continue;}pending.splice(i,1);run(j);}}
  if(active.size||pending.length||advertising)requestAnimationFrame(tick);else scheduled=false;
 });}
 function enqueue(ids,action){refresh();const job={ids,action};if(advertising||ids.some(i=>active.has(i))){pending.push(job);schedule();}else run(job);}
 const move=window.flyMove;
 window.flyMove=(from,to)=>{selected=-1;selection();enqueue([from,to],()=>move(from,to));};
 const deal=window.dealAnimated;
 window.dealAnimated=()=>enqueue(Array.from({length:15},(_,i)=>i),()=>{advertising=true;Native.beforeDeal(()=>{advertising=false;const before=new Set(flightClones);deal();const clones=flightClones.filter(c=>!before.has(c));for(let i=0;i<15;i++)active.set(i,clones);schedule();});});
 document.querySelector('#deal').onclick=window.dealAnimated;
 const extra=window.openExtra;window.openExtra=free=>enqueue([14],()=>extra(free));
})();
