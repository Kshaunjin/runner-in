// Runner Tip｜跑步模式的主畫面：把進階課表畫成強度圖，光點沿著課表前進
// 橫向是時間，高度是用力程度；上方同步顯示目前段落。資料來自 runs.js 的 shape。
{
const box=document.getElementById('course'),svg=document.getElementById('cSvg'),el=id=>document.getElementById(id);
const nowEl=el('cNow'),setEl=el('cSet'),effEl=el('cEff'),talkEl=el('cTalk'),nameEl=el('cName'),hrEl=el('cHr'),rpeEl=el('cRpe'),btn=el('cPlay');
const ZONES=[[0,4,'輕鬆','easy'],[4,7,'中等','mid'],[7,10,'高強度','hard']];
const zone=r=>r<=4?'easy':r<=7?'mid':'hard';
const TALK={easy:'能說完整句子',mid:'只能說短句',hard:'只能擠出幾個字'};
const eff=r=>Number.isInteger(r)?r:Math.floor(r)+'–'+Math.ceil(r);
const dur=s=>s[3]||(s[0]<1?Math.round(s[0]*60)+' 秒':s[0]+' 分鐘');
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let run=null,segs=[],tot=0,len=0,t=0,playing=!still,on=false,looping=false,last=0,geo=null,shown=null;
function load(x){run=x;tot=x.shape.reduce((s,a)=>s+a[0],0);t=0;shown=null;
  // 每段至少播 1.1 秒，短衝刺才看得清楚；其餘依時間長短分配
  let at=0,st=0;const cnt={},all={};x.shape.forEach(s=>all[s[2]]=(all[s[2]]||0)+1);
  segs=x.shape.map(s=>{cnt[s[2]]=(cnt[s[2]]||0)+1;const d=Math.max(1.1,s[0]/tot*14),o={s,at,st,d,no:cnt[s[2]],of:all[s[2]]};at+=s[0];st+=d;return o});len=st;
  nameEl.textContent=x.zh;const r=a=>a[0]===a[1]?a[0]:a[0]+'–'+a[1];
  hrEl.textContent=x.hr?`最大心率 ${r(x.hr)}%`:'';hrEl.hidden=!x.hr;rpeEl.textContent=`用力程度 ${r(x.rpe)}／10`;
  draw()}
function draw(){const w=svg.clientWidth,h=svg.clientHeight;if(!run||w<50||h<50)return;
  const L=54,R=w-10,T=24,B=h-24,y=v=>B-v/10*(B-T),X=m=>L+m/tot*(R-L);geo={X,y,T,B};
  let labs='',o=ZONES.map(([a,b,n,g])=>`<rect class="z g-${g}" x="${L}" y="${y(b)}" width="${R-L}" height="${y(a)-y(b)}"/><text class="zt g-${g}" x="${L-8}" y="${(y(a)+y(b))/2+5}" text-anchor="end">${n}</text>`).join('');
  o+=segs.map(({s,at})=>{const x=X(at),bw=X(at+s[0])-x,gap=Math.min(2,bw*.15),lab=s[2]+' '+dur(s),fit=bw>[...lab].reduce((n,c)=>n+(c>'\u2e80'?13:7.5),8);
    return `<rect class="b g-${zone(s[1])}" x="${x+gap/2}" y="${y(s[1])}" width="${bw-gap}" height="${B-y(s[1])}"/>`+(fit?(labs+=`<text class="bt" x="${x+bw/2}" y="${y(s[1])-15}" text-anchor="middle">${lab}</text>`,''):'')}).join('');
  o+=`<text class="ax" x="${L}" y="${h-6}">0 分鐘</text><text class="ax" x="${R}" y="${h-6}" text-anchor="end">約 ${Math.round(tot)} 分鐘</text><line id="cLine" y1="${T}" y2="${B}"/>${labs}<circle id="cDot" r="8"/>`;
  svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.innerHTML=o;
  svg.setAttribute('aria-label',`${run.zh}進階課表的強度圖，全程約 ${Math.round(tot)} 分鐘，用力程度最高 ${eff(Math.max(...run.shape.map(s=>s[1])))}／10`);move()}
function move(){if(!geo||!segs.length)return;const g=segs.find(q=>t<q.st+q.d)||segs[segs.length-1],s=g.s,x=geo.X(g.at+Math.min(1,(t-g.st)/g.d)*s[0]);
  const dot=el('cDot'),ln=el('cLine');if(!dot)return;dot.setAttribute('cx',x);dot.setAttribute('cy',geo.y(s[1]));ln.setAttribute('x1',x);ln.setAttribute('x2',x);
  if(shown===g)return;shown=g;const z=zone(s[1]);
  nowEl.textContent=s[2]+' '+dur(s);nowEl.className='g-'+z;setEl.textContent=g.of>1?`第 ${g.no} 次，共 ${g.of} 次`:'進階課表';
  effEl.textContent=`用力 ${eff(s[1])}／10`;talkEl.textContent=TALK[z]}
function tick(n){if(!on){looping=false;return}const d=Math.min(.05,(n-(last||n))/1000);last=n;
  if(playing&&len){t+=d;if(t>=len)t=0;move()}requestAnimationFrame(tick)}
const label=()=>btn.textContent=playing?'暫停':'播放';
btn.addEventListener('click',()=>{playing=!playing;label()});label();
new ResizeObserver(draw).observe(svg);
window.__course={show(x){if(run!==x)load(x);else draw()},
  active(v){on=v;box.hidden=!v;if(v&&!looping){looping=true;last=0;requestAnimationFrame(tick)}},
  seek(v){t=v*len;move()},get segs(){return segs}};
}
