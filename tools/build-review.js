// Runner Tip｜審稿文件：從 js/ 的資料產生 review/ 裡的三份 Word 檔，內容和網站完全一致
// 執行：npm install docx（只需要一次），再 node tools/build-review.js
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const D=require('docx'),{Paragraph:P,TextRun:T,Table,TableRow,TableCell,WidthType,ShadingType}=D;
const src=['muscles','exercises','recovery','machines','massage','runner','flow','runs','fuel','race','injuries'].map(f=>fs.readFileSync(path.join(root,'js',f+'.js'),'utf8')).join('\n');
const {flowMin,flowSteps,M,EX,RUN,RUNS,RUNS_GROUP,RUNS_RULES,FUEL,FUEL_PH,FUEL_EV,FUEL_TIME,FUEL_SAFE,FUEL_RULES,planRace,INJ,INJ_REGION,INJ_RED,INJ_LIGHT}=new Function(src+';return {flowMin,flowSteps,M,EX,RUN,RUNS,RUNS_GROUP,RUNS_RULES,FUEL,FUEL_PH,FUEL_EV,FUEL_TIME,FUEL_SAFE,FUEL_RULES,planRace,INJ,INJ_REGION,INJ_RED,INJ_LIGHT}')();
const SITE='https://kshaunjin.github.io/runner-tip/',FONT={ascii:'Arial',hAnsi:'Arial',cs:'Arial',eastAsia:'Microsoft JhengHei'},W=9866;
const BY=Object.fromEntries(INJ.map(x=>[x.id,x])),RN=Object.fromEntries(RUNS.map(x=>[x.id,x]));
const strip=s=>String(s).replace(/<[^>]+>/g,'');
const t=(s,o={})=>new T({text:strip(s),font:FONT,size:22,...o});
const p=(s,o={})=>new P({spacing:{after:100,line:300},...o,children:Array.isArray(s)?s:[t(s)]});
const h=(s,l=1,id)=>new P({heading:l===1?D.HeadingLevel.HEADING_1:D.HeadingLevel.HEADING_2,children:id?[new D.Bookmark({id,children:[new T({text:s})]})]:[new T({text:s})]});
const link=(s,u)=>new D.ExternalHyperlink({link:u,children:[t(s,{style:'Hyperlink'})]});
const jump=(s,id)=>new D.InternalHyperlink({anchor:id,children:[t(s,{style:'Hyperlink'})]});
const bul=a=>a.map(x=>new P({numbering:{reference:'b',level:0},spacing:{after:40,line:280},children:Array.isArray(x)?x:[t(x)]}));
const num=(a,ref)=>a.map(x=>new P({numbering:{reference:ref,level:0},spacing:{after:60,line:290},children:[t(x)]}));
const bd={style:D.BorderStyle.SINGLE,size:4,color:'B8C2D0'},borders={top:bd,bottom:bd,left:bd,right:bd};
const cell=(c,w,o={})=>new TableCell({width:{size:w,type:WidthType.DXA},borders,margins:{top:70,bottom:70,left:110,right:110},shading:o.fill?{type:ShadingType.CLEAR,color:'auto',fill:o.fill}:undefined,
  children:(Array.isArray(c)?c:[c]).map(x=>typeof x==='string'?new P({spacing:{after:30,line:280},children:[t(x,{bold:o.bold})]}):x)});
function table(head,rows,ws){return new Table({width:{size:W,type:WidthType.DXA},columnWidths:ws,rows:[new TableRow({tableHeader:true,cantSplit:true,children:head.map((x,i)=>cell(x,ws[i],{bold:true,fill:'DCE9F7'}))}),
  ...rows.map(r=>new TableRow({cantSplit:true,children:r.map((x,i)=>cell(x,ws[i],{bold:i===0&&typeof x==='string',fill:i===0?'F4F7FB':undefined}))}))]})}
