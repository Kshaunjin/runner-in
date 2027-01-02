// Runner Tip｜模式切換（動作／跑步／補給／重訓／傷痛）與右側面板：類別、部位、搜尋、清單、詳情
let mode=null,q='';                                    // mode：move 動作、run 跑步、fuel 補給、str 重訓、inj 傷痛
const CATS={move:['warm','drill','cool'],str:['str']};  // 動作、重訓各有哪些類別（runner.js 的 RUN）
const lastCat={move:'warm',str:'str'},lastEx={};        // 記住每個模式選的類別、每個類別播放的動作
let warmShort=false,moveLink=false;                    // 暖身是否用短版；是否從動作網址進來
let runCat='warm',runSel=null;                         // 目前的類別、播放中的動作
let runsSel='easy',runsOpen=false,runsGrp=null,runsTab='ben';            // 跑步：左邊顯示的跑法、說明是否展開、類別篩選、說明分頁
let fuelSel='gel',fuelPh='mid',fuelOpen=false,fuelGrp=null,raceOn=false;              // 補給：選到的類別與時段、說明是否展開、時段篩選
let injSel=null,injReg=null,injMus=null,itab='run';    // 傷痛：展開的傷痛、部位篩選、從 3D 點選的肌群、詳情分頁
const listEl=document.getElementById('list'),chipsEl=document.getElementById('chips'),h2El=document.getElementById('chipsTitle'),qEl=document.getElementById('q');
const appEl=document.getElementById('app'),modeEl=document.querySelector('.mode');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const chip=(k,id,name,on)=>`<button class="chip" data-${k}="${id}" aria-pressed="${on}">${esc(name)}</button>`;
function renderChips(){const cats=CATS[mode];h2El.textContent={move:'動作',run:'跑步',fuel:'補給',str:'重訓',inj:'傷痛'}[mode];qEl.hidden=mode!=='inj';
  chipsEl.innerHTML=cats?(cats.length>1?RUN.filter(c=>cats.includes(c.id)).map(c=>chip('r',c.id,c.name,c.id===runCat)).join(''):'')
    :mode==='run'?RUNS_GROUP.map(g=>chip('p',g[0],g[1],g[0]===runsGrp)).join('')
    :mode==='fuel'?FUEL_PH.map(g=>chip('f',g[0],g[1],g[0]===fuelGrp)).join('')
    :INJ_REGION.filter(r=>INJ.some(x=>x.region===r[0])).map(r=>chip('g',r[0],r[1],r[0]===injReg)).join('')}
// 3D 上要亮黃色的肌群
function related(){const x=INJ_BY[injSel];if(x)return new Set(x.muscles);
  return new Set(injReg?INJ.filter(i=>i.region===injReg).flatMap(i=>i.muscles):[])}
