// Runner Tip｜模式切換（動作／跑步／重訓／傷痛）與右側面板：類別、部位、搜尋、清單、詳情
let mode=null,q='';                                    // mode：move 動作、run 跑步、str 重訓、inj 傷痛
const CATS={move:['warm','drill','cool'],str:['str']};  // 動作、重訓各有哪些類別（runner.js 的 RUN）
const lastCat={move:'warm',str:'str'},lastEx={};        // 記住每個模式選的類別、每個類別播放的動作
let runCat='warm',runSel=null;                         // 目前的類別、播放中的動作
let runsSel='easy',runsOpen=false,runsGrp=null;            // 跑步：左邊顯示的跑法、說明是否展開、類別篩選
const qs={run:'',inj:''};                              // 跑步、傷痛各自記住搜尋字
let injSel=null,injReg=null,injMus=null,itab='run';    // 傷痛：展開的傷痛、部位篩選、從 3D 點選的肌群、詳情分頁
const listEl=document.getElementById('list'),chipsEl=document.getElementById('chips'),h2El=document.getElementById('chipsTitle'),qEl=document.getElementById('q');
const appEl=document.getElementById('app'),modeEl=document.querySelector('.mode');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const chip=(k,id,name,on)=>`<button class="chip" data-${k}="${id}" aria-pressed="${on}">${esc(name)}</button>`;
function renderChips(){const cats=CATS[mode];h2El.textContent={move:'動作',run:'跑步',str:'重訓',inj:'傷痛'}[mode];qEl.hidden=!!cats;
  if(!cats){const t=mode==='run'?'搜尋跑法：中文、英文，如 tempo、LSD':'搜尋傷痛：中文、英文或縮寫，如 ITBS';qEl.placeholder=t;qEl.setAttribute('aria-label',t)}
  chipsEl.innerHTML=cats?(cats.length>1?RUN.filter(c=>cats.includes(c.id)).map(c=>chip('r',c.id,c.name,c.id===runCat)).join(''):'')
    :mode==='run'?RUNS_GROUP.map(g=>chip('p',g[0],g[1],g[0]===runsGrp)).join('')
    :INJ_REGION.filter(r=>INJ.some(x=>x.region===r[0])).map(r=>chip('g',r[0],r[1],r[0]===injReg)).join('')}
// 3D 上要亮黃色的肌群
function related(){const x=INJ_BY[injSel];if(x)return new Set(x.muscles);
  return new Set(injReg?INJ.filter(i=>i.region===injReg).flatMap(i=>i.muscles):[])}
const setHash=h=>{try{history.replaceState(null,'',h||location.pathname+location.search)}catch(e){}};
function resetSearch(){injReg=null;injMus=null;qs.inj='';if(mode!=='run'){q='';qEl.value=''}}