const gap=()=>new P({spacing:{after:80},children:[]});
const ITEM=[1750,5016,3100],item=rows=>table(['欄位','目前內容','修改意見'],rows.filter(r=>r&&r[1]&&r[1].length).map(r=>[...r,'']),ITEM);
const verdict=p([t('結論：',{bold:true}),t('☐ 可以直接使用　　☐ 修改後可用　　☐ 不建議刊登')],{keepNext:true});
const srcs=a=>a.map(s=>new P({spacing:{after:30,line:280},children:[link(s[0],s[1])]}));
const ex=(x,id)=>{if(!EX[id])return id;const m=x.muscles.map(k=>M.find(q=>q.id===k)).find(q=>q&&q.ex[id]);return EX[id].n+(m?`（${m.ex[id]}）`:'')};

function build(file,title,who,intro,ask,index,body){
  const first=[new P({heading:D.HeadingLevel.TITLE,children:[new T({text:title})]}),
    p(`給：${who}`),p(intro),p([t('網站：'),link(SITE,SITE)]),
    h('怎麼審'),...num(['先回答「最需要你確認的問題」。時間不多的話，只做這一部分也很有幫助。','再看各項內容，在「修改意見」欄寫下要改的地方；沒問題就留空，並勾選結論。','也可以直接改「目前內容」，改之前請先開啟 Word 的「追蹤修訂」。','特別留意會讓人延誤就醫、受傷或誤用的寫法。'],'n1'),
    h('審稿人資料'),table(['項目','請填寫'],[['姓名',''],['職稱與證照',''],['審稿日期',''],['是否同意在網站上顯示姓名與日期','☐ 同意　　☐ 不同意'],['利益關係（例如任職補給品公司）','']],[3900,W-3900]),
    h('最需要你確認的問題'),table(['問題','目前的寫法','你的意見'],ask.map(a=>[...a,'']),[3000,3766,3100]),
    h('項目清單'),p('點名稱可以跳到該項。'),table(index[0],index[1],index[2])];
  const doc=new D.Document({creator:'Runner Tip',title,styles:{default:{document:{run:{font:FONT,size:22}},
      title:{run:{font:FONT,size:40,bold:true,color:'10305C'},paragraph:{spacing:{before:0,after:200},keepNext:true}},
      heading1:{run:{font:FONT,size:30,bold:true,color:'10305C'},paragraph:{spacing:{before:340,after:120},keepNext:true}},
      heading2:{run:{font:FONT,size:25,bold:true,color:'C2410C'},paragraph:{spacing:{before:300,after:80},keepNext:true}}}},
    numbering:{config:[{reference:'b',levels:[{level:0,format:D.LevelFormat.BULLET,text:'•',alignment:D.AlignmentType.LEFT,style:{paragraph:{indent:{left:300,hanging:220}}}}]},
      {reference:'n1',levels:[{level:0,format:D.LevelFormat.DECIMAL,text:'%1.',alignment:D.AlignmentType.LEFT,style:{paragraph:{indent:{left:420,hanging:420}}}}]}]},
    sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:1080,bottom:1080,left:1020,right:1020}}},
      footers:{default:new D.Footer({children:[new P({alignment:D.AlignmentType.CENTER,children:[t(title+'　',{size:18,color:'5A6778'}),new T({children:[D.PageNumber.CURRENT,' / ',D.PageNumber.TOTAL_PAGES],font:FONT,size:18,color:'5A6778'})]})]})},
      children:[...first,...body]}]});
  return D.Packer.toBuffer(doc).then(b=>{fs.mkdirSync(path.join(root,'review'),{recursive:true});fs.writeFileSync(path.join(root,'review',file),b);console.log(file,Math.round(b.length/1024)+' KB')})}

