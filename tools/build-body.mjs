// Runner Tip｜產生 js/body-data.js（傷痛頁的 3D 人體）
// 用法：node tools/build-body.mjs <human-atlas/public/models 資料夾>
//   來源：BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International
//   網頁用的簡化檔取自 https://github.com/ashemag/human-atlas （需先 npm i meshoptimizer）
// 做法：依名稱挑出要用的構造 → 只留左側，右側在網頁上鏡射 → 減面 → 座標取 0.1 公釐整數、差值編碼後壓縮。
import fs from 'fs';import path from 'path';import zlib from 'zlib';import {createRequire} from 'module';import {pathToFileURL} from 'url';
const req=createRequire(path.join(process.env.NODE_MODULES_DIR||process.cwd(),"x.js"));
const {MeshoptSimplifier:S,MeshoptEncoder:E}=await import(pathToFileURL(req.resolve('meshoptimizer')).href);await S.ready;await E.ready;
const src=process.argv[2],atlas=JSON.parse(fs.readFileSync(path.join(src,'atlas.json'))),bins={};
// 網站的肌群 id ← 構造名稱
const MUS={obliques:/external oblique$/,erector:/(iliocostalis|longissimus|spinalis) (lumborum|thoracis)/,'glute-max':/gluteus maximus/,'glute-med':/gluteus (medius|minimus)/,iliopsoas:/(psoas major|iliacus)$/,
 quads:/rectus femoris|vastus/,hamstrings:/biceps femoris|semitendinosus|semimembranosus/,adductors:/adductor (brevis|longus|magnus|minimus)|gracilis|pectineus/,'it-band':/iliotibial tract|tensor fasciae latae/,
 gastroc:/gastrocnemius/,soleus:/soleus/,achilles:/calcaneal tendon/,'tib-post':/tibialis posterior/,tibialis:/tibialis anterior/,peroneals:/fibularis (longus|brevis|tertius)/,
 plantar:/flexor digitorum brevis|abductor hallucis|adductor hallucis|flexor hallucis brevis|flexor accessorius|(abductor|flexor) digiti minimi.*foot|lumbrical of left foot|plantar interosseous/};
const OTHER=/deltoid|pectoralis major|trapezius|latissimus|serratus|biceps brachii|triceps brachii|brachialis|brachioradialis|carpi|digitorum|sartorius|teres|infraspinatus|supraspinatus|rhomboid|sternocleido|hallucis longus|hallucis brevis|pollicis|palmaris|digiti minimi|interossei|splenius|scalenus|levator scapulae|semispinalis|popliteus|plantaris|obturator|gemellus|quadratus femoris|piriformis/;
const BONE=/femur|tibia$|fibula$|patella|hip bone|sacrum|lumbar vertebra|thoracic vertebra|cervical vertebra| rib$|costal cartilage|sternum|clavicle|scapula$|humerus|radius$|ulna$|metatarsal|metacarpal|calcaneus|talus|cuneiform bone|navicular|cuboid|phalanx|capitate|hamate|lunate|scaphoid|trapezi|triquetral|pisiform|patellar ligament/i;
const read=p=>{const b=bins[p.chunk]??=fs.readFileSync(path.join(src,`body-${p.chunk}.bin`)),cut=(o,l)=>b.buffer.slice(b.byteOffset+o,b.byteOffset+o+l);
  return{v:new Float32Array(cut(p.positions,p.vertexCount*12)),i:new Uint32Array(cut(p.indices,p.indexCount*4))}};
// 合併位置相同的頂點，減面才不會裂開
function weld(ms){const map=new Map(),v=[],ix=[];for(const m of ms){const id=new Uint32Array(m.v.length/3);
  for(let k=0;k<id.length;k++){const q=[0,1,2].map(c=>Math.round(m.v[k*3+c]*1e4)),s=q.join();let n=map.get(s);if(n===undefined){n=v.length/3;map.set(s,n);v.push(q[0]/1e4,q[1]/1e4,q[2]/1e4)}id[k]=n}
  for(let k=0;k<m.i.length;k+=3){const a=id[m.i[k]],b=id[m.i[k+1]],c=id[m.i[k+2]];if(a!==b&&b!==c&&a!==c)ix.push(a,b,c)}}
  return{v:new Float32Array(v),i:new Uint32Array(ix)}}
