'use strict';
(()=>{
const KEY='cointrays.vk-ok.v1',VOL='cointrays.volume.v1';
const FULLSCREEN_INTERVAL=3*60*1000;
let bridge=null,bridgeReady=false,started=false,adActive=false,externalPause=false,unlocked=false,volume=35;
let fullscreenDue=Infinity,rewardRequestTimer=0;
let audio=new Audio('music.mp3');audio.loop=true;audio.preload='none';
try{volume=Math.max(0,Math.min(100,Number(localStorage.getItem(VOL)??35)));}catch(e){}
function active(){return started&&!adActive&&!externalPause&&!document.hidden;}
function sync(){audio.volume=volume/100;if(active()&&unlocked&&volume>0)audio.play().catch(()=>{});else audio.pause();}
function loadScript(src,timeout=12000){return new Promise((resolve,reject)=>{let s=document.createElement('script'),timer=setTimeout(()=>{s.remove();reject(Error('timeout'));},timeout);s.src=src;s.onload=()=>{clearTimeout(timer);resolve();};s.onerror=()=>{clearTimeout(timer);s.remove();reject(Error('script'));};document.head.append(s);});}
async function showNativeAd(format){
 if(!bridgeReady||!bridge?.send)throw Error('VK Bridge unavailable');
 adActive=true;document.body.classList.add('ad-active');sync();
 try{
  return await bridge.send('VKWebAppShowNativeAds',{ad_format:format});
 }finally{setTimeout(()=>{adActive=false;document.body.classList.remove('ad-active');sync();},250);}
}
window.Native={
 beforeDeal:resume=>{
  if(adActive)return;
  if(!started||Date.now()<fullscreenDue||!bridgeReady){resume();return;}
  let finished=false;
  const finish=()=>{if(finished)return;finished=true;fullscreenDue=Date.now()+FULLSCREEN_INTERVAL;resume();};
  showNativeAd('interstitial').then(finish).catch(finish);
 },
 load:()=>{try{return localStorage.getItem(KEY)||'{}';}catch(e){return '{}';}},
 store:text=>{try{localStorage.setItem(KEY,text);return true;}catch(e){return false;}},
 volumePercent:()=>volume,
 setMusicVolume:n=>{volume=Math.max(0,Math.min(100,Number(n)||0));try{localStorage.setItem(VOL,String(volume));}catch(e){}sync();},
 requestReward:()=>{clearTimeout(rewardRequestTimer);if(bridgeReady){window.onRewardedAdReady&&window.onRewardedAdReady();rewardRequestTimer=setTimeout(()=>window.onRewardedAdFailed&&window.onRewardedAdFailed(),15000);}else window.onRewardedAdFailed&&window.onRewardedAdFailed();},
 showRewardedAd:()=>{
  clearTimeout(rewardRequestTimer);
  if(!bridgeReady){window.onRewardedAdFailed&&window.onRewardedAdFailed();return;}
  showNativeAd('reward').then(result=>{
   clearTimeout(rewardRequestTimer);
   if(result&&result.result===true)window.onRewardedAdClosed&&window.onRewardedAdClosed(true);
   else if(result&&result.result===false)window.onRewardedAdClosed&&window.onRewardedAdClosed(false);
   else window.onRewardedAdFailed&&window.onRewardedAdFailed();
  }).catch(()=>{clearTimeout(rewardRequestTimer);window.onRewardedAdFailed&&window.onRewardedAdFailed();});
 }
};
document.addEventListener('visibilitychange',sync);
window.addEventListener('blur',()=>{externalPause=true;sync();});
window.addEventListener('focus',()=>{externalPause=false;sync();});
document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('dragstart',e=>e.preventDefault());
document.addEventListener('click',e=>{if(adActive||externalPause){e.preventDefault();e.stopImmediatePropagation();}},true);
document.addEventListener('keydown',e=>{if(adActive||externalPause){e.preventDefault();e.stopImmediatePropagation();}},true);
document.addEventListener('pointerdown',e=>{if(adActive){e.preventDefault();e.stopImmediatePropagation();}},true);
async function boot(){
 let bridgeError=false;
 if(location.protocol==='https:'){
  try{
   bridge=window.vkBridge;
   if(!bridge?.send)throw Error('VK Bridge missing');
   await Promise.race([
    bridge.send('VKWebAppInit'),
    new Promise((_,reject)=>setTimeout(()=>reject(Error('VK init timeout')),10000))
   ]);
   bridgeReady=true;
   try {
    const launch=await Promise.race([bridge.send('VKWebAppGetLaunchParams'),new Promise((_,reject)=>setTimeout(()=>reject(Error('launch params timeout')),5000))]);
    window.vkLaunchContext={appId:Number(launch?.vk_app_id||0),platform:String(launch?.vk_platform||''),available:true};
   } catch(e) { window.vkLaunchContext={available:false}; }
  }catch(e){bridgeError=true;}
 }
 try{for(const name of ['engine.js','discovery.js','app.js','desktop.js','animation-continuity.js'])await loadScript(name);}catch(e){document.getElementById('platform-status').textContent='Не удалось загрузить игру. Обновите страницу.';return;}
 const status=document.getElementById('platform-status');status.textContent=bridgeReady?'VK / Одноклассники · Всё готово':bridgeError?'VK Bridge недоступен · Локальный режим':'Предпросмотр · Локальный режим';
 const button=document.getElementById('start-button');button.disabled=false;button.textContent='Играть';
 button.onclick=()=>{started=true;fullscreenDue=Date.now()+FULLSCREEN_INTERVAL;unlocked=true;externalPause=false;document.getElementById('start-screen').hidden=true;document.getElementById('game-layout').hidden=false;sync();};
 window.platformReady=true;
}
boot();

})();