// ---------- 傷痛 ----------
const regs=INJ_REGION.filter(r=>INJ.some(x=>x.region===r[0]));
const injBody=[h('所有傷痛共用的內容'),item([['何時就醫（每頁都顯示）',bul(INJ_RED)],['可以跑嗎',bul(['綠，可照常跑：疼痛 0–2/10，隔天沒有更痛','黃，減量調整：疼痛 3–4/10，或隔天早上更緊更痛','紅，先停跑：疼痛 5/10 以上、跛行，或出現任何就醫警訊'])],['回跑規則','每個階段都不痛、隔天也沒加劇，才進到下一階段；痛起來就退回上一階段。'],['按摩提醒','力道以「痠但舒服」為準，不要按到刺痛或麻；腫脹、瘀青或剛受傷的地方先不要按。']])];
for(const[r,n]of regs){injBody.push(h(n));for(const x of INJ.filter(i=>i.region===r)){
  injBody.push(h(`${x.zh}　${x.en}`,2,'i-'+x.id),p([link('在網站上看',SITE+'#'+x.id)],{keepNext:true}),verdict,item([
    ['說明',x.sum],['典型症狀',bul(x.sym)],x.cause&&['常見原因',bul(x.cause)],x.test&&['自我檢查',bul(x.test)],['特別要就醫的情況',bul(x.red)],
    ['可以跑嗎',`${INJ_LIGHT[x.run.light]}：${x.run.text}`],x.rec&&['恢復方法',bul(x.rec.map(i=>ex(x,i)))],x.ms&&['徒手按摩',bul(x.ms.map(i=>ex(x,i)))],x.tr&&['重訓加強',bul(x.tr.map(i=>ex(x,i)))],
    x.back&&['回跑進程',bul(x.back.map(b=>`${b[0]}：${b[1]}`))],x.prevent&&['預防',bul(x.prevent)],x.fuelNote&&['補給',x.fuelNote],['容易混淆',bul(x.diff.map(d=>`${BY[d[0]].zh}：${d[1]}`))],['參考來源',srcs(x.src)]]))}}
const one=INJ.filter(x=>x.src.length<2);
// ---------- 跑步、動作、重訓 ----------
const rg=a=>a[0]===a[1]?a[0]:a[0]+'–'+a[1],runBody=[h('排課原則'),table(['原則','來源','修改意見'],RUNS_RULES.map(r=>[r[0],r[1]?srcs([r[1]]):'','']),[4200,2900,2766])];
for(const[g,n]of RUNS_GROUP){runBody.push(h(`跑法：${n}`));for(const x of RUNS.filter(r=>r.group===g))runBody.push(h(`${x.zh}　${x.en}`,2,'r-'+x.id),p([link('在網站上看',SITE+'#run-'+x.id)],{keepNext:true}),verdict,item([
  ['說明',x.sum],['用力程度',`${rg(x.rpe)}／10${x.hr?`；最大心率 ${rg(x.hr)}%`:''}`],['說話測試',x.talk],['訓練效益',bul(x.ben)],['適合誰',x.fit],['怎麼跑',bul(x.how)],['避免',bul(x.wrong)],['入門課表',x.plan.easy],['進階課表',x.plan.adv],
  ['要留意的傷',x.inj.map(i=>BY[i].zh).join('、')],['參考來源',srcs(x.src)]]))}
for(const c of RUN){runBody.push(h(c.id==='str'?'重訓':`動作：${c.name}`,1,'m-'+c.id),p(c.intro),table(['動作','建議量','動作重點','修改意見'],c.items.map(i=>[i[0],i[1],bul(EX[i[2]].c),'']),[2000,1650,3516,2700]))}
// ---------- 補給 ----------
const fuelBody=[h('固定顯示的安全提醒'),item(FUEL_SAFE.map((s,i)=>[`提醒 ${i+1}`,s])),h('跑多久，補多少'),item(FUEL_TIME),h('補給原則'),table(['原則','來源','修改意見'],FUEL_RULES.map(r=>[r[0],r[1]?srcs([r[1]]):'',''])
  ,[4200,2900,2766]),h('14 類補給品')];
for(const x of FUEL)fuelBody.push(h(x.zh,2,'f-'+x.id),p([link('在網站上看',SITE+'#fuel-'+x.id)],{keepNext:true}),verdict,item([['主要補什麼',x.main],['證據等級',`${FUEL_EV[x.ev][0]}：${FUEL_EV[x.ev][1]}`],
  ...FUEL_PH.filter(([k])=>x.at[k]).map(([k,n])=>[n,bul([`效果：${x.at[k].eff}`,`時機：${x.at[k].t}`,...x.at[k].how])]),['注意',bul(x.warn)],['參考來源',srcs(x.src)]]));
