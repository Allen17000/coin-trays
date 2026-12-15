'use strict';
window.celebrateDenomination=function(value){
 document.querySelectorAll('.discovery-party').forEach(el=>{clearTimeout(el.dismissTimer);el.remove();});
 const layer=document.createElement('div');layer.className='discovery-party';
 const card=document.createElement('div');card.className='discovery-card';card.setAttribute('role','status');card.setAttribute('aria-live','polite');
 const praise=document.createElement('strong');praise.textContent=['Великолепно!','Блестяще!','Вот это мастерство!','Потрясающе!'][Math.floor(Math.random()*4)];
 const caption=document.createElement('span');caption.textContent='Ты открыл новый номинал!';
 const medal=document.createElement('b');medal.className='discovery-medal';medal.textContent=String(value);
 card.append(praise,caption,medal);layer.append(card);document.body.append(layer);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const palette=['#ffe08a','#ff8fac','#85e6bb','#9ccaff','#dbabff','#ffffff'];
  for(let i=0;i<72;i++){
   const bit=document.createElement('i');bit.className='discovery-confetti';bit.setAttribute('aria-hidden','true');layer.append(bit);
   const fromLeft=i%2===0,startX=innerWidth*(fromLeft?.12:.88),startY=Math.min(innerHeight*.38,260);
   const endX=Math.random()*innerWidth,endY=innerHeight+30;
   bit.animate([{transform:'translate('+startX+'px,'+startY+'px) rotate(0deg)',opacity:0,background:palette[i%palette.length]},
    {transform:'translate('+(startX+(endX-startX)*.45)+'px,'+(startY-95-Math.random()*130)+'px) rotate('+(Math.random()*360)+'deg)',opacity:1,offset:.3,background:palette[i%palette.length]},
    {transform:'translate('+endX+'px,'+endY+'px) rotate('+(540+Math.random()*720)+'deg)',opacity:0,background:palette[i%palette.length]}],
    {duration:1900+Math.random()*1100,delay:Math.random()*300,easing:'cubic-bezier(.15,.55,.5,1)',fill:'both'});
  }
 }
 layer.dismissTimer=setTimeout(()=>layer.remove(),3700);
};