const pick=(m,f)=>{const o=[];for(let k=0;k<m.i.length;k+=3){const c=[0,1,2].map(d=>(m.v[m.i[k]*3+d]+m.v[m.i[k+1]*3+d]+m.v[m.i[k+2]*3+d])/3);if(f(...c))o.push(m.i[k],m.i[k+1],m.i[k+2])}return{v:m.v,i:new Uint32Array(o)}};
const G={};const add=(g,m,mir,keep,err)=>{const w=weld([m]),t=Math.max(180,Math.floor(w.i.length*keep/3)*3);const[i]=w.i.length>t?S.simplify(w.i,w.v,3,t,err):[w.i];(G[g]??={mir,m:[]}).m.push({v:w.v,i})};
for(const p of atlas.parts){const n=p.name;
  if(n==='Skin'){const m=read(p);add('skin',pick(m,(x,y,z)=>y<1.5&&!(Math.abs(x)<.05&&y>.74&&y<.9&&z>.03)),0,.3,.004);add('head',pick(m,(x,y,z)=>y>1.455+Math.max(0,.02-z)*.35),0,.75,.002);continue}
  if(/^(Hair of head|Eyebrow|Lip)$/.test(n)){add(n==='Lip'?'lip':'hair',read(p),0,.5,.004);continue}
  if(!['muscular','skeletal','connective'].includes(p.system)||/right/i.test(n))continue;
  const left=/left/i.test(n),mus=Object.keys(MUS).find(k=>MUS[k].test(n));
  if(mus&&left){const m=read(p);
    // 資料裡沒有腹直肌：把腹外斜肌腱膜靠中線的部分當成腹直肌的位置
    if(mus==='obliques'){const f=(x,y,z)=>x<.068&&z>.02&&y>.9;add('abs',pick(m,f),1,.4,.003);add('obliques',pick(m,(...c)=>!f(...c)),1,.4,.003)}
    else add(mus,m,1,mus==='erector'?.35:.8,.004)}
  else if(left&&p.system!=='connective'&&OTHER.test(n)&&!/vertebra/.test(n))add('other',read(p),1,.4,.006);
  else if(p.system!=='muscular'&&BONE.test(n)&&!/disk/i.test(n))add(left?'boneL':'boneC',read(p),left?1:0,/vertebra|rib|cartilage/i.test(n)?.15:/femur|tibia|fibula|patella|tarsal|calcan|talus|navic|cub|cune|toe/i.test(n)?.5:.3,.008)}
// 編碼
const bytes=[],vi=n=>{n=n<0?-2*n-1:2*n;while(n>127){bytes.push(n&127|128);n>>>=7}bytes.push(n)};
const meta=[];let T=0;
for(const g in G){const w=weld(G[g].m),ix=new Uint32Array(w.i),[re,un]=E.reorderMesh(ix,true,true),v=new Int32Array(un*3);  // ix 會就地重排
  for(let k=0;k<re.length;k++)if(re[k]!==0xffffffff)for(let c=0;c<3;c++)v[re[k]*3+c]=Math.round(w.v[k*3+c]*1e4);
  meta.push([g,G[g].mir,un,ix.length]);T+=ix.length/3*(G[g].mir?2:1);
  for(let c=0;c<3;c++){let l=0;for(let k=0;k<un;k++){vi(v[k*3+c]-l);l=v[k*3+c]}}
  let l=0;for(const a of ix){vi(a-l);l=a}}
const z=zlib.deflateRawSync(Buffer.from(bytes),{level:9});
fs.writeFileSync('js/body-data.js',`// 3D 人體資料，由 tools/build-body.mjs 產生，請不要手動修改。\n// BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International\nwindow.BODY={meta:${JSON.stringify(meta)},z:"${z.toString('base64')}"};\n`);
console.log(meta.map(m=>m[0]+':'+m[3]/3).join(' '),'| 顯示三角形',T,'| 檔案 KB',Math.round(fs.statSync('js/body-data.js').size/1024));
