'use strict';
const Coins=(()=>{
const copy=x=>JSON.parse(JSON.stringify(x));
function migrate(s){if(!s||s.version!==1)return s;if(!Number.isInteger(s.mainOpen))s.mainOpen=Math.min(14,Math.max(7,s.max-s.base+2));if(!s.produced)s.produced={};if(!Number.isFinite(s.extraUntil))s.extraUntil=s.extra?Date.now()+60000:0;return s;}
function opened(s){return s.mainOpen??Math.min(14,Math.max(7,s.max-s.base+2));}
function extraActive(s,now=Date.now()){return !!s.extra&&s.extraUntil>now;}
function available(s,i){return i<opened(s)||(i===14&&extraActive(s));}
function sourceAvailable(s,i){return available(s,i)||(i===14&&s.trays[14].length>0);}
function lost(s){for(let i=0;i<15;i++)if(available(s,i)&&s.trays[i].length<10)return false;return true;}
function initial(){let s={version:1,base:1,max:5,cycle:1,score:0,moves:0,extra:false,extraUntil:0,mainOpen:7,produced:{},trays:Array.from({length:15},()=>[])};for(let n=1;n<=5;n++){s.trays[n-1]=Array(3).fill(n);s.trays[n-1].push(n%5+1,n%5+1);}return s;}
function validate(s){return s&&s.version===1&&Number.isInteger(s.base)&&s.base>=1&&Number.isInteger(s.max)&&s.max>=s.base&&s.max-s.base<13&&Number.isInteger(s.cycle)&&s.cycle>=1&&typeof s.extra==='boolean'&&Number.isFinite(s.score)&&Number.isInteger(s.moves)&&Array.isArray(s.trays)&&s.trays.length===15&&s.trays.every((t,i)=>Array.isArray(t)&&t.length<=10&&(!t.length||sourceAvailable(s,i))&&t.every(v=>Number.isInteger(v)&&v>=s.base&&v<=s.max));}
function resetCycle(s){const base=s.max-5,kept=s.trays.flat().filter(v=>v>=base);s.base=base;s.cycle++;s.extra=false;s.extraUntil=0;s.produced={};s.trays=Array.from({length:15},()=>[]);let index=0;for(let value=base;value<=s.max;value++){let count=kept.filter(v=>v===value).length;while(count>0){const n=Math.min(10,count);s.trays[index++]=Array(n).fill(value);count-=n;}}s.mainOpen=Math.max(7,Math.min(14,index));if(index>14){s.extra=true;s.extraUntil=Date.now()+60000;}}
function merge(s,events){for(let i=0;i<15;i++){let t=s.trays[i];if(t.length!==10||!t.every(n=>n===t[0]))continue;let next=t[0]+1,fresh=next>s.max;s.score+=10*t[0];s.trays[i]=Array(fresh?1:2).fill(next);events.push({type:'merge',tray:i,value:next,fresh});s.produced[next]=(s.produced[next]||0)+1;if(s.produced[next]===2&&next>=s.base+6){let target=Math.min(14,next-s.base+2);if(target>s.mainOpen){s.mainOpen=target;events.push({type:'unlock',count:target});}}if(fresh){s.max=next;if(s.max-s.base+1>=14){resetCycle(s);events.push({type:'cycle',cycle:s.cycle});return;}}}}
function move(s,from,to){if(from===to||!sourceAvailable(s,from)||!available(s,to))return null;let a=s.trays[from],b=s.trays[to];if(!a.length||b.length>=10||(b.length&&b[b.length-1]!==a[a.length-1]))return null;let n=a[a.length-1],count=0;for(let i=a.length-1;i>=0&&a[i]===n;i--)count++;count=Math.min(count,10-b.length);a.splice(a.length-count,count);b.push(...Array(count).fill(n));s.moves++;let events=[{type:'move',from,to,count}];merge(s,events);return events;}
// Search ordinary trays for a concrete route to the next merge.
// Canonical states eliminate reversible swaps, including moving whole stacks.
function mergeRoute(s,limit=650){
 const n=opened(s),key=ts=>ts.map(t=>t.join(',')).sort().join('|');
 const ts=s.trays.slice(0,n).map(t=>t.slice()),seen=new Set([key(ts)]),queue=[{ts,d:0}];
 for(let q=0;q<queue.length&&q<limit;q++){
  let {ts,d}=queue[q];if(d>=8)continue;
  for(let a=0;a<n;a++){
   let x=ts[a];if(!x.length)continue;let v=x[x.length-1],run=1;
   while(run<x.length&&x[x.length-1-run]===v)run++;
   for(let b=0;b<n;b++){
    let y=ts[b];if(a===b||y.length===10||(y.length&&y[y.length-1]!==v)||(!y.length&&run===x.length))continue;
    let count=Math.min(run,10-y.length);
    if(y.length+count===10&&y.every(z=>z===v))return true;
    let next=ts.slice();next[a]=x.slice(0,x.length-count);next[b]=y.concat(Array(count).fill(v));let k=key(next);
    if(!seen.has(k)&&queue.length<limit){seen.add(k);queue.push({ts:next,d:d+1});}
   }
  }
 }
 return false;
}
function deal(s,rng=Math.random){
 let cells=[];for(let i=0;i<14;i++)if(available(s,i)&&s.trays[i].length<10)cells.push(i);
 if(!cells.length)return null;
 let pool=Array.from({length:s.max-s.base},(_,i)=>s.base+i);if(!pool.length)return null;
 function tryPlan(plan){let draft=copy(s),events=[];
  for(let {tray,count,value} of plan){draft.trays[tray].push(...Array(count).fill(value));events.push({type:'deal',tray,count,value});}
  draft.moves++;merge(draft,events);
  if(!events.some(e=>e.type==='merge')&&!mergeRoute(draft))return null;
  Object.assign(s,draft);return events;
 }
 for(let attempt=0;attempt<28;attempt++){
  let bag=[];const next=()=>{if(!bag.length){bag=pool.slice();for(let j=bag.length-1;j>0;j--){let k=Math.floor(rng()*(j+1));[bag[j],bag[k]]=[bag[k],bag[j]];}}return bag.pop();};
  let plan=cells.map(tray=>({tray,count:Math.min(1+Math.floor(rng()*(attempt<12?5:2)),10-s.trays[tray].length),value:next()}));
  let result=tryPlan(plan);if(result)return result;
 }
 let options=[];
 for(let tray of cells)for(let value of pool)for(let count=1;count<=Math.min(5,10-s.trays[tray].length);count++)options.push({tray,value,count});
 options.sort((a,b)=>(Number(s.trays[b.tray].slice(-1)[0]===b.value)-Number(s.trays[a.tray].slice(-1)[0]===a.value))||a.count-b.count);
 for(let option of options){let result=tryPlan([option]);if(result)return result;}
 // If no verified route was found, still allow the player to deal.
 // The fallback uses the same legal denominations and never exceeds tray capacity.
 // This keeps the route check as the preferred option, but never exposes its failure.
 let bag=[];const nextRandom=()=>{if(!bag.length){bag=pool.slice();for(let j=bag.length-1;j>0;j--){let k=Math.floor(rng()*(j+1));[bag[j],bag[k]]=[bag[k],bag[j]];}}return bag.pop();};
 let fallback=cells.map(tray=>({tray,count:Math.min(1+Math.floor(rng()*5),10-s.trays[tray].length),value:nextRandom()}));
 let draft=copy(s),events=[];
 for(let {tray,count,value} of fallback){if(count<=0)continue;draft.trays[tray].push(...Array(count).fill(value));events.push({type:'deal',tray,count,value});}
 if(!events.length)return null;
 draft.moves++;merge(draft,events);Object.assign(s,draft);return events;
}
function possible(s){for(let a=0;a<15;a++)for(let b=0;b<15;b++)if(a!==b&&available(s,a)&&available(s,b)){let x=s.trays[a],y=s.trays[b];if(x.length&&y.length<10&&(!y.length||x[x.length-1]===y[y.length-1]))return true;}return false;}
return {copy,opened,available,sourceAvailable,extraActive,lost,migrate,initial,validate,move,deal,mergeRoute,possible};})();
if(typeof module!=='undefined')module.exports=Coins;