const hm=m=>Math.floor(m/60)+':'+String(m%60).padStart(2,'0');
const demo=[['10K',10000,70,30],['半馬',21098,130,60],['全馬',42195,210,90],['全馬',42195,270,60],['全馬',42195,330,30]];
fuelBody.push(h('比賽補給計畫的計算結果',1,'f-race'),p('使用者輸入距離、完賽時間、每小時碳水目標和一包能量膠的碳水，網站自動排出時間表。以下以一包 25 g 計算。'),
  table(['情境','網站算出的結果','修改意見'],demo.map(([n,d,m,g])=>{const r=planRace({d,m,g,c:25});return[`${n} ${hm(m)}，每小時 ${g} g`,bul([`起跑前 5–15 分鐘 1 包，途中每 ${r.gap} 分鐘 1 包，共 ${r.packs} 包`,`途中時間：${r.at.map(a=>hm(a.t)).join('、')}`,r.drink?`另外用運動飲料補每小時約 ${r.drink} g`:'不用另外補運動飲料']),'']}),[2500,4466,2900]),
  gap(),item([['計算規則',bul(['1 小時以內不補碳水','2.5 小時以內，每小時最多 60 g','第一包最晚在 45 分鐘，最後 20 分鐘不再吃','運動飲料每小時最多算 20 g 碳水（約 330 ml）','不給固定喝水量，只提醒口渴就喝'])],['電解質膠囊',bul(['預設不使用，標示「流汗很多、超過約 4 小時才需要」','可選每 60、45 或 30 分鐘 1 份，以包裝為準','提醒沒有證據能預防抽筋，也擋不住喝太多水造成的低血鈉','高血壓、心臟病或腎臟病，先問醫師'])],['咖啡因',bul(['預設不使用','起跑前約 60 分鐘，從 100 mg 以下試起，單次不超過 200 mg，一天不超過 400 mg','懷孕、服藥中或未成年不要用，或先問醫師'])]]));

