// Runner Tip｜跟著做：把暖身、馬克操、收操整套依序播放，倒數、換邊、自動換下一個
// 每個動作的秒數寫在 runner.js 清單的第 5 欄：s 一次幾秒、side 1 表示左右各做一次、set 做幾趟
const FLOW_GAP={ready:5,side:5,set:10};  // 動作前準備、換邊、趟與趟之間的休息（秒）
// 展開成一步一步：k 是 ready 準備、work 做、side 換邊、set 休息
function flowSteps(items){const o=[];items.forEach((t,n)=>{const f=t[4],sides=f.side?2:1,sets=f.set||1;o.push({n,t,k:'ready',s:FLOW_GAP.ready});
  for(let a=0;a<sets;a++)for(let b=0;b<sides;b++){if(a||b){const k=b?'side':'set';o.push({n,t,k,s:FLOW_GAP[k]})}
    o.push({n,t,k:'work',s:f.s,tag:[sets>1&&`第 ${a+1} 趟`,sides>1&&`第 ${b+1} 邊`].filter(Boolean).join('・')})}});return o}
const flowMin=items=>Math.round(flowSteps(items).reduce((n,x)=>n+x.s,0)/60);

if(typeof document!=='undefined'){
const el=id=>document.getElementById(id),box=el('flow');
let steps=[],i=0,rem=0,last=0,timer=0,playing=false,items=[],cat='',done=false,sound=true,ac=null,lock=null,beeped=0;
const K={ready:'準備',side:'換邊',set:'休息'},fmt=s=>s>=60?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):String(s);
function beep(f,d){if(!sound||!ac)return;try{const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.frequency.value=f;g.gain.setValueAtTime(.18,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+d)}catch(e){}}
// 跟著做時不讓螢幕關掉（瀏覽器不支援就略過）
async function wake(v){try{if(v){if(!lock&&navigator.wakeLock){const l=await navigator.wakeLock.request('screen');if(F.on&&playing){lock=l;l.addEventListener('release',()=>{if(lock===l)lock=null})}else l.release()}}else if(lock){const l=lock;lock=null;l.release()}}catch(e){}}
function paint(){if(done){el('flStep').textContent='完成';el('flName').textContent=`${cat.name}做完了`;el('flTime').textContent='✓';el('flNext').textContent=cat.id==='warm'?'輕鬆跑可以直接出發；高強度課前，再做馬克操':cat.id==='drill'?'可以開始跑主課表了':'記得喝水，口渴就喝';el('flBar').style.width='100%'}
  else{const x=steps[i],nx=items[x.n+1],s=Math.max(0,Math.ceil(rem));
    el('flStep').textContent=`${x.n+1}／${items.length}　${x.k==='work'?x.tag||'開始':K[x.k]}`;el('flName').textContent=x.t[0];el('flTime').textContent=fmt(s);
    el('flNext').textContent=nx?'下一個：'+nx[0]:'最後一個';el('flBar').style.width=(1-rem/x.s)*100+'%';box.dataset.k=x.k}
  box.classList.toggle('done',done);el('flPlay').textContent=done?'再做一次':playing?'暫停':'繼續';el('flPrev').hidden=done;el('flNxt').textContent=done&&cat.id==='warm'?'接著馬克操':'下一個';el('flNxt').hidden=done&&cat.id!=='warm';el('flSnd').hidden=done}
function enter(n,keep){const was=keep?null:steps[i],x=steps[i=n];rem=x.s;beeped=0;last=Date.now();
  if(!was||was.t!==x.t){F.busy=true;runPick(x.t[2]);F.busy=false;const r=listEl.querySelector('.exi.on');if(r)r.scrollIntoView({block:'nearest'})}
  if(window.__runPlay)window.__runPlay(playing);
  if(!keep){beep(x.k==='work'?880:520,.35);if(navigator.vibrate)navigator.vibrate(x.k==='work'?200:90)}paint()}
function finish(){done=true;playing=false;wake(false);if(window.__runPlay)window.__runPlay(false);beep(660,.2);setTimeout(()=>beep(990,.5),220);paint()}
function tick(){if(!playing||done)return;const n=Date.now();rem-=(n-last)/1000;last=n;
  const s=Math.ceil(rem);if(s<=3&&s>0&&s!==beeped&&steps[i].s>5){beeped=s;beep(440,.12)}
  if(rem<=0){if(i+1<steps.length)enter(i+1);else finish()}else paint()}
function play(v){playing=v;last=Date.now();wake(v);if(window.__runPlay)window.__runPlay(v);paint()}
const F=window.__flow={on:false,busy:false,
  start(){const c=RUN.find(x=>x.id===runCat);cat=c;items=runItems(c);steps=flowSteps(items);done=false;playing=true;F.on=true;box.hidden=false;appEl.classList.add('flowing');
    try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}
    clearInterval(timer);timer=setInterval(tick,200);enter(0,true);wake(true);if(innerWidth<=900)scrollTo({top:0})},
  stop(){if(!F.on)return;F.on=false;playing=false;clearInterval(timer);wake(false);box.hidden=true;appEl.classList.remove('flowing');if(window.__runPlay)window.__runPlay(true)},
  // 點清單裡的動作：跳到那一個
  go(id){const n=steps.findIndex(x=>x.t[2]===id);if(n<0)return;if(done){done=false;playing=true;wake(true)}enter(n,true)},
  get state(){return{i,rem,playing,done,k:steps[i]&&steps[i].k,id:steps[i]&&steps[i].t[2]}}};
const item=n=>steps.findIndex(x=>x.n===n);
el('flPlay').addEventListener('click',()=>{if(done)F.start();else play(!playing)});
el('flNxt').addEventListener('click',()=>{if(done){F.stop();runCat=lastCat.move='drill';renderChips();F.start();return}const n=steps[i].n+1;if(n<items.length)enter(item(n),true);else finish()});
el('flPrev').addEventListener('click',()=>{const x=steps[i],n=x.k==='ready'&&x.n?x.n-1:x.n;enter(item(n),true)});
el('flSnd').addEventListener('click',()=>{sound=!sound;el('flSnd').textContent=sound?'聲音：開':'聲音：關';el('flSnd').setAttribute('aria-pressed',String(sound))});
el('flEnd').addEventListener('click',()=>{F.stop();renderRun()});
// 切到別的 App 或關螢幕時暫停，回來再按繼續
document.addEventListener('visibilitychange',()=>{if(document.hidden&&F.on&&playing)play(false)});
}