// ---------- 動作、重訓 ----------
function renderRun(){const c=RUN.find(x=>x.id===runCat);
  listEl.innerHTML=`<div class="runintro"><p>${esc(c.intro)}</p>${mode==='move'?'<p class="runflow">建議順序：暖身 → 馬克操 → 跑步主課表 → 收操。跑法請看「跑步」，肌力動作請看「重訓」。</p>':''}</div>
  <ul class="runlist">${c.items.map(t=>{const on=t[2]===runSel,ex=EX[t[2]];
    return `<li class="exi${on?' on':''}"><button class="ex" data-ex="${t[2]}" aria-current="${on}"><span class="exn">${esc(t[0])}<span class="dose">${esc(t[1])}</span></span><span class="play">${on?'播放中':'▶ 示範'}</span></button>${on&&ex?`<ol class="runcue">${ex.c.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:''}</li>`}).join('')}</ul>`}
// 選一個動作，左邊大畫面播示範
function runPick(id){const t=RUN.find(x=>x.id===runCat).items.find(i=>i[2]===id);if(!t)return;runSel=lastEx[runCat]=id;renderRun();
  if(window.__runShow)window.__runShow(t[3],t[2],t[0],t[1])}

// ---------- 模式切換與點選 ----------
function setMode(m){
  if(m===mode)return;if(mode in qs)qs[mode]=q;mode=m;q=qs[m]||'';qEl.value=q;
  const cats=!!CATS[m],play=m!=='inj';  // play：左邊大畫面播示範的模式
  modeEl.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));
  appEl.classList.toggle('demo',play);appEl.classList.toggle('runs',m==='run');appEl.classList.toggle('inj',m==='inj');
  if(window.__runMode)window.__runMode(play);
  if(cats)runCat=lastCat[m];
  renderChips();
  if(m==='run')runsShow();
  else if(cats){setHash('');runPick(lastEx[runCat]||RUN.find(c=>c.id===runCat).items[0][2])}
  else if(injSel)openInj(injSel,true);
  else{setHash('#injuries');renderInj();if(window.__home)window.__home()}}
modeEl.addEventListener('click',e=>{const b=e.target.closest('button');if(b)setMode(b.dataset.mode)});
listEl.addEventListener('click',e=>{
  const tb=e.target.closest('.dtab');
  if(tb){const d=tb.closest('.det');itab=tb.dataset.t;d.querySelectorAll('.dtab').forEach(b=>b.setAttribute('aria-selected',String(b===tb)));d.querySelectorAll('.dpane').forEach(p=>p.hidden=p.dataset.p!==itab);return}
  const go=e.target.closest('[data-go]');
  if(go){const c=go.dataset.go;if(c==='inj'){injSel=null;resetSearch();setMode('inj')}else{lastCat.move=c;setMode('move')}return}
  const rr=e.target.closest('[data-run]');if(rr){openRun(rr.dataset.run);return}
  if(e.target.closest('[data-clear]')){injMus=null;renderInj();return}
  const il=e.target.closest('[data-inj]');
  if(il&&mode==='run'){resetSearch();injSel=il.dataset.inj;itab='run';setMode('inj');return}
  if(il){if(il.classList.contains('injlink')){resetSearch();renderChips();injSel=null}openInj(il.dataset.inj);return}
  const x=e.target.closest('.ex');if(!x)return;
  if(CATS[mode])runPick(x.dataset.ex);
  else if(window.__demo)window.__demo(x.dataset.m,x.dataset.ex,x.dataset.d,x,x.dataset.k)});
chipsEl.addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;
  if(b.dataset.r){runCat=lastCat[mode]=b.dataset.r;renderChips();runPick(RUN.find(c=>c.id===runCat).items[0][2]);return}
  if(b.dataset.p){runsGrp=runsGrp===b.dataset.p?null:b.dataset.p;renderChips();renderRuns();return}
  injReg=injReg===b.dataset.g?null:b.dataset.g;injMus=null;
  if(injSel&&injReg&&INJ_BY[injSel].region!==injReg){injSel=null;setHash('#injuries')}
  renderChips();renderInj();if(!injSel&&window.__focus){if(injReg)window.__focusRegion(injReg);else window.__focus(null)}});
qEl.addEventListener('input',()=>{q=qEl.value.trim();if(mode==='run')renderRuns();else renderInj()});
// 點 3D 肌群：列出相關傷痛；再點一次取消
function pickMuscle(id){const m=injMus===id?null:id;resetSearch();injMus=m;injSel=null;setHash('#injuries');renderChips();renderInj();if(window.__focus)window.__focus(m,true)}
// 點 3D 痛點：直接打開那種傷痛
function pickSpot(id){injSel=null;if(!listed(INJ_BY[id]))resetSearch();renderChips();openInj(id)}
// 「重設」按鈕
function clearInj(){resetSearch();injSel=null;setHash('#injuries');renderChips();renderInj()}
// 依網址開啟：#run-跑法id 打開該跑法（例如 #run-tempo），#傷痛id 直接打開該傷痛（例如 #itbs），#injuries 打開傷痛清單，其餘是動作
function fromHash(){const h=location.hash.slice(1);
  if(h==='injuries'){setMode('inj');return}
  const rid=h.replace(/^run-/,'');
  if(rid!==h&&RUNS_BY[rid]){runsSel=rid;runsOpen=true;if(mode==='run'){runsGrp=null;q='';qEl.value='';renderChips();runsShow(true)}else{setMode('run');runsScroll()}return}
  const id=h.replace(/^inj\//,'');  // 也接受酸痛地圖的舊網址 #inj/傷痛id
  if(INJ_BY[id]){if(injSel===id&&mode==='inj')return;resetSearch();injSel=id;itab='run';if(mode==='inj'){renderChips();openInj(id,true)}else setMode('inj');return}
  if(!mode)setMode('move')}

// ---------- 跑步 ----------
const runsText=x=>norm([x.zh,x.en,...x.alias,RUNS_GROUP.find(g=>g[0]===x.group)[1]].join('|'));
const rng=a=>a[0]===a[1]?String(a[0]):a[0]+'–'+a[1];
function runsDetail(x){
  const link=[`<li>跑前：<button class="injlink" data-go="warm">暖身</button>，跑後：<button class="injlink" data-go="cool">收操</button></li>`];
  if(x.back)link.push(`<li>傷後回跑：到<button class="injlink" data-go="inj">傷痛</button>找到你的傷，看「回跑進程」</li>`);
  return `<div class="det rundet"><p class="injnote">一般訓練資訊，不是個人課表。${x.rev.by?'':'<span class="badge">內容審稿中</span>'}</p>
  <p class="injsum">${esc(x.sum)}</p>
  <dl class="inten"><div><dt>說話測試</dt><dd>${esc(x.talk)}</dd></div><div><dt>用力程度</dt><dd>${rng(x.rpe)}／10</dd></div>${x.hr?`<div><dt>最大心率（參考）</dt><dd>${rng(x.hr)}%</dd></div>`:''}</dl>
  <h4>目的</h4><p>${esc(x.goal)}</p>
  <h4>怎麼跑</h4>${ul(x.how)}
  <h4>課表</h4><dl class="plan"><div><dt>入門</dt><dd>${esc(x.plan.easy)}</dd></div><div><dt>進階</dt><dd>${esc(x.plan.adv)}</dd></div></dl>${x.wu?'<p class="msn">課表前後各加 10–15 分鐘輕鬆跑。</p>':''}
  <h4>常見錯誤</h4>${ul(x.wrong)}
  <h4>跑前跑後</h4><ul>${link.join('')}</ul>
  ${x.inj.length?`<h4>跑這種課時留意</h4><ul>${x.inj.map(i=>`<li><button class="injlink" data-inj="${i}">${esc(INJ_BY[i].zh)}</button></li>`).join('')}</ul>`:''}
  <h4>參考來源</h4><ul class="srcs">${x.src.map(srcLi).join('')}</ul></div>`}
const srcLi=([t,u])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`;
function renderRuns(){
  const items=RUNS.filter(x=>q?runsText(x).includes(norm(q)):!runsGrp||x.group===runsGrp);
  const top=`<div class="runintro"><p>有疼痛先看<button class="injlink" data-go="inj">傷痛</button>。跑步時胸痛、頭暈或異常喘不過氣，立刻停下並就醫。</p>
  <details class="rules"><summary>排課原則</summary><ul>${RUNS_RULES.map(([t,s])=>`<li>${esc(t)}${s?`（<a href="${esc(s[1])}" target="_blank" rel="noopener">來源</a>）`:''}</li>`).join('')}</ul></details></div>`;
  if(!items.length){listEl.innerHTML=top+'<p class="empty">找不到符合的跑法，換個關鍵字試試（中文或英文都可以）。</p>';return}
  listEl.innerHTML=top+RUNS_GROUP.filter(g=>items.some(x=>x.group===g[0])).map(([g,gn])=>`<div class="grp">${gn}</div>`+items.filter(x=>x.group===g).map(x=>{const on=x.id===runsSel,open=on&&runsOpen;
    return `<button class="row runrow${on?' on':''}" data-run="${x.id}" aria-expanded="${open}"><span class="dot g-${g}" aria-hidden="true"></span><span><span class="n">${esc(x.zh)}</span><span class="e">${esc(x.en)}</span></span><span class="ar"><span class="rp">用力 ${rng(x.rpe)}</span><i>▸</i></span></button>`+(open?runsDetail(x):'')}).join('')).join('')}