(async()=>{
await build('injuries-review.docx','Runner Tip 傷痛內容審稿','物理治療師、運動醫學醫師',`這份文件收錄網站上的 ${INJ.length} 種跑步傷痛。內容由 AI 協助整理公開資料，還沒有經過專業審稿，目前在網站上標示「內容審稿中」。`,[
 ['就醫警訊有沒有漏掉重要的情況？','共用警訊沒有列出血栓、大小便失禁或會陰麻木、胸痛，只寫在相關的個別傷痛（小腿拉傷、抽筋、下背痛、岔氣）。'],
 ['用疼痛分數決定能不能跑，門檻合適嗎？','0–2 可照常跑，3–4 減量，5 以上停跑。'],
 ['自行調整多久沒改善，就該就醫？','2 週。'],
 ['回跑的起點和進度合適嗎？','多數傷痛：快走 30 分鐘不痛，再跑 1 分走 1 分 × 10，之後每週增加不超過約 10%。'],
 ['哪些傷痛的燈號應該調整？',`綠燈：${INJ.filter(x=>x.run.light==='green').map(x=>x.zh).join('、')}。紅燈：${INJ.filter(x=>x.run.light==='red').map(x=>x.zh).join('、')}。其餘是黃燈。`],
 ['重訓加強和按摩，有沒有不適合急性期的？','網站沒有逐一標明哪個動作要等到哪個階段才能做。'],
 ['有沒有建議的參考來源？',`只有一個來源的有 ${one.length} 種：${one.map(x=>x.zh).join('、')}。`]],
 [['傷痛','部位','目前燈號','結論'],INJ.map(x=>[[new P({children:[jump(x.zh,'i-'+x.id)]})],regs.find(r=>r[0]===x.region)[1],INJ_LIGHT[x.run.light],'☐ 可用　☐ 要改']),[3900,1700,1766,2500]],injBody);
await build('running-review.docx','Runner Tip 跑步與訓練內容審稿','跑步教練、體能教練',`這份文件收錄網站上的 ${RUNS.length} 種跑法，以及 ${RUN.reduce((n,c)=>n+c.items.length,0)} 個暖身、馬克操、收操與重訓動作。內容由 AI 協助整理公開資料，還沒有經過專業審稿。`,[
 ['入門課表對一般跑者會不會太重？','先能連續輕鬆跑 30 分鐘，再開始高強度課。'],
 ['高強度課的次數與間隔合適嗎？','每週最多 2 次中等或高強度課，中間至少隔一天；主要參考菁英選手的資料。'],
 ['單次距離的上限合適嗎？','不超過近 30 天最長一次的 110%。傷痛頁另外寫「每週增加不超過約 10%」，兩者是否要統一？'],
 ['用力程度、說話測試與最大心率對得起來嗎？','每種跑法都有用力程度，部分有最大心率百分比。'],
 ['漸速跑、馬拉松配速跑、加速跑的效益寫對了嗎？','這三種找到的資料最少。'],
 ['「跟著做」的秒數合適嗎？',`每次秒數：${RUN.filter(c=>c.id!=='str').map(c=>`${c.name}（約 ${flowMin(c.items)} 分鐘）：`+c.items.map(i=>`${i[0]} ${i[4].s} 秒${i[4].side?'／邊':''}${i[4].set?` × ${i[4].set}`:''}`).join('、')).join('。')}。`],
 ['5 分鐘短版暖身合適嗎？',`慢跑 2 分鐘，加上${RUN[0].short.ids.slice(1).map(i=>RUN[0].items.find(t=>t[2]===i)[0]).join('、')}；只建議用在輕鬆跑前。`],
 ['重訓的組數、次數和安排合適嗎？',RUN.find(c=>c.id==='str').intro]],
 [['項目','類別','結論'],[...RUNS.map(x=>[[new P({children:[jump(x.zh,'r-'+x.id)]})],RUNS_GROUP.find(g=>g[0]===x.group)[1],'☐ 可用　☐ 要改']),...RUN.map(c=>[[new P({children:[jump(c.name,'m-'+c.id)]})],`${c.items.length} 個動作`,'☐ 可用　☐ 要改'])],[4200,2666,3000]],runBody);
await build('fueling-review.docx','Runner Tip 補給內容審稿','營養師、運動營養專業人員',`這份文件收錄網站上的 ${FUEL.length} 類補給品，以及比賽補給計畫的計算規則。內容由 AI 協助整理公開資料，還沒有經過專業審稿。`,[
 ['每小時碳水的建議合適嗎？','1–2.5 小時 30–60 g；2.5 小時以上 60–90 g；沒練過從 30 g 開始。'],
 ['低血鈉的提醒夠清楚、夠安全嗎？','出現頭痛、噁心、腹脹時停止喝水並就醫；意識混亂或抽搐叫救護車。'],
 ['咖啡因上限合適嗎？','單次 200 mg、一天 400 mg、懷孕時一天 200 mg。'],
 ['鹽錠的說法合適嗎？','超過約 4 小時且流汗很多才需要；沒有證據能預防抽筋。'],
 ['比賽補給計畫的電解質膠囊間隔合適嗎？','可選每 60、45 或 30 分鐘 1 份，以包裝為準；沒有找到直接研究支持特定間隔。'],
 ['標為「慣例」或「廠商建議」的時機，要保留還是拿掉？','鹽糖、能量果凍、能量棒、胺基酸粉的時機沒有找到直接研究。'],
 ['需要先問醫師的對象有沒有漏掉？','慢性病、懷孕、哺乳、服藥中。'],
 ['比賽補給計畫的規則合適嗎？','規則和 5 個計算結果在文件最後。']],
 [['類別','證據等級','結論'],[...FUEL.map(x=>[[new P({children:[jump(x.zh,'f-'+x.id)]})],FUEL_EV[x.ev][0],'☐ 可用　☐ 要改']),[[new P({children:[jump('比賽補給計畫','f-race')]})],'計算規則','☐ 可用　☐ 要改']],[4200,2666,3000]],fuelBody);
})();