const setHash=h=>{try{history.replaceState(null,'',h||location.pathname+location.search)}catch(e){}savePos(h)};
// 記住上次看的位置；網址沒有指定內容時，從那裡打開。瀏覽器不給存就略過
function savePos(h){try{localStorage.setItem('runner-tip-pos',JSON.stringify({m:mode,h:h||'',c:runCat,x:lastEx[runCat],p:fuelPh,t:runsTab,w:warmShort?1:0}))}catch(e){}}
function restorePos(){let s;try{s=JSON.parse(localStorage.getItem('runner-tip-pos'))}catch(e){}
  if(!s||!s.m)return false;
  warmShort=s.w===1;
  if(CATS[s.m]){const c=RUN.find(c=>c.id===s.c&&CATS[s.m].includes(c.id));if(c){lastCat[s.m]=c.id;if(c.items.some(i=>i[2]===s.x))lastEx[c.id]=s.x}setMode(s.m);return true}
  if(RUNS_TABS.some(t=>t[0]===s.t))runsTab=s.t;
  if(!/^#[a-z0-9-]+$/.test(s.h||''))return false;
  try{history.replaceState(null,'',s.h)}catch(e){return false}
  fromHash();if(mode==='fuel'&&FUEL_BY[fuelSel].at[s.p]&&s.p!==fuelPh){fuelPh=s.p;fuelShow(fuelOpen)}return true}
// 3D 載入完成後，把左邊大畫面接到目前的分頁
function sync3d(){if(CATS[mode]){if(window.__runMode)window.__runMode(true);const t=RUN.find(c=>c.id===runCat).items.find(i=>i[2]===runSel);if(t&&window.__runShow)window.__runShow(t[3],t[2],t[0],t[1])}
  else if(mode==='inj'){if(INJ_BY[injSel]){if(window.__focusInj)window.__focusInj(INJ_BY[injSel])}else if(injReg){if(window.__focusRegion)window.__focusRegion(injReg)}else if(window.__home)window.__home()}}
function resetSearch(){injReg=null;injMus=null;q='';qEl.value=''}

// ---------- 動作、重訓 ----------
// 這個動作和哪些傷痛有關：重訓看傷痛的「重訓加強」，收操看「恢復方法」，暖身看類別的 inj
const injBtns=(a,t)=>`<span class="injs">${a.map(x=>`<button class="injlink" data-inj="${x.id}" data-it="${t}">${esc(x.zh)}</button>`).join('')}</span>`;
function exInj(id){const k={str:'tr',cool:'rec'}[runCat],a=k&&id!=='rWalk'?INJ.filter(x=>(x[k]||[]).includes(id)):[];
  return a.length?`<p class="exinj"><b>${k==='tr'?'常用來預防或恢復':'恢復時也會用到'}</b>${injBtns(a.slice(0,5),k)}</p>${a.length>5?`<details class="rules exmore"><summary>還有 ${a.length-5} 種</summary><p class="exinj">${injBtns(a.slice(5),k)}</p></details>`:''}`:''}
// 目前清單：暖身選短版時只留挑過的動作
const runItems=(c,short=warmShort)=>short&&c.short?c.short.ids.map(id=>{const t=c.items.find(i=>i[2]===id),d=c.short.dose[id];return d?[t[0],d[0],t[2],t[3],{...t[4],s:d[1]}]:t}):c.items;
function flowBox(c){if(mode!=='move')return'';
  const seg=c.short?`<div class="chips flseg">${[[0,'完整版'],[1,'短版']].map(([v,t])=>`<button class="chip" data-short="${v}" aria-pressed="${!!v===warmShort}">${t} 約 ${flowMin(runItems(c,!!v))} 分鐘</button>`).join('')}</div>${warmShort?`<p class="msn">${esc(c.short.note)}</p>`:''}`:'';
  return `${seg}<button class="flgo" data-flow>${window.__flow.on?'結束跟著做':`▶ 跟著做（約 ${flowMin(runItems(c))} 分鐘）`}</button>`}
function renderRun(){const c=RUN.find(x=>x.id===runCat);
  listEl.innerHTML=`<div class="runintro"><p>${esc(c.intro)}</p>${mode==='move'?'<p class="runflow">建議順序：暖身 → 馬克操 → 跑步主課表 → 收操。跑法請看「跑步」，肌力動作請看「重訓」。</p>':''}${c.inj?`<p class="exinj"><b>充分暖身有助於預防</b>${injBtns(c.inj.map(i=>INJ_BY[i]),'run')}</p>`:''}</div>${flowBox(c)}
  <ul class="runlist">${runItems(c).map(t=>{const on=t[2]===runSel,ex=EX[t[2]];
    return `<li class="exi${on?' on':''}"><button class="ex" data-ex="${t[2]}" aria-current="${on}"><span class="exn">${esc(t[0])}<span class="dose">${esc(t[1])}</span></span><span class="play">${on?'播放中':'▶ 示範'}</span></button>${on&&ex?`<ol class="runcue">${ex.c.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>${exInj(t[2])}<p class="exinj"><button class="injlink" data-share="${t[2]}">分享這個動作</button> <span role="status"></span></p>`:''}</li>`}).join('')}</ul>`}
// 選一個動作，左邊大畫面播示範
// link 為 true 時，網址換成這個動作（例如 #move-aSkip）
function runPick(id,link){const t=runItems(RUN.find(x=>x.id===runCat)).find(i=>i[2]===id);if(!t)return;runSel=lastEx[runCat]=id;renderRun();setHash(link?'#move-'+id:'');
  if(window.__runShow)window.__runShow(t[3],t[2],t[0],t[1])}

// 手機用系統的分享；電腦複製網址
async function shareMove(id,out){const t=RUN.flatMap(c=>c.items).find(i=>i[2]===id),url='https://kshaunjin.github.io/runner-tip/#move-'+id;
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:'Runner Tip｜'+t[0],url});return}catch(e){if(e.name==='AbortError')return}}
  let ok=false;try{await navigator.clipboard.writeText(url);ok=true}catch(e){const a=document.createElement('textarea');a.value=url;document.body.append(a);a.select();try{ok=document.execCommand('copy')}catch(x){}a.remove()}
  out.textContent=ok?'已複製網址':url}