// 強度圖：橫向是時間，高度是用力程度
function runsShape(x){const f=document.getElementById('shape'),tot=x.shape.reduce((s,a)=>s+a[0],0);let t=0;
  const bars=x.shape.map(([m,r])=>{const w=m/tot*1000,gap=Math.min(2,w*.12),s=`<rect class="${r<=4?'g-easy':r<=7?'g-mid':'g-hard'}" x="${(t/tot*1000+gap/2).toFixed(1)}" y="${100-r*10}" width="${(w-gap).toFixed(1)}" height="${r*10}"/>`;t+=m;return s}).join('');
  f.innerHTML=`<figcaption><span>進階課表的強度變化</span><span>約 ${Math.round(tot)} 分鐘</span></figcaption><svg viewBox="0 0 1000 100" preserveAspectRatio="none" role="img" aria-label="${esc(x.zh)}的強度圖，全程約 ${Math.round(tot)} 分鐘，用力程度最高 ${Math.max(...x.shape.map(a=>a[1]))}／10">${bars}</svg>`}
// 顯示目前的跑法：清單、強度圖與左邊的人形
function runsShow(scroll){const x=RUNS_BY[runsSel];setHash('#run-'+x.id);renderRuns();runsShape(x);
  if(window.__runShow)window.__runShow('quads',x.spd<1?'jog':'run',x.zh,`用力程度 ${rng(x.rpe)}／10`,x.spd);if(scroll)runsScroll()}
function runsScroll(){requestAnimationFrame(()=>{const r=listEl.querySelector(`.row[data-run="${runsSel}"]`);if(r)r.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})})}
function openRun(id){runsOpen=runsSel===id?!runsOpen:true;runsSel=id;runsShow(runsOpen)}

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
      pane('back',`<ol class="backlist">${x.back.map(b=>`<li><b>${esc(b[0])}</b><span>${esc(b[1])}</span></li>`).join('')}</ol><p class="msn">每個階段都不痛、隔天也沒加劇，才進到下一階段；痛起來就退回上一階段。</p>`)}
  return `<div class="det injdet"><p class="injnote">以下為一般衛教資訊，不能取代醫師或物理治療師的評估。${x.rev&&x.rev.by?'':'<span class="badge">內容審稿中</span>'}</p>
  <p class="injsum">${esc(x.sum)}</p><p class="injmeta">${esc(meta)}</p>
  <h4>典型症狀</h4>${ul(x.sym)}${x.cause?`<h4>常見原因</h4>${ul(x.cause)}`:''}${x.test?`<h4>自我檢查</h4>${ul(x.test)}<p class="msn">只是參考，不能用來確定是不是這個傷痛。</p>`:''}
  <div class="redbox"><h4>何時就醫</h4><p class="redlead">出現以下任一項，請先停跑並就醫：</p>${ul(INJ_RED)}<p class="redlead">這個傷痛特別要注意：</p>${ul(x.red)}</div>
  ${body}
  ${x.prevent?`<h4>預防</h4>${ul(x.prevent)}`:''}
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
