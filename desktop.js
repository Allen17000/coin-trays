'use strict';
(()=>{
 const q=s=>document.querySelector(s);let last=0;
 function update(){if(typeof state==='undefined'||!state)return;let score=q('#desktop-score'),progress=q('#desktop-progress');if(score)score.textContent=Number(state.score||0).toLocaleString('ru-RU');if(progress)progress.textContent='Цикл '+(state.cycle||1)+' · Номиналы '+state.base+'–'+state.max+' · Ходы '+(state.moves||0);}
 const originalRender=window.render; if(originalRender)window.render=function(){originalRender();update();};
 document.addEventListener('click',e=>{if(e.target.closest('#deal')||e.target.closest('[data-tray]'))setTimeout(update,30);});
 document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.target.matches('input,textarea,button')){e.preventDefault();q('#deal')?.click();}if(e.code==='Escape'&&typeof selected!=='undefined'&&selected>=0){selected=-1;render();}});
 q('#desktop-new')?.addEventListener('click',()=>{if(typeof modal==='function')modal('Новая партия?','Текущая партия будет сброшена.','Начать заново',()=>{let before=C.copy(state),old=history;state=C.initial();history=[];if(save()){selected=-1;lossShown=false;render();update();}else{state=before;history=old;}});});
 update();
})();