// ---------- 模式切換與點選 ----------
function setMode(m){
  if(m===mode)return;window.__flow.stop();mode=m;document.getElementById('tip').style.display='none';
  const cats=!!CATS[m],play=cats;  // play：左邊大畫面播示範的模式
  modeEl.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));
  appEl.classList.toggle('demo',play);appEl.classList.toggle('runs',m==='run'||m==='fuel');appEl.classList.toggle('fuel',m==='fuel');appEl.classList.toggle('inj',m==='inj');
  window.__course.active(m==='run');window.__fuel.active(m==='fuel'&&!raceOn);window.__race.active(m==='fuel'&&raceOn);
  if(m!=='run'&&m!=='fuel')window.__need3d();
  if(window.__runMode)window.__runMode(play);
  if(cats)runCat=lastCat[m];
  renderChips();
  if(m==='run')runsShow();
  else if(m==='fuel')fuelShow();
  else if(cats){const a=runItems(RUN.find(c=>c.id===runCat)),id=lastEx[runCat];runPick(a.some(i=>i[2]===id)?id:a[0][2],moveLink);moveLink=false}
  else if(injSel)openInj(injSel,true);
  else{setHash('#injuries');renderInj();if(window.__home)window.__home()}}
modeEl.addEventListener('click',e=>{const b=e.target.closest('button');if(b)setMode(b.dataset.mode)});
listEl.addEventListener('click',e=>{
  const tb=e.target.closest('.dtab');
  if(tb){const d=tb.closest('.det');const k=tb.dataset.t;if(mode==='run'){runsTab=k;savePos('#run-'+runsSel)}else itab=k;d.querySelectorAll('.dtab').forEach(b=>b.setAttribute('aria-selected',String(b===tb)));d.querySelectorAll('.dpane').forEach(p=>p.hidden=p.dataset.p!==k);return}
  if(e.target.closest('[data-flow]')){if(window.__flow.on){window.__flow.stop();renderRun()}else window.__flow.start();return}
  const sh=e.target.closest('[data-short]');if(sh){window.__flow.stop();warmShort=sh.dataset.short==='1';const a=runItems(RUN.find(c=>c.id===runCat));runPick(a.some(i=>i[2]===runSel)?runSel:a[0][2]);return}
  const se=e.target.closest('[data-share]');if(se){shareMove(se.dataset.share,se.parentNode.querySelector('[role=status]'));return}
  const go=e.target.closest('[data-go]');
  if(go){const c=go.dataset.go;if(c==='inj'){injSel=null;resetSearch();setMode('inj')}else{lastCat.move=c;setMode('move')}return}
  if(e.target.closest('[data-race]')){goFuel('race');return}
  const fr=e.target.closest('[data-fuel]');if(fr&&mode!=='fuel'){goFuel(fr.dataset.fuel,fr.dataset.ph);return}if(fr){openFuel(fr.dataset.fuel,fr.dataset.ph);return}
  const rr=e.target.closest('[data-run]');if(rr&&mode!=='run'){runsSel=rr.dataset.run;runsOpen=true;runsGrp=null;runsTab='how';setMode('run');runsScroll();return}if(rr){openRun(rr.dataset.run);return}
  if(e.target.closest('[data-clear]')){injMus=null;renderInj();return}
  const il=e.target.closest('[data-inj]');
  if(il&&mode!=='inj'){resetSearch();injSel=il.dataset.inj;itab=il.dataset.it||'run';setMode('inj');return}
  if(il){if(il.classList.contains('injlink')){resetSearch();renderChips();injSel=null}openInj(il.dataset.inj);return}
  const x=e.target.closest('.ex');if(!x)return;
  if(CATS[mode]){if(window.__flow.on)window.__flow.go(x.dataset.ex);else runPick(x.dataset.ex,true)}
  else if(window.__demo)window.__demo(x.dataset.m,x.dataset.ex,x.dataset.d,x,x.dataset.k)});
