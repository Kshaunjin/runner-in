// Runner Tip｜比賽補給計畫：依距離與完賽時間，排出賽前到賽後什麼時候吃什麼
// planRace 只做計算，規則和 fuel.js 的「跑多久，補多少」一致；下半部是畫面。
const RACE_DIST=[['10k','10K',10000,70],['half','半馬',21098,130],['full','全馬',42195,270]];  // id、名稱、公尺、預設完賽分鐘
const RACE_CARB=[[30,'沒練過'],[60,'一般'],[90,'練過高碳水']];
const RACE_GAP=[10,15,20,30,40,45,50,60,70,80,90,100];  // 兩包能量膠間隔幾分鐘
const RACE_SALT=[[0,'不用'],[60,'每 60 分'],[45,'每 45 分'],[30,'每 30 分']];  // 電解質膠囊間隔幾分鐘，以包裝為準
const hm=m=>Math.floor(m/60)+':'+String(Math.round(m%60)).padStart(2,'0');
// d 公尺、m 完賽分鐘、g 每小時碳水目標、c 一包能量膠的碳水、e 電解質膠囊間隔（0 不用）
function planRace({d,m,g,c,e=0}){
  const pace=m/(d/1000),err=!(d>=1000&&d<=100000)?'距離請填 1–100 公里。':!(m>=15&&m<=720)?'完賽時間請填 15 分鐘到 12 小時。':!(c>=15&&c<=50)?'一包能量膠的碳水請填 15–50 g。':pace<2.5||pace>20?'距離和完賽時間對不起來，請再檢查一次。':'';
  if(err)return{err};
  if(m<=60)return{pace,none:true,g:0,gap:0,at:[],salt:[],drink:0,packs:0};
  const goal=m<150?Math.min(g,60):g;               // 2.5 小時以內，每小時最多 60 g
  const gap=RACE_GAP.find(x=>x>=c/goal*60);         // 能量膠不超過目標，差額用運動飲料補
  const at=[];for(let t=Math.min(gap,45);t<=m-20;t+=gap)at.push({t,km:d/1000*t/m});
  // 膠囊要配水吞：接下來 10 分鐘內有能量膠就等到那時一起吃；只往後挪，間隔不會短於設定
  const salt=[];if(e)for(let t=e;;t+=e){const n=at.find(a=>a.t>=t&&a.t<=t+10);if(n)t=n.t;if(t>m-20)break;salt.push({t,km:d/1000*t/m})}
  const drink=Math.min(20,Math.round(goal-c*60/gap));  // 上限 20 g（約 330 ml），避免為了補碳水喝太多
  return{pace,g:goal,cut:goal<g,gap,at,salt,drink:drink>=5?drink:0,packs:at.length+1}}

