// Runner Tip｜資料檢查：node tools/check.js
// 檢查必填欄位、肌群 id、示範 id、容易混淆的傷痛 id、跑法資料；有錯誤時以非 0 結束。
const fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'..','js');
let src='';for(const f of['muscles','exercises','recovery','machines','massage','runner','runs','injuries'])src+=fs.readFileSync(path.join(dir,f+'.js'),'utf8')+'\n';
const {M,EX,RUN,RUNS,RUNS_GROUP,INJ,INJ_REGION,VIEW}=new Function(src+';return {M,EX,RUN,RUNS,RUNS_GROUP,INJ,INJ_REGION,VIEW}')();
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
  for(const b of x.back||[])if(!Array.isArray(b)||b.length!==2||!b[0]||!b[1])err(x.id,'back 格式應為 [名稱, 條件]');
  for(const s of x.src||[])if(!Array.isArray(s)||!/^https:\/\//.test(s[1]||''))err(x.id,'src 格式應為 [標題, https 網址]');
  if(!x.spot||!x.spot.length||x.spot.some(p=>p.length!==3||p.some(n=>typeof n!=='number')||p[0]<0))err(x.id,'缺少 3D 痛點，或座標格式不是 [x,y,z]（x 要大於 0）');
  if(!VIEW[x.view])err(x.id,`鏡頭方向不存在：${x.view}`);
  if(!x.rev||!('by' in x.rev)||!('date' in x.rev))err(x.id,'rev 需有 by 與 date');
}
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
const used=new Set([...RUN.flatMap(c=>c.items.map(i=>i[2])),...INJ.flatMap(x=>[...(x.rec||[]),...(x.ms||[]),...(x.tr||[])])]);
const idle=Object.keys(EX).filter(k=>!used.has(k));if(idle.length)console.log('沒有用到的示範：'+idle.join('、'));
if(errs.length){console.error(errs.join('\n'));console.error(`\n${errs.length} 個錯誤`);process.exit(1)}
console.log(`通過：示範動作 ${RUN.reduce((n,c)=>n+c.items.length,0)} 個，${RUNS.length} 種跑法，${INJ.length} 種傷痛，0 個錯誤`);
