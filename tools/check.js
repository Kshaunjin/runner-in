// Runner Tip｜資料檢查：node tools/check.js
// 檢查必填欄位、肌群 id、示範 id、容易混淆的傷痛 id、跑法資料；有錯誤時以非 0 結束。
const fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'..','js');
let src='';for(const f of['muscles','exercises','recovery','machines','massage','runner','runs','fuel','race','injuries'])src+=fs.readFileSync(path.join(dir,f+'.js'),'utf8')+'\n';
const {M,EX,RUN,RUNS,RUNS_GROUP,FUEL,FUEL_PH,FUEL_EV,RACE_DIST,RACE_CARB,planRace,INJ,INJ_REGION,VIEW}=new Function(src+';return {M,EX,RUN,RUNS,RUNS_GROUP,FUEL,FUEL_PH,FUEL_EV,RACE_DIST,RACE_CARB,planRace,INJ,INJ_REGION,VIEW}')();
const mus=new Set(M.map(m=>m.id)),regions=new Set(INJ_REGION.map(r=>r[0])),ids=new Set(INJ.map(x=>x.id));
const errs=[],err=(id,msg)=>errs.push(`${id}: ${msg}`);
const need=['id','zh','en','region','tier','muscles','sum','sym','red','run','diff','src','rev'],needFull=['cause','test','rec','ms','tr','back','prevent'];
const seen=new Set();
for(const x of INJ){
  if(seen.has(x.id))err(x.id,'id 重複');seen.add(x.id);
  for(const k of need.concat(x.med?[]:needFull)){const v=x[k];if(v==null||v===''||(Array.isArray(v)&&!v.length))err(x.id,`缺少 ${k}`)}
  if(!/^[a-z0-9-]+$/.test(x.id))err(x.id,'id 只能用小寫英文、數字與連字號');
  if(!regions.has(x.region))err(x.id,`region 不存在：${x.region}`);
  if(![1,2].includes(x.tier))err(x.id,'tier 必須是 1 或 2');
  for(const m of x.muscles||[])if(!mus.has(m))err(x.id,`肌群不存在：${m}`);
  if(!x.run||!['green','yellow','red'].includes(x.run.light)||!x.run.text)err(x.id,'run.light / run.text 不正確');
  if(x.med&&x.run&&x.run.light!=='red')err(x.id,'med 傷痛必須是紅燈');
  if(x.med)for(const k of['rec','ms','tr','back'])if(x[k]&&x[k].length)err(x.id,`med 傷痛不應有 ${k}`);
  for(const k of['rec','ms','tr'])for(const e of x[k]||[]){if(typeof e!=='string')err(x.id,`${k} 項目必須是字串`);else if(/^[A-Za-z][A-Za-z0-9]*$/.test(e)&&!EX[e])err(x.id,`${k} 示範不存在：${e}`)}
  for(const d of x.diff||[]){if(!Array.isArray(d)||d.length!==2)err(x.id,'diff 格式應為 [id, 說明]');else if(!ids.has(d[0]))err(x.id,`diff 指到不存在的傷痛：${d[0]}`);else if(d[0]===x.id)err(x.id,'diff 不能指向自己')}
  for(const b of x.back||[]){if(!Array.isArray(b)||b.length<2||b.length>3||!b[0]||!b[1])err(x.id,'back 格式應為 [名稱, 條件, 跑法 id（可省略）]');else if(b[2]&&!RUNS.some(r=>r.id===b[2]))err(x.id,`back 的跑法不存在：${b[2]}`)}
  for(const s of x.src||[])if(!Array.isArray(s)||!/^https:\/\//.test(s[1]||''))err(x.id,'src 格式應為 [標題, https 網址]');
  if(!x.spot||!x.spot.length||x.spot.some(p=>p.length!==3||p.some(n=>typeof n!=='number')||p[0]<0))err(x.id,'缺少 3D 痛點，或座標格式不是 [x,y,z]（x 要大於 0）');
  if(!VIEW[x.view])err(x.id,`鏡頭方向不存在：${x.view}`);
  if(!x.rev||!('by' in x.rev)||!('date' in x.rev))err(x.id,'rev 需有 by 與 date');
}
for(const c of RUN){const x='RUN/'+c.id;if(c.id!=='str')for(const i of c.items){const f=i[4];if(!f||!(f.s>=10&&f.s<=600)||(f.set&&!(f.set>=1&&f.set<=5)))err(x,`${i[2]} 缺少跟著做的秒數`);else if(/每側|每邊/.test(i[1])&&!f.side)err(x,`${i[2]} 是左右各做一次，要寫 side:1`)}
  if(c.short)for(const i of [...c.short.ids,...Object.keys(c.short.dose)])if(!c.items.some(t=>t[2]===i))err(x,`短版的動作不存在：${i}`)}
for(const c of RUN)for(const i of c.inj||[])if(!ids.has(i))err('RUN/'+c.id,`傷痛不存在：${i}`);
for(const c of RUN)for(const i of c.items){if(!EX[i[2]])err('RUN/'+c.id,`示範不存在：${i[2]}`);if(!mus.has(i[3]))err('RUN/'+c.id,`肌群不存在：${i[3]}`)}
const seenRun=new Set();
for(const x of RUNS){const id='RUNS/'+x.id;
  if(seenRun.has(x.id)||!/^[a-z0-9-]+$/.test(x.id))err(id,'id 重複或格式不正確');seenRun.add(x.id);
  for(const k of['zh','en','sum','rpe','talk','ben','fit','how','plan','shape','wrong','inj','src','rev'])if(x[k]==null||x[k]===''||(Array.isArray(x[k])&&!x[k].length&&k!=='inj'))err(id,`缺少 ${k}`);
  if(!RUNS_GROUP.some(g=>g[0]===x.group))err(id,`類別不存在：${x.group}`);
  if(!x.plan||!x.plan.easy||!x.plan.adv)err(id,'plan 需有 easy 與 adv');
  if(!x.rpe||x.rpe.length!==2||x.rpe[0]>x.rpe[1]||x.rpe.some(n=>n<0||n>10))err(id,'rpe 要在 0–10 之間');
  for(const s of x.shape||[])if(s.length<3||!(s[0]>0)||s[1]<0||s[1]>10||!s[2])err(id,'shape 格式應為 [分鐘, 0–10, 段落名稱]');
  if(Math.max(...x.shape.map(s=>s[1]))>x.rpe[1]&&x.id!=='easy')err(id,'強度圖超過用力程度上限');
  for(const i of x.inj||[])if(!ids.has(i))err(id,`傷痛不存在：${i}`);
  for(const s of x.src||[])if(!/^https:\/\//.test(s[1]||''))err(id,'src 格式應為 [標題, https 網址]');
}
const seenF=new Set(),phs=FUEL_PH.map(p=>p[0]);
for(const x of FUEL){const id='FUEL/'+x.id;
  if(seenF.has(x.id)||!/^[a-z0-9-]+$/.test(x.id))err(id,'id 重複或格式不正確');seenF.add(x.id);
  for(const k of['zh','main','ev','at','warn','src','rev'])if(!x[k]||(Array.isArray(x[k])&&!x[k].length))err(id,`缺少 ${k}`);
  if(!FUEL_EV[x.ev])err(id,`證據等級不存在：${x.ev}`);
  if(!Object.keys(x.at).length)err(id,'at 至少要有一個時段');
  for(const[k,a]of Object.entries(x.at)){if(!phs.includes(k)){err(id,`時段不存在：${k}`);continue}
    for(const f of['eff','t','s','how','bar'])if(!a[f]||(Array.isArray(a[f])&&!a[f].length))err(id,`${k} 缺少 ${f}`);
    const b=a.bar,ok=k==='mid'&&typeof b==='number'?b>0&&b<9:Array.isArray(b)&&b.length===2&&(k==='pre'?b[0]<=240&&b[0]>b[1]&&b[1]>=0:b[0]>=0&&b[0]<b[1]&&b[1]<=(k==='mid'?1:120));
    if(!ok)err(id,`${k} 的 bar 格式不正確`)}
  for(const s of x.src||[])if(!/^https:\/\//.test(s[1]||''))err(id,'src 格式應為 [標題, https 網址]');
}
// 比賽補給計畫：各種輸入都不能超過目標，時間要在比賽中、依序遞增
for(const[id,,d]of RACE_DIST)for(let m=d/1000*3;m<=Math.min(720,d/1000*12);m+=5)for(const[g]of RACE_CARB)for(let c=15;c<=50;c++){m=Math.round(m);const e=[0,30,45,60][c%4],r=planRace({d,m,g,c,e}),w=`RACE ${id} ${m} 分 ${g} g ${c} g`;
  if(r.err){err(w,r.err);continue}
  if(m<=60){if(!r.none||r.at.length)err(w,'1 小時以內不應補碳水');continue}
  const rate=c*60/r.gap;if(!r.gap||rate>r.g+.01||rate+r.drink>r.g+.6||r.g>g||(m<150&&r.g>60))err(w,'超過每小時目標');
  if(r.drink>20)err(w,'運動飲料的量太多');
  if(r.at.some((a,i)=>a.t>m-20||a.km>=d/1000||(i&&a.t<=r.at[i-1].t)))err(w,'時間或公里不正確');
  if((!e&&r.salt.length)||r.salt.some((a,i)=>a.t>m-20||(i&&a.t-r.salt[i-1].t<e))||r.salt.length>m/(e||1))err(w,'電解質膠囊的時間不正確');
  if(r.packs!==r.at.length+1)err(w,'包數不正確')}
// 跑法與傷痛連到補給的 id 與時段
for(const x of[...RUNS,...INJ])if(x.fuel){for(const f of x.fuel){const[i,k]=f.split(':'),y=FUEL.find(z=>z.id===i);if(f!=='time'&&f!=='race'&&!(y&&y.at[k]))err(x.id,`補給連結不存在：${f}`)}if(x.region&&!x.fuelNote)err(x.id,'有 fuel 時要寫 fuelNote')}
// 離線清單 sw.js 要和網頁用到的檔案一致
{const r=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),sw=r('sw.js'),L=new Function('registration','self','caches','skipWaiting','clients',sw+';return {FILES,LIBS}')({scope:'https://x/'},{addEventListener(){}}).FILES;
 const need=fs.readdirSync(dir).map(f=>'js/'+f);for(const f of need)if(!L.includes(f))err('sw.js',`FILES 少了 ${f}`);
 for(const f of L)if(f!=='./'&&!fs.existsSync(path.join(__dirname,'..',f)))err('sw.js',`檔案不存在：${f}`)}
const used=new Set([...RUN.flatMap(c=>c.items.map(i=>i[2])),...INJ.flatMap(x=>[...(x.rec||[]),...(x.ms||[]),...(x.tr||[])])]);
const idle=Object.keys(EX).filter(k=>!used.has(k));if(idle.length)console.log('沒有用到的示範：'+idle.join('、'));
if(errs.length){console.error(errs.join('\n'));console.error(`\n${errs.length} 個錯誤`);process.exit(1)}
console.log(`通過：示範動作 ${RUN.reduce((n,c)=>n+c.items.length,0)} 個，${RUNS.length} 種跑法，${FUEL.length} 類補給，${INJ.length} 種傷痛，0 個錯誤`);