if(typeof document!=='undefined'){
const el=id=>document.getElementById(id),box=el('racebox'),svg=el('rSvg'),SITE='https://kshaunjin.github.io/runner-tip/';
let s={d:42195,m:270,g:60,c:25,caf:0,e:0,own:0},r=null;
const ok=x=>x&&[x.d,x.m,x.c].every(Number.isFinite)&&RACE_CARB.some(a=>a[0]===x.g)&&RACE_SALT.some(a=>a[0]===(x.e||0));
try{const x=JSON.parse(localStorage.getItem('runner-tip-race'));if(ok(x))s={...s,...x}}catch(e){}
const hash=()=>`#race-${Math.round(s.d)}-${s.m}-${s.g}-${s.c}-${s.caf?1:0}${s.e?'-'+s.e:''}`;
const km=v=>String(+(v/1000).toFixed(1)),name=()=>{const x=RACE_DIST.find(a=>a[2]===s.d);return x?x[1]:km(s.d)+' 公里'};
const paceT=p=>{const q=Math.round(p*60);return Math.floor(q/60)+':'+String(q%60).padStart(2,'0')};
// 時間表：[時間, 公里, 吃什麼, 說明]
function rows(){const o=[];if(r.none)return o;
  o.push(['起跑前 1–4 小時','','正餐','選低油、低纖、平常吃慣的；吃不下就改成能量果凍']);
  if(s.caf)o.push(['起跑前約 60 分','','咖啡因','從 100 mg 以下試起，單次不超過 200 mg，含量看包裝']);
  o.push(['起跑前 5–15 分','','能量膠 1 包','配幾口水']);
  const S=r.salt.map(a=>a.t),G=r.at.map(a=>a.t);
  [...r.at,...r.salt.filter(a=>!G.includes(a.t))].sort((a,b)=>a.t-b.t).forEach(a=>o.push([hm(a.t),a.km.toFixed(1)+' km',[G.includes(a.t)&&'能量膠 1 包',S.includes(a.t)&&'電解質膠囊 1 份'].filter(Boolean).join('＋'),'配水']));
  o.push(['跑後 2 小時內','','正餐加蛋白質','蛋白質 20–40 g，豆漿、牛奶、雞蛋都可以']);return o}
function notes(){if(r.none)return['1 小時以內不用補碳水，口渴就喝水。'];const n=['水：口渴就喝，不要硬灌。'];
  if(r.drink)n.push(`能量膠不夠的部分，用運動飲料補：每小時約 ${r.drink} g 碳水，大約 ${Math.round(r.drink/6*10)*10} ml，在補給站分次喝。喝不下就算了，不要為了補碳水硬喝。`);
  if(r.cut)n.push('2.5 小時以內的比賽，每小時 60 g 就夠，已經改用 60 g 計算。');
  if(r.g>=60)n.push('每小時 60 g 以上，要先在平常的長跑練習過；腸胃不舒服就先減量。');
  if(r.g>60)n.push('選葡萄糖加果糖配方的能量膠。');
  if(s.g===30&&s.m>=150)n.push('沒練過就先用 30 g；之後在長跑慢慢加到 60 g。');
  if(s.caf)n.push('後半段也可以把一包換成含咖啡因的能量膠。咖啡、茶、能量飲料都要算，一天不超過 400 mg。懷孕、服藥中或未成年不要用，或先問醫師。');
  if(s.e){if(s.m<240)n.push('4 小時以內，多數人不需要電解質膠囊；流汗很多、天氣很熱時再考慮。');
    n.push('電解質膠囊：1 份是幾顆、多久吃一次，都以包裝為準，不要超過。同時喝運動飲料或電解質飲料時，鈉要一起算。');
    n.push('膠囊沒有證據能預防抽筋，也擋不住喝太多水造成的低血鈉。有高血壓、心臟病或腎臟病，先問醫師。')}
  else if(s.m>=240)n.push('流汗很多的人，可以在上面選電解質膠囊，或把一部分的水換成電解質飲料。');
  if(s.m>360)n.push('超過 6 小時，只吃能量膠容易膩，可以把幾包換成香蕉或能量棒。');
  n.push('比賽日不試新東西，這份計畫先在長跑試過 2–3 次。');return n}
const bag=()=>r.none?'':`能量膠 ${r.packs} 包（起跑前 1 包、途中 ${r.at.length} 包），可以多帶 1 包備用${r.salt.length?`；電解質膠囊 ${r.salt.length} 份`:''}`;
function text(){const head=`${name()} ${hm(s.m)} 補給計畫（每公里 ${paceT(r.pace)}）`;
  return[head,...rows().map(a=>`${a[0]}${a[1]?`（${a[1]}）`:''} ${a[2]}${a[3]==='配水'?'，配水':''}`),bag()&&'要帶：'+bag(),...notes().map(n=>'・'+n),'一般資訊，不能取代醫師或營養師的建議。',SITE+hash()].filter(Boolean).join('\n')}
function out(){r=planRace(s);const o=el('raceOut');
  try{localStorage.setItem('runner-tip-race',JSON.stringify(s))}catch(e){}
  if(r.err)o.innerHTML=`<p class="empty">${r.err}</p>`;
  else{setHash(hash());
    o.innerHTML=`<p class="racesum">每公里 <b>${paceT(r.pace)}</b>${r.none?'':`，要帶能量膠 <b>${r.packs}</b> 包${r.salt.length?`、電解質膠囊 <b>${r.salt.length}</b> 份`:''}`}</p>`+(r.none?'':`<table class="racetab"><thead><tr><th>時間</th><th>公里</th><th>吃什麼</th></tr></thead><tbody>${rows().map(a=>`<tr class="${a[1]?'mid':''}"><td${a[1]?'':' colspan="2"'}>${a[0]}</td>${a[1]?`<td>${a[1].replace(' km','')}</td>`:''}<td><b>${a[2]}</b><span>${a[3]}</span></td></tr>`).join('')}</tbody></table><p class="racebag"><b>要帶</b>${bag()}</p>`)+
    ul(notes())+`<div class="racebtns"><button class="chip" data-copy="t">複製成文字</button><button class="chip" data-copy="u">複製網址</button><span role="status" id="raceMsg"></span></div><textarea id="raceTa" readonly hidden aria-label="補給計畫文字"></textarea>`}
  top()}
function top(){el('rcName').textContent=r.err?'請檢查輸入':`${name()}　${hm(s.m)}`;el('rcPace').textContent=r.err?'':`每公里 ${paceT(r.pace)}`;
  el('rcPack').textContent=r.err?'':r.none?'不用補碳水':`能量膠 ${r.packs} 包`;el('rcGap').textContent=r.err||r.none?'':`途中每 ${r.gap} 分鐘 1 包`;el('rcSalt').textContent=r.err||!r.salt.length?'':`電解質膠囊 ${r.salt.length} 份`;draw()}
// 賽道：來回折返的路線，依距離標出每次補給
function draw(){const w=svg.clientWidth,h=svg.clientHeight;if(!r||r.err||w<50||h<50){svg.innerHTML='';return}
  const wide=w>=430&&h>=240,lab=wide?50:26,n=Math.max(1,Math.min(Math.floor(h/(wide?92:62)),Math.ceil((r.at.length+2)*(wide?74:46)/(w-80)))),rh=Math.min(wide?130:80,h/n),y0=(h-rh*n)/2+(rh-lab)/2,q=n>1?rh/2:0,L=Math.max(q+8,30),R=w-L,len=R-L;
  const P=f=>{const k=Math.min(n-1,Math.floor(f*n)),u=f*n-k;return[k%2?R-u*len:L+u*len,y0+k*rh]};
  let path=`M${L} ${y0}`;for(let k=0;k<n;k++){const e=k%2?L:R;path+=`H${e}`;if(k<n-1)path+=`A${q} ${q} 0 0 ${k%2?0:1} ${e} ${y0+(k+1)*rh}`}
  const used=[],mark=(f,a,b,c)=>{const[x,y]=P(f),half=Math.max(a.length*(wide?4.6:4.2),b&&wide?b.length*3.6:0)+3+(/[\u4e00-\u9fff]/.test(a)?a.length*4:0);
    const hit=used.some(t=>t[1]===y&&Math.abs(t[0]-x)<t[2]+half);if(!hit)used.push([x,y,half]);
    return `<circle class="${c}" cx="${x}" cy="${y}" r="${wide?9:7}"/>`+(hit?'':`<text class="rt" x="${x}" y="${y+(wide?28:22)}" text-anchor="middle">${a}</text>${b&&wide?`<text class="ax" x="${x}" y="${y+44}" text-anchor="middle">${b}</text>`:''}`)};
  const ends=mark(0,'起跑','','re')+mark(1,'終點',km(s.d)+' km','re');
  svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.innerHTML=`<path class="rp1" d="${path}"/><path class="rp2" d="${path}"/>${ends}${r.at.map(a=>mark(a.t/s.m,hm(a.t),a.km.toFixed(1)+' km',r.salt.some(q=>q.t===a.t)?'rg rs':'rg')).join('')}${r.salt.filter(a=>!r.at.some(q=>q.t===a.t)).map(a=>mark(a.t/s.m,hm(a.t),a.km.toFixed(1)+' km','rs')).join('')}`;
  svg.setAttribute('aria-label',r.none?'1 小時以內，途中不用補碳水':`賽道上的補給點：${r.at.map(a=>`${hm(a.t)}，${a.km.toFixed(1)} 公里`).join('；')}`)}
new ResizeObserver(draw).observe(svg);
const press=(k,v,t,on)=>`<button class="chip" data-${k}="${v}" aria-pressed="${on}">${t}</button>`;
function form(){const own=s.own||!RACE_DIST.some(a=>a[2]===s.d);
  return `<button class="injlink raceback" data-raceoff>← 回到補給品</button><form class="raceform" id="raceForm" onsubmit="return false">
  <div><span class="rl">距離</span><div class="chips">${RACE_DIST.map(a=>press('rd',a[0],a[1],!own&&a[2]===s.d)).join('')}${press('rd','own','自訂',own)}</div>${own?`<label class="ownd"><input type="number" name="km" inputmode="decimal" min="1" max="100" step="0.1" value="${km(s.d)}"> 公里</label>`:''}</div>
  <div><span class="rl">預計完賽時間</span><label><input type="number" name="hh" inputmode="numeric" min="0" max="12" value="${Math.floor(s.m/60)}"> 小時</label><label><input type="number" name="mm" inputmode="numeric" min="0" max="59" value="${s.m%60}"> 分</label></div>
  <div><span class="rl">每小時碳水</span><div class="chips">${RACE_CARB.map(a=>press('rc',a[0],`${a[0]} g ${a[1]}`,a[0]===s.g)).join('')}</div></div>
  <div><span class="rl">一包能量膠的碳水</span><label><input type="number" name="c" inputmode="numeric" min="15" max="50" value="${s.c}"> g（看包裝）</label></div>
  <div><span class="rl">電解質膠囊（流汗很多、超過約 4 小時才需要）</span><div class="chips">${RACE_SALT.map(a=>press('re',a[0],a[1],a[0]===(s.e||0))).join('')}</div></div>
  <div><label class="rcaf"><input type="checkbox" name="caf"${s.caf?' checked':''}> 使用咖啡因</label></div></form>`}
function show(){chipsEl.innerHTML='';h2El.textContent='比賽補給計畫';
  listEl.innerHTML=form()+`<div id="raceOut"></div><ul class="fuelsafe">${FUEL_SAFE.map(t=>`<li>${t}</li>`).join('')}</ul><p class="injnote">一般資訊，不能取代醫師或營養師的建議。${FREV.by?'':'<span class="badge">內容審稿中</span>'}</p>`;out()}
listEl.addEventListener('input',e=>{const f=e.target.closest('#raceForm');if(!f)return;const v=k=>f.elements[k].value===''?NaN:+f.elements[k].value;
  if(f.elements.km)s.d=Math.round(v('km')*1000);s.m=Math.round((v('hh')||0)*60+(v('mm')||0));s.c=Math.round(v('c'));s.caf=f.elements.caf.checked?1:0;out()});
listEl.addEventListener('click',e=>{const b=e.target.closest('[data-rd],[data-rc],[data-re],[data-copy],[data-raceoff]');if(!b)return;
  if('raceoff'in b.dataset){raceOn=false;fuelOpen=false;renderChips();fuelShow();toTop();return}
  if(b.dataset.copy){copy(b.dataset.copy==='t'?text():SITE+hash());return}
  if(b.dataset.rd){const x=RACE_DIST.find(a=>a[0]===b.dataset.rd);s.own=x?0:1;if(x){s.d=x[2];s.m=x[3]}}else if(b.dataset.re)s.e=+b.dataset.re;else s.g=+b.dataset.rc;
  const k=b.dataset.rd?`[data-rd="${b.dataset.rd}"]`:b.dataset.re?`[data-re="${b.dataset.re}"]`:`[data-rc="${b.dataset.rc}"]`;const t=document.createElement('div');t.innerHTML=form();el('raceForm').replaceWith(t.querySelector('form'));out();listEl.querySelector(k).focus({preventScroll:true})});
async function copy(t){const m=el('raceMsg'),ta=el('raceTa');let done=false;
  try{await navigator.clipboard.writeText(t);done=true}catch(e){ta.hidden=false;ta.value=t;ta.select();try{done=document.execCommand('copy')}catch(x){}ta.hidden=done}
  m.textContent=done?'已複製':'請長按下方文字複製'}
window.toTop=()=>{if(innerWidth>900)document.querySelector('.panel').scrollTop=0;else scrollTo(0,0)};
window.__race={show,hash,active(v){box.hidden=!v},
  // 網址 #race-公尺-分鐘-每小時碳水-一包碳水-咖啡因-電解質膠囊間隔（可省略）
  open(h){const q=/^race-(\d+)-(\d+)-(\d+)-(\d+)-([01])(?:-(\d+))?$/.exec(h);if(q){const x={d:+q[1],m:+q[2],g:+q[3],c:+q[4],caf:+q[5],e:+(q[6]||0),own:0};if(ok(x)&&!planRace(x).err)s=x}}};
}
