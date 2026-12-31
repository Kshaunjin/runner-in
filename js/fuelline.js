// Runner Tip｜補給模式的主畫面：補給時間軸。橫向是跑前、跑中、跑後，每列一類補給品，點一列就打開說明
// 大畫面列出全部；手機空間不夠時，只畫選到的那一類。資料來自 fuel.js 的 at.bar。
{
const el=id=>document.getElementById(id),box=el('fuelbox'),svg=el('fSvg');
let sel=null,ph=null,grp=null;
// 起跑前的刻度不等距：4 小時前到 1 小時前占一半，最後 1 小時占一半
const pre=m=>m>=60?(240-m)/180*.5:.5+(60-m)/60*.5;
const spans=(k,b)=>k==='pre'?[[pre(b[0]),pre(b[1])]]:k==='post'?[[b[0]/120,b[1]/120]]:Array.isArray(b)?[b]:Array.from({length:b},(_,i)=>{const c=(i+1)/(b+1);return[c-.035,c+.035]});
function draw(){const w=svg.clientWidth,h=svg.clientHeight;if(!sel||w<50||h<50)return;
  const x=FUEL_BY[sel],one=h<330||w<430,L=one?0:132,H=one?24:46,rows=one?[x]:FUEL,rh=(h-H)/rows.length,g=8,cw=(w-L-g*2);
  const col={pre:[L,cw*.38],mid:[L+cw*.38+g,cw*.34],post:[L+cw*.72+g*2,cw*.28]};
  if(one)FUEL_PH.forEach(([k],i)=>col[k]=[i*(cw/3+g),cw/3]);
  const X=(k,f)=>col[k][0]+9+f*(col[k][1]-18);
  let o=FUEL_PH.map(([k,n])=>{const[c,d]=col[k];return `<rect class="ph${k===ph?' on':''}" x="${c}" y="0" width="${d}" height="${h}" rx="10"/><text class="pt" x="${c+d/2}" y="${one?18:20}" text-anchor="middle">${n}</text>`}).join('');
  if(!one)o+=[['pre',0,'4 小時前','start'],['pre',.5,'1 小時','middle'],['pre',1,'起跑','end'],['mid',.5,'途中','middle'],['post',0,'結束','start'],['post',1,'2 小時','end']].filter(a=>a[1]!==.5||a[0]==='mid'||col.pre[1]>190).map(([k,f,t,a])=>`<text class="ax" x="${X(k,f)}" y="39" text-anchor="${a}">${t}</text>`).join('');
  o+=rows.map((r,i)=>{const y=H+rh*(i+.5),on=r.id===sel,BH=Math.min(one?22:16,rh*.55),by=one?y-10:y;
    return `<g class="fr${on?' on':''} v-${r.ev}" data-id="${r.id}">`+(one?'':`<rect class="hit" x="0" y="${H+rh*i}" width="${w}" height="${rh}" rx="6"/><text class="nm" x="8" y="${y+5}">${r.zh.replace(/（.*/,'')}</text>`)+
      FUEL_PH.map(([k])=>{const a=r.at[k];if(!a)return one?`<text class="ax" x="${col[k][0]+col[k][1]/2}" y="${y+5}" text-anchor="middle">不需要</text>`:'';
        return `<g class="${(one?ph:grp)&&k!==(one?ph:grp)?'dim':''}">`+spans(k,a.bar).map(([p,q])=>{const bh=typeof a.bar==='number'?Math.min(BH,col[k][1]/a.bar*.6):BH,l=X(k,p),d=Math.max(bh,X(k,q)-l),x0=Math.min(l,col[k][0]+col[k][1]-d-4);return `<rect class="fb" x="${x0}" y="${by-bh/2}" width="${d}" height="${bh}" rx="${bh/2}"/>`}).join('')+
          (one?`<text class="bs" x="${col[k][0]+col[k][1]/2}" y="${by+BH/2+20}" text-anchor="middle">${a.s}</text>`:'')+'</g>'}).join('')+'</g>'}).join('');
  svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.innerHTML=o;box.classList.toggle('one',one);
  svg.setAttribute('aria-label',`${x.zh}的補給時機：`+FUEL_PH.filter(([k])=>x.at[k]).map(([k,n])=>n+x.at[k].t).join('；'))}
svg.addEventListener('click',e=>{const r=e.target.closest('.fr');if(!r)return;const x=FUEL_BY[r.dataset.id],b=svg.getBoundingClientRect(),px=e.clientX-b.left;
  // 點到哪個時段就開哪個時段；那個時段沒有就開第一個
  const cols=[...svg.querySelectorAll('.ph')],i=cols.findIndex(c=>px>=+c.getAttribute('x')&&px<=+c.getAttribute('x')+ +c.getAttribute('width')),k=i>=0?FUEL_PH[i][0]:null;
  pickFuel(x.id,k&&x.at[k]?k:FUEL_PH.find(([q])=>x.at[q])[0])});
new ResizeObserver(draw).observe(svg);
window.__fuel={active(v){box.hidden=!v},
  show(id,k,g){sel=id;ph=k;grp=g;const x=FUEL_BY[id],a=x.at[k];el('fPh').textContent=FUEL_PH.find(p=>p[0]===k)[1]+'・'+a.eff;el('fName').textContent=x.zh;el('fWhen').textContent=a.t;
    el('fEv').textContent='證據'+FUEL_EV[x.ev][0];el('fMain').textContent='補'+x.main;el('fMain').hidden=x.id==='caffeine';draw()}};
}