chipsEl.addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;
  if(b.dataset.r){window.__flow.stop();runCat=lastCat[mode]=b.dataset.r;renderChips();runPick(RUN.find(c=>c.id===runCat).items[0][2]);return}
  if(b.dataset.p){runsGrp=runsGrp===b.dataset.p?null:b.dataset.p;renderChips();renderRuns();return}
  if(b.dataset.f){fuelGrp=fuelGrp===b.dataset.f?null:b.dataset.f;renderChips();if(fuelGrp&&fuelGrp!==fuelPh){fuelOpen=false;if(FUEL_BY[fuelSel].at[fuelGrp])fuelPh=fuelGrp;else{fuelSel=FUEL.find(x=>x.at[fuelGrp]).id;fuelPh=fuelGrp}}fuelShow();return}
  injReg=injReg===b.dataset.g?null:b.dataset.g;injMus=null;
  if(injSel&&injReg&&INJ_BY[injSel].region!==injReg){injSel=null;setHash('#injuries')}
  renderChips();renderInj();if(!injSel&&window.__focus){if(injReg)window.__focusRegion(injReg);else window.__focus(null)}});
qEl.addEventListener('input',()=>{q=qEl.value.trim();renderInj()});
// 點 3D 肌群：列出相關傷痛；再點一次取消
function pickMuscle(id){const m=injMus===id?null:id;resetSearch();injMus=m;injSel=null;setHash('#injuries');renderChips();renderInj();if(window.__focus)window.__focus(m,true)}
// 點 3D 痛點：直接打開那種傷痛
function pickSpot(id){injSel=null;if(!listed(INJ_BY[id]))resetSearch();renderChips();openInj(id)}
// 「重設」按鈕
function clearInj(){resetSearch();injSel=null;setHash('#injuries');renderChips();renderInj()}
// 依網址開啟：#fuel 打開補給，#fuel-類別id 打開該類（例如 #fuel-gel），#run-跑法id 打開該跑法（例如 #run-tempo），#傷痛id 直接打開該傷痛（例如 #itbs），#injuries 打開傷痛清單，其餘是動作
function fromHash(){const h=location.hash.slice(1);
  if(h==='injuries'){setMode('inj');return}
  // #move-動作id：打開該動作（動作或重訓）
  if(h.startsWith('move-')){const id=h.slice(5),c=RUN.find(c=>c.items.some(i=>i[2]===id));if(c){const m=CATS.str.includes(c.id)?'str':'move';lastCat[m]=c.id;lastEx[c.id]=id;if(c.short&&!c.short.ids.includes(id))warmShort=false;
    if(mode===m){if(runCat===c.id&&runSel===id)return;window.__flow.stop();runCat=c.id;renderChips();runPick(id,true)}else{moveLink=true;setMode(m)}return}}
  if(/^race(-|$)/.test(h)){window.__race.open(h);raceOn=true;if(mode==='fuel')fuelShow();else setMode('fuel');return}
  const fid=h.replace(/^fuel-/,'');
  if((h==='fuel'||fid!==h&&FUEL_BY[fid])&&raceOn){raceOn=false;if(mode==='fuel')renderChips()}
  if(h==='fuel'){if(mode==='fuel'){fuelOpen=false;fuelShow()}else setMode('fuel');return}
  if(fid!==h&&FUEL_BY[fid]){if(mode==='fuel'&&fuelSel===fid&&fuelOpen)return;fuelSel=fid;fuelPh=FUEL_BY[fid].at.mid?'mid':Object.keys(FUEL_BY[fid].at)[0];fuelOpen=true;fuelGrp=null;if(mode==='fuel'){renderChips();fuelShow(true)}else{setMode('fuel');fuelScroll()}return}
  const rid=h.replace(/^run-/,'');
  if(rid!==h&&RUNS_BY[rid]){runsSel=rid;runsOpen=true;if(mode==='run'){runsGrp=null;renderChips();runsShow(true)}else{setMode('run');runsScroll()}return}
  const id=h.replace(/^inj\//,'');  // 也接受酸痛地圖的舊網址 #inj/傷痛id
  if(INJ_BY[id]){if(injSel===id&&mode==='inj')return;resetSearch();injSel=id;itab='run';if(mode==='inj'){renderChips();openInj(id,true)}else setMode('inj');return}
  if(!mode&&!(!h&&restorePos()))setMode('move')}

// ---------- 跑步 ----------
const rng=a=>a[0]===a[1]?String(a[0]):a[0]+'–'+a[1];
const RUNS_TABS=[['ben','效益'],['how','怎麼跑'],['plan','課表'],['note','注意']];
function runsDetail(x){
  const pane={
   ben:`${ul(x.ben)}<p class="fit"><b>適合</b>${esc(x.fit)}</p>`,
   how:`${ul(x.how)}<p class="fit"><b>說話</b>${esc(x.talk)}</p><p class="fit"><b>避免</b>${x.wrong.map(esc).join('；')}</p>${x.fuel?`<p class="fit"><b>補給</b>${fuelLinks(x.fuel)}</p>`:''}`,
   plan:`<dl class="plan"><div><dt>入門</dt><dd>${esc(x.plan.easy)}</dd></div><div><dt>進階</dt><dd>${esc(x.plan.adv)}</dd></div></dl><p class="msn">${x.wu?'課表前後各加 10–15 分鐘輕鬆跑。':''}跑前做<button class="injlink" data-go="warm">暖身</button>，跑後做<button class="injlink" data-go="cool">收操</button>。</p>`,
   note:`${x.inj.length?`<p>跑這種課時，留意這些傷：</p><p class="injs">${x.inj.map(i=>`<button class="injlink" data-inj="${i}">${esc(INJ_BY[i].zh)}</button>`).join('')}</p>`:x.back?'<p>傷後回跑：到<button class="injlink" data-go="inj">傷痛</button>找到你的傷，看「回跑進程」。</p>':'<p>有疼痛先停下來，到<button class="injlink" data-go="inj">傷痛</button>查可能的原因。</p>'}
    <details class="rules"><summary>參考來源</summary><ul class="srcs">${x.src.map(srcLi).join('')}</ul></details>`};
  return `<div class="det rundet"><p class="injsum">${esc(x.sum)}</p>
  <div class="dtabs runtabs" role="tablist" aria-label="${esc(x.zh)}的說明">${RUNS_TABS.map(([k,n])=>`<button class="dtab" role="tab" data-t="${k}" aria-selected="${k===runsTab}">${n}</button>`).join('')}</div>${RUNS_TABS.map(([k])=>`<div class="dpane" data-p="${k}" role="tabpanel"${k===runsTab?'':' hidden'}>${pane[k]}</div>`).join('')}</div>`}
const srcLi=([t,u])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`;
function renderRuns(){
  const items=RUNS.filter(x=>!runsGrp||x.group===runsGrp);
  const top=`<p class="runnote">跑步時胸痛、頭暈或異常喘不過氣，立刻停下並就醫。</p>`;
  const end=`<details class="rules runrules"><summary>排課原則</summary><ul>${RUNS_RULES.map(([t,s])=>`<li>${esc(t)}${s?`（<a href="${esc(s[1])}" target="_blank" rel="noopener">來源</a>）`:''}</li>`).join('')}</ul></details>
  <p class="injnote">一般訓練資訊，不是個人課表。${RUNS.some(x=>!x.rev.by)?'<span class="badge">內容審稿中</span>':''}</p>`;
  listEl.innerHTML=top+RUNS_GROUP.filter(g=>items.some(x=>x.group===g[0])).map(([g,gn])=>`<div class="grp">${gn}</div>`+items.filter(x=>x.group===g).map(x=>{const on=x.id===runsSel,open=on&&runsOpen;
    return `<button class="row runrow${on?' on':''}" data-run="${x.id}" aria-expanded="${open}"><span class="dot g-${g}" aria-hidden="true"></span><span><span class="n">${esc(x.zh)}</span><span class="e">${esc(x.en)}</span></span><span class="ar"><span class="rp">用力 ${rng(x.rpe)}</span><i>▸</i></span></button>`+(open?runsDetail(x):'')}).join('')).join('')+end}
// 顯示目前的跑法：清單與左邊的強度圖
function runsShow(scroll){const x=RUNS_BY[runsSel];setHash('#run-'+x.id);renderRuns();window.__course.show(x);if(scroll)runsScroll()}
// 捲到目前跑法的標題列。標題列是 sticky，黏住時量不到原本的位置，所以用下方說明區往回推
const runsScroll=()=>rowScroll(`.row[data-run="${runsSel}"]`);
function rowScroll(css,pad=0){requestAnimationFrame(()=>{const r=listEl.querySelector(css),d=r&&r.nextElementSibling;if(!d)return;
  const pan=listEl.closest('.panel'),own=getComputedStyle(pan).overflowY!=='visible',top=own?pan.getBoundingClientRect().top:document.getElementById('stage').getBoundingClientRect().bottom;
  (own?pan:window).scrollBy({top:d.getBoundingClientRect().top-r.offsetHeight-top-pad,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})})}
function openRun(id){runsOpen=runsSel===id?!runsOpen:true;runsSel=id;runsShow(runsOpen)}

// ---------- 補給 ----------
function fuelDetail(x,k){const a=x.at[k],oth=FUEL_PH.filter(([p])=>p!==k&&x.at[p]);
  return `<div class="det rundet fueldet"><p class="fit"><b>時機</b>${esc(a.t)}</p>
  <h4>怎麼吃</h4>${ul(a.how)}<h4>注意</h4>${ul(x.warn)}
  ${oth.length?`<p class="msn">其他時段：${oth.map(([p,n])=>`<button class="injlink" data-fuel="${x.id}" data-ph="${p}">${n}</button>`).join('')}</p>`:''}
  <p class="msn">證據${FUEL_EV[x.ev][0]}：${FUEL_EV[x.ev][1]}</p>
  <details class="rules"><summary>參考來源</summary><ul class="srcs">${x.src.map(srcLi).join('')}</ul></details></div>`}
function renderFuel(){
  const top=`<ul class="fuelsafe">${FUEL_SAFE.map(t=>`<li>${t}</li>`).join('')}</ul><div class="grp" id="fuelTime">跑多久，補多少</div><dl class="plan fueltime">${FUEL_TIME.map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;
  const end=`<details class="rules runrules"><summary>補給原則</summary><ul>${FUEL_RULES.map(([t,s])=>`<li>${esc(t)}${s?`（<a href="${esc(s[1])}" target="_blank" rel="noopener">來源</a>）`:''}</li>`).join('')}</ul></details>
  <p class="injnote">一般資訊，不能取代醫師或營養師的建議。${FUEL.some(x=>!x.rev.by)?'<span class="badge">內容審稿中</span>':''}</p>`;
  const race='<button class="racecard" data-race><b>比賽補給計畫</b><span>輸入完賽時間，排出第幾分鐘、第幾公里吃什麼</span><i aria-hidden="true">▸</i></button>';
  listEl.innerHTML=race+top+FUEL_PH.filter(g=>!fuelGrp||g[0]===fuelGrp).map(([k,n])=>`<div class="grp">${n}</div>`+FUEL.filter(x=>x.at[k]).map(x=>{const on=x.id===fuelSel&&k===fuelPh,open=on&&fuelOpen;
    return `<button class="row runrow fuelrow${on?' on':''}" data-fuel="${x.id}" data-ph="${k}" aria-expanded="${open}"><span class="dot v-${x.ev}" aria-hidden="true"></span><span><span class="n">${esc(x.zh)}</span><span class="e">${esc(x.at[k].eff)}</span></span><span class="ar"><span class="rp">${FUEL_EV[x.ev][0]}</span><i>▸</i></span></button>`+(open?fuelDetail(x,k):'')}).join('')).join('')+end}
const fuelScroll=()=>rowScroll(`.row[data-fuel="${fuelSel}"][data-ph="${fuelPh}"]`);
function fuelShow(scroll){window.__fuel.active(!raceOn);window.__race.active(raceOn);if(raceOn){window.__race.show();return}setHash(fuelOpen?'#fuel-'+fuelSel:'#fuel');renderFuel();window.__fuel.show(fuelSel,fuelPh,fuelGrp);if(scroll)fuelScroll()}
function openFuel(id,k){fuelOpen=fuelSel===id&&fuelPh===k?!fuelOpen:true;fuelSel=id;fuelPh=k;if(fuelGrp&&fuelGrp!==k){fuelGrp=null;renderChips()}fuelShow(fuelOpen)}
// 其他分頁連到補給的按鈕：'time' 是「跑多久，補多少」，其餘是 '類別id:時段'
const fuelLinks=a=>`<span class="injs">${a.map(f=>{const[id,k]=f.split(':');return `<button class="injlink" data-fuel="${id}"${k?` data-ph="${k}"`:''}>${k?esc(FUEL_BY[id].zh):id==='race'?'比賽補給計畫':'跑多久，補多少'}</button>`}).join('')}</span>`;
function goFuel(id,k){raceOn=id==='race';if(raceOn){if(mode==='fuel')fuelShow();else setMode('fuel');toTop();return}fuelGrp=null;fuelOpen=id!=='time';if(fuelOpen){fuelSel=id;fuelPh=k}setMode('fuel');if(fuelOpen)fuelScroll();else rowScroll('#fuelTime',18)}
// 點左邊時間軸的一列
function pickFuel(id,k){fuelOpen=false;fuelSel=null;openFuel(id,k)}

// ---------- 傷痛 ----------
const REG_NAME=Object.fromEntries(INJ_REGION),norm=t=>String(t).toLowerCase().replace(/[\s’'()（）\-]/g,'');
const injText=x=>norm([x.zh,x.en,...(x.alias||[]),REG_NAME[x.region],INJ_SIDE[x.side]||''].join('|'));
// 目前清單裡有沒有這種傷痛（清單和 3D 痛點共用同一個條件）
const listed=x=>q?injText(x).includes(norm(q)):(!injReg||x.region===injReg)&&(!injMus||x.muscles.includes(injMus));
// 示範要亮哪個肌群：找這個傷痛的肌群裡，自己資料就有這個動作的那一個
const musFor=(x,id)=>x.muscles.find(m=>id in byId[m].ex)||x.muscles[0];
// 重訓動作沿用肌群資料裡的組數次數
const doseFor=(x,id)=>{const m=x.muscles.find(m=>byId[m].ex[id]);return m?byId[m].ex[id]:''};
const exBtn=(x,id,k)=>{if(!EX[id])return `<li>${esc(id)}</li>`;const d=k?'':doseFor(x,id);
  return `<li class="exi"><button class="ex" data-ex="${id}" data-m="${musFor(x,id)}" data-d="${esc(d)}" data-k="${k}"><span class="exn">${esc(EX[id].n)}${d?`<span class="dose">${esc(d)}</span>`:''}</span><span class="play">▶ 示範</span></button></li>`};
const exList=(x,list,k)=>`<ul>${(list||[]).map(c=>EX[c]?exBtn(x,c,k):`<li>${esc(c)}</li>`).join('')}</ul>`;
const lightDot=l=>`<span class="dot l-${l}" aria-hidden="true"></span><span class="sr">建議：${INJ_LIGHT[l]}</span>`;
const ul=a=>`<ul>${a.map(c=>`<li>${esc(c)}</li>`).join('')}</ul>`;
function injDetail(x){
  const meta=[REG_NAME[x.region]+(x.side?'・'+INJ_SIDE[x.side]:''),x.alias&&x.alias.length?'別名：'+x.alias.join('、'):''].filter(Boolean).join('｜');
  const rev=x.rev&&x.rev.by?`審稿：${esc(x.rev.by)}（${esc(x.rev.date)}）`:'內容審稿中';
  const runBox=`<div class="lightbox l-${x.run.light}">${lightDot(x.run.light)}<b>${INJ_LIGHT[x.run.light]}</b><p>${esc(x.run.text)}</p></div>`;
  let body;
  if(x.med)body=`<h4>可以跑嗎</h4>${runBox}<p class="medonly">這個傷痛需要先確認診斷。恢復方法、訓練與回跑時程，請由醫師或物理治療師安排。</p>`;
  else{const t=['run','rec','ms','tr','back'].includes(itab)?itab:'run',tabs=[['run','可以跑嗎'],['rec','恢復方法'],['ms','徒手按摩'],['tr','重訓加強'],['back','回跑進程']];
    const pane=(k,h)=>`<div class="dpane" data-p="${k}" role="tabpanel"${t!==k?' hidden':''}>${h}</div>`;
    body=`<div class="dtabs injtabs" role="tablist" aria-label="處理方式">${tabs.map(([k,n])=>`<button class="dtab" role="tab" data-t="${k}" aria-selected="${k===t}">${n}</button>`).join('')}</div>`+
      pane('run',runBox+`<table class="lightkey"><tr><td>${lightDot('green')}</td><td>可照常跑：疼痛 0–2/10，隔天沒有更痛</td></tr><tr><td>${lightDot('yellow')}</td><td>減量調整：疼痛 3–4/10，或隔天早上更緊更痛</td></tr><tr><td>${lightDot('red')}</td><td>先停跑：疼痛 5/10 以上、跛行，或出現任何就醫警訊</td></tr></table>`)+
      pane('rec',exList(x,x.rec,'rec'))+
      pane('ms',exList(x,x.ms,'ms')+'<p class="msn">力道以「痠但舒服」為準，不要按到刺痛或麻；腫脹、瘀青或剛受傷的地方先不要按。</p>')+
      pane('tr',exList(x,x.tr,''))+
      pane('back',`<ol class="backlist">${x.back.map(b=>`<li><b>${esc(b[0])}</b><span>${esc(b[1])}</span>${b[2]?`<span class="backrun">怎麼跑：<button class="injlink" data-run="${b[2]}">${esc(RUNS_BY[b[2]].zh)}</button></span>`:''}</li>`).join('')}</ol><p class="msn">每個階段都不痛、隔天也沒加劇，才進到下一階段；痛起來就退回上一階段。</p>`)}
  return `<div class="det injdet"><p class="injnote">以下為一般衛教資訊，不能取代醫師或物理治療師的評估。${x.rev&&x.rev.by?'':'<span class="badge">內容審稿中</span>'}</p>
  <p class="injsum">${esc(x.sum)}</p><p class="injmeta">${esc(meta)}</p>
  <h4>典型症狀</h4>${ul(x.sym)}${x.cause?`<h4>常見原因</h4>${ul(x.cause)}`:''}${x.test?`<h4>自我檢查</h4>${ul(x.test)}<p class="msn">只是參考，不能用來確定是不是這個傷痛。</p>`:''}
  <div class="redbox"><h4>何時就醫</h4><p class="redlead">出現以下任一項，請先停跑並就醫：</p>${ul(INJ_RED)}<p class="redlead">這個傷痛特別要注意：</p>${ul(x.red)}</div>
  ${body}
  ${x.prevent?`<h4>預防</h4>${ul(x.prevent)}`:''}
  ${x.fuel?`<h4>補給</h4><p>${esc(x.fuelNote)}</p><p>${fuelLinks(x.fuel)}</p>`:''}
  <h4>容易混淆</h4><ul>${x.diff.map(([id,t])=>INJ_BY[id]?`<li><button class="injlink" data-inj="${id}">${esc(INJ_BY[id].zh)}</button>：${esc(t)}</li>`:'').join('')}</ul>
  <h4>參考來源</h4><ul class="srcs">${x.src.map(([t,u])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul><p class="rev">${rev}</p></div>`}
function renderInj(){
  const items=INJ.filter(listed);
  const top=(injMus&&!q?`<div class="injfilter">與「${esc(byId[injMus].zh)}」相關的傷痛<button data-clear>清除</button></div>`:'')+
    `<p class="lightlegend">${['green','yellow','red'].map(l=>`<span>${lightDot(l)}<span aria-hidden="true">${INJ_LIGHT[l]}</span></span>`).join('')}</p>`;
  if(!items.length){listEl.innerHTML=top+`<p class="empty">找不到符合的傷痛，換個關鍵字試試（中文、英文或縮寫都可以）。</p>`;return}
  listEl.innerHTML=top+INJ_REGION.filter(r=>items.some(x=>x.region===r[0])).map(([g,gn])=>`<div class="grp">${esc(gn)}</div>`+items.filter(x=>x.region===g).map(x=>{const open=injSel===x.id;
    return `<button class="row injrow" data-inj="${x.id}" aria-expanded="${open}">${lightDot(x.run.light)}<span><span class="n">${esc(x.zh)}</span><span class="e">${esc(x.en)}</span></span><span class="ar">▸</span></button>`+(open?injDetail(x):'')}).join('')).join('')}
function openInj(id,keep){
  if(!keep){const was=injSel;injSel=injSel===id?null:id;if(injSel!==was)itab='run'}
  renderInj();const x=INJ_BY[injSel];
  if(x){if(window.__focusInj)window.__focusInj(x)}else if(window.__focus)window.__focus(null,true);
  setHash(x?'#'+x.id:'#injuries');
  if(x)requestAnimationFrame(()=>{const r=listEl.querySelector(`.row[data-inj="${x.id}"]`);if(r)r.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})})}
